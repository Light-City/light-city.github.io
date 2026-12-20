# C++ 内存安全与调试专题指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-memory-debug/) · 2026-12-17

内存越界、释放后使用（Use-After-Free）、数据竞争与隐蔽内存泄漏是 C++ 线上故障的头号来源。本专题从**编译期插桩（Sanitizers）**到**运行期堆剖析（Valgrind Massif）**，建立一套可直接落地的 C++ 排错工具箱。

## 工具选型速查

| 工具 | 检测目标 | 运行开销 | 推荐阶段 |
| :--- | :--- | :---: | :--- |
| **ASan (`-fsanitize=address`)** | 堆/栈/全局越界、Use-After-Free、Double-Free、内存泄漏 | ~2x | 日常开发 & CI 必开 |
| **UBSan (`-fsanitize=undefined`)** | 有符号整数溢出、空指针解引用、未对齐访问、移位越界 | ~1.2x | 与 ASan 组合常开 |
| **TSan (`-fsanitize=thread`)** | 多线程数据竞争（Data Race）、潜在死锁 | ~5–15x | 并发模块专项回归 |
| **Valgrind Massif** | 随时间演变的堆内存峰值与分配调用栈归因 | ~20x | 内存持续上涨排查 |

## 专题文章列表

- [AddressSanitizer（ASan）内存错误检测实战](https://light-city.github.io/stories_things/zh/cpp-memory-debug/address-sanitizer-asan/index.md) — 覆盖 8 大典型内存错误与报错栈解读。
- [ASan / TSan / UBSan 生产排错与 CMake 集成实战](https://light-city.github.io/stories_things/zh/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md) — 三大 Sanitizer 原理、CMake Preset 集成与典型崩溃诊断。
- [C++ 内存泄漏检测完全指南](https://light-city.github.io/stories_things/zh/cpp-memory-debug/cpp-memory-leak-detection/index.md) — 结合 LSan、Valgrind 与智能指针根治内存泄漏。
- [Valgrind Massif 堆内存分析实战](https://light-city.github.io/stories_things/zh/cpp-memory-debug/valgrind-massif-memory/index.md) — 定位长周期服务内存膨胀与峰值热点。

> 延伸阅读：[C++ 并发编程专栏](https://light-city.github.io/stories_things/zh/cpp-concurrency/index.md) · [C++ 性能测评专栏](https://light-city.github.io/stories_things/zh/cpp-benchmarks/index.md)
