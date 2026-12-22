# C++ 伪共享（False Sharing）与缓存行深度详解

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-concurrency/false-sharing-cache-line/) · 2026-12-23

在多核并发程序中，明明两个线程操作的是**两个完全独立的变量**（没有任何逻辑竞争），吞吐量却比单线程还要慢好几倍——这就是多核 CPU 性能调优中最隐蔽的杀手：**伪共享（False Sharing）**。

---

## 1. 六大核心面试问题逐一拆解

### Q1：什么是 Cache Line（缓存行）？
CPU 缓存（L1/L2/L3）并不是按单个字节或单个 `int` 与主存交换数据的，而是以 **Cache Line（缓存行）** 为最小传输和一致性管理单位。在主流 x86-64 与大多数现代 ARM64 服务器上，一条缓存行通常为 **64 字节**（Apple Silicon M 系列部分层级为 128 字节）。当你读取一个 4 字节 `int` 时，紧挨着它的 60 字节邻居也会一并加载进 L1 Cache。

### Q2：什么是 MESI 缓存一致性协议？
多核 CPU 中每个物理核心都有私有的 L1/L2 缓存。为了保证各核看到一致的内存视图，硬件通过 **MESI 协议**维护每条缓存行的 4 种状态：
- **M（Modified，已修改）**：仅当前核持有最新数据，尚未写回主存（脏行）；
- **E（Exclusive，独占）**：仅当前核缓存该行，且与主存一致；
- **S（Shared，共享）**：多个核同时只读缓存该行；
- **I（Invalid，已失效）**：其他核修改了该行，本核副本作废，下次读取必须重新跨核/跨 L3 拉取。

### Q3：什么是伪共享（False Sharing）？
当两个互相独立的变量 `a` 和 `b` 恰好落在**同一条 64 字节缓存行**内，核心 0 高频修改 `a`，核心 1 高频修改 `b`：
- 核心 0 每次写 `a`，硬件就必须发广播把核心 1 缓存中包含 `b` 的整条缓存行置为 **Invalid（失效）**；
- 紧接着核心 1 写 `b`，又反过来把核心 0 的整条缓存行置为 **Invalid**；
- 这条缓存行在两个核心之间疯狂来回弹跳（**Cache Line Ping-Pong**），每次跨核同步耗时数十个时钟周期，导致多核并行退化为比单线程更慢的硬件级串行争用！

```text
同一条 64-Byte Cache Line（伪共享灾难）:
┌────────────────────┬────────────────────┬────────────────────┐
│ Thread 0 写 count0 │ Thread 1 写 count1 │    其余 48 字节    │
└────────────────────┴────────────────────┴────────────────────┘
       ▲ 核心 0 写入导致整行失效 ◀──▶ 核心 1 写入导致整行失效 ▲
```

### Q4 & Q5：C++ 中如何避免伪共享？能带来多大收益？
通过 **缓存行对齐填充（`alignas(64)`）** 强制把不同线程高频写入的变量隔离到**各自独占的缓存行**中：

```cpp
#include <atomic>
#include <cstddef>

// 坏写法：4 个计数器紧挨在一起（共 32 字节），全部挤在同一条 64B 缓存行！
struct BadCounters {
    std::atomic<std::size_t> a{0};
    std::atomic<std::size_t> b{0};
    std::atomic<std::size_t> c{0};
    std::atomic<std::size_t> d{0};
};

// 好写法：每个计数器独占一条 64 字节缓存行，多核写入完全互不干扰！
struct alignas(64) PaddedCounter {
    std::atomic<std::size_t> value{0};
};
static_assert(sizeof(PaddedCounter) == 64);
```

在 4 线程并发累加的 Google Benchmark 实测中，消除伪共享后耗时从 **8.81 ms 骤降至 1.16 ms（提速 7.6 倍！）**：

```text
------------------------------------------------------------------
Benchmark                        Time             CPU   Iterations
------------------------------------------------------------------
singleThread                  4.05 ms         4.04 ms          133
directSharing/real_time       8.78 ms        0.069 ms           77
falseSharing/real_time        8.81 ms        0.083 ms           74
noSharing/real_time           1.16 ms        0.071 ms          578
```

### Q6：C++17 `<new>` 引入了哪两个标准常量？有什么工程注意事项？
C++17 在 `<new>` 头文件中标准化了两个编译期常量：
1. **`std::hardware_destructive_interference_size`**：避免**伪共享（破坏性干扰）**所需的最小偏移对齐字节数（通常为 64 或 128），用法：`alignas(std::hardware_destructive_interference_size)`；
2. **`std::hardware_constructive_interference_size`**：利用**真共享局部性（建设性干扰）**、希望同一线程一起访问的关联字段塞进同一条缓存行的最大尺寸。

> **实战注意**：在部分版本的 GCC 上直接使用 `hardware_destructive_interference_size` 会触发 `-Winterference-size` 警告（因为不同微架构 `-march` 下它的值可能改变，若暴露在公共头文件会影响库 ABI），并且早期 `libc++` 曾长期未定义该符号。因此在跨平台工程代码中，常采用如下兼容宏写法：
> ```cpp
> #ifdef __cpp_lib_hardware_interference_size
> inline constexpr std::size_t kCacheLineSize = std::hardware_destructive_interference_size;
> #else
> inline constexpr std::size_t kCacheLineSize = 64;
> #endif
> ```

---

## 2. 线上如何用 `perf` 一锤定音抓出伪共享？

在 Linux 生产环境怀疑存在伪共享时，不要盲猜，直接用内核自带的 **`perf c2c`（Cache-to-Cache）** 工具：

```bash
perf c2c record -g -- ./my_server
perf c2c report --stdio
```

`perf c2c report` 会直接按 **`HITM`（Hit in Modified cache line of remote core，远端核脏缓存行命中次数）** 排序，精确打印出发生伪共享争用的结构体虚拟地址、字节偏移量与对应的源码行号！

> 配套可编译源码：[`concurrency/memory_order/memory_order_acquire_release.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/concurrency/memory_order/memory_order_acquire_release.cpp) · 相关阅读：[C++ 原子操作与六种内存序详解](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-memory-order-guide/index.md) · [智能指针多线程引用计数争用](https://light-city.github.io/stories_things/zh/cpp-benchmarks/smart-pointer-overhead/index.md)
