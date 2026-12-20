# C++20 · 文章索引

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/) · 2026-10-31

C++20 同时改变了日常库代码和大型项目的组织方式。建议先学能直接用于普通函数的特性，再学习依赖编译器与构建系统支持的功能。

## 推荐顺序

1. 用 [C++20 新特性导读](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/embrace-cpp20/index.md)判断哪些变化与你的项目有关。
2. 学习 [Concepts](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-concepts/index.md)描述模板约束，再用 [Ranges](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-ranges/index.md)组合序列操作。
3. 在设计新的“指针加长度”接口前，阅读 [std::span](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-span/index.md)。
4. 学习[协程](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp-coroutines/index.md)和 [Modules](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-modules/index.md)时，先确认编译器与构建工具支持；它们不只是语法变化。
5. 用 [Lambda 专题](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-lambda-part1/index.md)理解模板化调用运算符及相关技巧。

延伸学习：[C++23 `deducing this`](https://light-city.github.io/stories_things/zh/modern-cpp/cpp23/deducing-this/index.md)为递归 lambda 和成员函数加入显式对象参数。这属于后续标准，运行示例前先检查编译器支持。

## 全部 C++20 文章

- [C++20 协程入门](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp-coroutines/index.md)
- [C++20 channel 实战](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-channel/index.md)
- [C++20 Concepts 概念](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-concepts/index.md)
- [C++20 constexpr 与逗号表达式](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-constexpr-comma/index.md)
- [C++20 字节序 endian](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-endian/index.md)
- [C++20 Lambda 表达式（上）](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-lambda-part1/index.md)
- [C++20 模块 Modules](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-modules/index.md)
- [C++20 Ranges 库](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-ranges/index.md)
- [C++20 std::span 设计与陷阱](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-span/index.md)
- [C++20 新特性导读](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/embrace-cpp20/index.md)
- [C++20 [[likely]] 与 [[unlikely]]](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/likely-unlikely-attributes/index.md)
- [C++20 [[no_unique_address]]](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/no-unique-address/index.md)
- [C++20 三路比较运算符 <=>](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/spaceship-operator/index.md)
