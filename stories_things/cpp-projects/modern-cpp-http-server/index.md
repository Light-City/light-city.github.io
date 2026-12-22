# Building a C++20 Coroutine + `epoll` HTTP Server

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-projects/modern-cpp-http-server/) · 2026-12-23

Combining Linux **`epoll`** with **C++20 stackless coroutines (`co_await`)** gives you the throughput of non-blocking state-machine reactors with the readability of straight-line synchronous code — costing only tens of bytes per connection instead of an 8 MB OS thread stack.

---

## 1. Non-Blocking `epoll` Awaiter Blueprint

Store `coroutine_handle<>::address()` directly inside `epoll_event.data.ptr` and attempt an optimistic non-blocking `recv()` inside `await_ready()` to skip suspension when bytes are already buffered in the kernel:

```cpp
struct AsyncReadAwaiter {
    int epfd;
    int fd;
    std::span<char> buf;
    ssize_t nread = -1;

    bool await_ready() noexcept {
        nread = ::recv(fd, buf.data(), buf.size(), 0);
        return nread >= 0 || (errno != EAGAIN && errno != EWOULDBLOCK);
    }

    void await_suspend(std::coroutine_handle<> h) const noexcept {
        epoll_event ev{};
        ev.events   = EPOLLIN | EPOLLONESHOT | EPOLLET;
        ev.data.ptr = h.address();
        epoll_ctl(epfd, EPOLL_CTL_MOD, fd, &ev);
    }

    ssize_t await_resume() noexcept {
        if (nread < 0) nread = ::recv(fd, buf.data(), buf.size(), 0);
        return nread;
    }
};
```

When `epoll_wait` fires on that socket, the event loop simply reconstructs and resumes the coroutine:

```cpp
auto h = std::coroutine_handle<>::from_address(events[i].data.ptr);
h.resume();
```

---

## 2. Production Hardening Checklist

- Pass **`MSG_NOSIGNAL`** to `send()` (or ignore `SIGPIPE`) so broken client connections never terminate the server process.
- Overload `promise_type::operator new` with a thread-local freelist when compiler HALO cannot elide coroutine frame allocations.

> Related: [Introduction to C++20 Coroutines](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp-coroutines/index.md) · [`std::span` Design & Pitfalls](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-span/index.md) · [How the `libev` Event Loop Works](https://light-city.github.io/stories_things/cpp-concurrency/libev-event-loop/index.md)
