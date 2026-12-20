# C++ 性能测评与微观基准专题指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-benchmarks/) · 2026-12-17

性能调优的第一铁律是**“先测量，再假设”**。现代编译器（GCC/Clang `-O2`/`-O3`）的向量化、内联与去虚拟化能力极强，许多流传多年的“经验法则”在真实基准测试中早已反转。本专题所有结论均基于真实测试数据与底层汇编/内存布局拆解。

## 核心基准对比文章

| 专题文章 | 对比维度 | 核心工程结论 |
| :--- | :--- | :--- |
| [`memcpy` 与 `std::copy` 性能对比](https://light-city.github.io/stories_things/zh/cpp-benchmarks/memcpy-vs-std-copy/index.md) | 连续平凡类型拷贝吞吐与安全性 | 开启 `-O2` 时 `std::copy` 自动派发 `memmove`/SIMD，性能等价且类型安全 |
| [`std::string` SSO 短字符串优化实测](https://light-city.github.io/stories_things/zh/cpp-benchmarks/cpp-sso-benchmark/index.md) | 短字符串栈内联 vs 堆分配阈值 | 规避短字符串堆分配可带来数倍性能提升，注意不同 STL 的 15/22 字节阈值 |
| [智能指针开销实测：`unique_ptr` vs `shared_ptr`](https://light-city.github.io/stories_things/zh/cpp-benchmarks/smart-pointer-overhead/index.md) | 控制块布局、原子引用计数与 `make_shared` | 默认用 `unique_ptr`；多线程高频拷贝 `shared_ptr` 会引发严重缓存行争用 |
| [C++ 多态对比：虚函数、CRTP 与 `std::variant`](https://light-city.github.io/stories_things/zh/cpp-benchmarks/polymorphism-crtp-variant-virtual/index.md) | 分发开销、内联能力与代码膨胀 | 封闭集合热路径优先 CRTP / `variant`；开放插件体系用虚函数 |

> 延伸阅读：[Google Benchmark 性能测试实战](https://light-city.github.io/stories_things/zh/cpp-projects/google-benchmark-cpp/index.md) · [GCC STL 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/index.md)
