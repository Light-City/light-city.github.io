# 并发编程 · 文章索引

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-concurrency/) · 2026-10-31

并发代码应先保证正确，再讨论速度。本专题按线程生命周期、故障定位和性能分析排列。

## 推荐学习路径

1. 从[多线程入门](https://light-city.github.io/stories_things/zh/cpp-concurrency/threading-in-cpp/index.md)、[第 1–2 章代码导读](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-concurrency-in-action/index.md)与 [std::thread 和 jthread](https://light-city.github.io/stories_things/zh/cpp-concurrency/std-thread-jthread-guide/index.md)建立线程生命周期的基本模型。
2. 程序卡住时先按[死锁排查指南](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-deadlock-debugging/index.md)定位，再用 [GDB](https://light-city.github.io/stories_things/zh/cpp-concurrency/gdb-multi-thread-debug/index.md)或 [Helgrind](https://light-city.github.io/stories_things/zh/cpp-concurrency/helgrind-concurrency-check/index.md)收集证据。
3. 正确性确认后再检查 [False Sharing](https://light-city.github.io/stories_things/zh/cpp-concurrency/false-sharing-cache-line/index.md)，不要预设线程越多越快。
4. 对合适的负载比较[并行 STL](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp17-parallel-stl/index.md)和 [SIMD 向量化](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-simd/index.md)。

## 全部并发文章

- [C++ Concurrency in Action 导读](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-concurrency-in-action/index.md)
- [C++ 死锁排查](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-deadlock-debugging/index.md)
- [C++ SIMD 向量化](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-simd/index.md)
- [C++17 并行 STL](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp17-parallel-stl/index.md)
- [C++ False Sharing 与缓存行](https://light-city.github.io/stories_things/zh/cpp-concurrency/false-sharing-cache-line/index.md)
- [GDB 多线程 All-Stop 调试](https://light-city.github.io/stories_things/zh/cpp-concurrency/gdb-multi-thread-debug/index.md)
- [Helgrind 并发错误检测](https://light-city.github.io/stories_things/zh/cpp-concurrency/helgrind-concurrency-check/index.md)
- [libev 事件循环原理](https://light-city.github.io/stories_things/zh/cpp-concurrency/libev-event-loop/index.md)
- [C++ std::thread 内核实现](https://light-city.github.io/stories_things/zh/cpp-concurrency/std-thread-internals/index.md)
- [C++ std::thread 与 jthread](https://light-city.github.io/stories_things/zh/cpp-concurrency/std-thread-jthread-guide/index.md)
- [C++ 多线程入门](https://light-city.github.io/stories_things/zh/cpp-concurrency/threading-in-cpp/index.md)
