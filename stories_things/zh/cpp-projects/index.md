# C++ 工程项目实战专题指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-projects/) · 2026-12-17

只看语法很难真正掌握 C++——只有把现代特性、构建系统、序列化与并发模型放进真实项目里跑通，知识才能转化为工程能力。本专题精选 10 个由浅入深的动手实战项目：

## 按方向分类导读

### 1. 网络服务与 RPC 通信
- [C++20 协程 HTTP 服务器](https://light-city.github.io/stories_things/zh/cpp-projects/modern-cpp-http-server/index.md) — 结合 C++20 协程与异步 I/O 构建高并发服务端模型。
- [C++ gRPC 微服务实战 Demo](https://light-city.github.io/stories_things/zh/cpp-projects/cpp-grpc-demo/index.md) — 从 `.proto` 定义到客户端/服务端全链路联调。
- [C++ 短链接服务 Demo](https://light-city.github.io/stories_things/zh/cpp-projects/cpp-short-url-demo/index.md) — 哈希编码、存储设计与 HTTP 接口落地。
- [C++ 进程间通信（IPC）实战](https://light-city.github.io/stories_things/zh/cpp-projects/cpp-ipc-practice/index.md) — 管道、共享内存与本地 Socket 对比实践。

### 2. 高性能序列化、存储与跨语言互操作
- [Protobuf ZeroCopy 零拷贝序列化](https://light-city.github.io/stories_things/zh/cpp-projects/protobuf-zerocopy-cpp/index.md) — 减少中间缓冲区拷贝的高吞吐序列化写法。
- [pybind11 用 C++ 加速 Python](https://light-city.github.io/stories_things/zh/cpp-projects/pybind11-python-cpp/index.md) — 将核心计算模块封装为 Python 扩展并释放 GIL。
- [C++17 与 SQLite 统计目录大小](https://light-city.github.io/stories_things/zh/cpp-projects/cpp17-sqlite-folder-size/index.md) — 结合 `std::filesystem` 与嵌入式数据库实战。

### 3. 基础组件设计与性能工程
- [手撕 C++ `FnOnce` 一次性可调用包装器](https://light-city.github.io/stories_things/zh/cpp-projects/cpp-fnonce-implementation/index.md) — 突破 `std::function` 必须可拷贝的限制，支持只移动（move-only）闭包。
- [C++ 栈式计算器设计](https://light-city.github.io/stories_things/zh/cpp-projects/stack-calculator-design/index.md) — 词法分析、中缀转后缀表达式与栈求值实现。
- [Google Benchmark 性能测试实战](https://light-city.github.io/stories_things/zh/cpp-projects/google-benchmark-cpp/index.md) — 避免死代码消除（`DoNotOptimize`）的科学微基准写法。

> 延伸阅读：[C++ 内存与调试专题](https://light-city.github.io/stories_things/zh/cpp-memory-debug/index.md) · [C++ 性能测评专题](https://light-city.github.io/stories_things/zh/cpp-benchmarks/index.md)
