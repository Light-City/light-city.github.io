# C++20 协程 + `epoll` 高并发 HTTP 服务器实战

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-projects/modern-cpp-http-server/) · 2026-12-23

传统基于 `epoll` 的异步 C++ 网络服务（如 Reactor 状态机回调）性能极高，但业务逻辑被迫拆成碎片化的 `on_readable` / `on_writable` 回调，极易陷入“回调地狱”。**C++20 无栈协程（Stackless Coroutines）** 让我们可以用**顺序同步代码的直观写法**，编译出零线程切换开销的 `epoll` 异步状态机。

---

## 1. 整体架构：单/多线程 Reactor + `co_await` 挂起恢复

```text
┌──────────────────────────────────────────────────────────┐
│  epoll_wait 事件循环 (EventLoop)                          │
│    ├─ 就绪 fd 事件触发 ──▶ 取出绑定的 coroutine_handle<>  │
│    └─ handle.resume() ──▶ 从上次 co_await 处无缝继续执行  │
└──────────────────────────────────────────────────────────┘
           ▲                                   │
   注册 EPOLLIN + handle               遇到 EAGAIN 暂时无数据
           │                                   ▼
┌──────────────────────────────────────────────────────────┐
│  handle_client(int client_fd) 协程                        │
│    1. size_t n = co_await async_read(fd, buf);           │
│    2. auto resp = build_http_response(std::string_view); │
│    3. co_await async_write(fd, resp);                    │
└──────────────────────────────────────────────────────────┘
```

为什么无栈协程比“一连接一线程”快得多？
- 每个 Linux 线程栈默认占用 **8 MB 虚拟内存** 且切换需要陷入内核态；
- 一个 C++20 无栈协程帧（Coroutine Frame）通常只有 **几十到几百字节**，挂起（suspend）与恢复（`resume()`）开销仅相当于**一次普通间接函数调用（纳秒级）**，单机轻松支撑数万并发长连接。

---

## 2. 核心组件一：最小可用 `Task` 协程类型

```cpp
#include <coroutine>
#include <exception>
#include <utility>

struct DetachedTask {
    struct promise_type {
        DetachedTask get_return_object() noexcept { return {}; }
        std::suspend_never initial_suspend() noexcept { return {}; } // 创建后立即运行到首个阻塞点
        std::suspend_never final_suspend() noexcept { return {}; }   // 协程结束自动销毁协程帧
        void return_void() noexcept {}
        void unhandled_exception() { std::terminate(); }
    };
};
```

---

## 3. 核心组件二：对接非阻塞 Socket 与 `epoll` 的 `ReadAwaiter`

将客户端 `fd` 设为 `O_NONBLOCK` 后，封装一个满足 C++20 Awaitable 三要素（`await_ready`、`await_suspend`、`await_resume`）的读取等待器：

```cpp
#include <cerrno>
#include <coroutine>
#include <span>
#include <sys/epoll.h>
#include <sys/socket.h>
#include <unistd.h>

struct EpollScheduler {
    int epfd;

    void wait_readable(int fd, std::coroutine_handle<> h) const {
        epoll_event ev{};
        ev.events   = EPOLLIN | EPOLLONESHOT | EPOLLET;
        ev.data.ptr = h.address(); // 直接把协程句柄指针存入 epoll 用户数据！
        epoll_ctl(epfd, EPOLL_CTL_MOD, fd, &ev);
    }
};

struct AsyncReadAwaiter {
    const EpollScheduler& sched;
    int fd;
    std::span<char> buf;
    ssize_t nread = -1;

    // 1. 快路径优化：如果内核接收缓冲区已经有数据，根本不挂起协程，直接同步读走！
    bool await_ready() noexcept {
        nread = ::recv(fd, buf.data(), buf.size(), 0);
        return nread >= 0 || (errno != EAGAIN && errno != EWOULDBLOCK);
    }

    // 2. 慢路径：当前无数据可读（EAGAIN），将当前协程句柄注册进 epoll 并挂起让出 CPU
    void await_suspend(std::coroutine_handle<> h) const noexcept {
        sched.wait_readable(fd, h);
    }

    // 3. 当 epoll_wait 唤醒并调用 handle.resume() 时，再次执行 recv 并把字节数返回给调用方
    ssize_t await_resume() noexcept {
        if (nread < 0) {
            nread = ::recv(fd, buf.data(), buf.size(), 0);
        }
        return nread;
    }
};
```

> **性能关键点**：注意 `await_ready()` 里的**乐观非阻塞尝试读**！高吞吐压测下 socket 缓冲区往往已有请求到达，`await_ready()` 返回 `true` 可以省去一次 `epoll_ctl` 系统调用和一次协程挂起/恢复。

---

## 4. 核心组件三：像同步代码一样清晰但全异步的 HTTP 连接协程

```cpp
#include <array>
#include <string_view>

DetachedTask handle_http_client(const EpollScheduler& sched, int client_fd) {
    std::array<char, 4096> req_buf{};

    const ssize_t n = co_await AsyncReadAwaiter{sched, client_fd, req_buf};
    if (n > 0) {
        std::string_view req(req_buf.data(), static_cast<std::size_t>(n));
        if (req.starts_with("GET ")) {
            static constexpr std::string_view kOkResponse =
                "HTTP/1.1 200 OK\r\n"
                "Content-Type: text/plain; charset=utf-8\r\n"
                "Content-Length: 19\r\n"
                "Connection: close\r\n\r\n"
                "Hello C++20 Coro!\r\n";
            ::send(client_fd, kOkResponse.data(), kOkResponse.size(), MSG_NOSIGNAL);
        }
    }
    ::close(client_fd);
}
```

而在主线程事件循环中，驱动所有并发协程恢复只需要短短几行：

```cpp
epoll_event events[128];
while (running) {
    const int nfds = ::epoll_wait(epfd, events, 128, -1);
    for (int i = 0; i < nfds; ++i) {
        if (events[i].data.ptr == &listen_tag) {
            // accept 新连接 -> fcntl 设 O_NONBLOCK -> epoll_ctl ADD -> 启动 handle_http_client()
        } else {
            // 恢复挂起在该 fd 上的协程！
            auto h = std::coroutine_handle<>::from_address(events[i].data.ptr);
            h.resume();
        }
    }
}
```

---

## 5. 生产级进阶优化方向

1. **避免 `SIGPIPE` 杀进程**：向已对端关闭的 Socket `send` 数据时务必携带 `MSG_NOSIGNAL` 标志（或全局 `signal(SIGPIPE, SIG_IGN)`）。
2. **协程帧内存池化（HALO 与自定义 `operator new`）**：在 `promise_type` 中重载 `operator new` / `operator delete` 接入线程本地 Arena/Slab 分配器，消除每次新建连接时的堆分配。
3. **升级 `io_uring`（Linux 5.10+）**：将 `epoll + 非阻塞 read/write` 进一步升级为提交完成队列驱动的 `io_uring` Awaiter，连系统调用次数与文件 I/O 阻塞都能一并异步化。

> 相关阅读：[C++20 协程入门详解](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp-coroutines/index.md) · [C++20 `std::span` 设计与陷阱](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-span/index.md) · [`libev` 事件循环原理](https://light-city.github.io/stories_things/zh/cpp-concurrency/libev-event-loop/index.md)
