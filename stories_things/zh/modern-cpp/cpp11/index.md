# C++11 现代特性专题指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/modern-cpp/cpp11/) · 2026-12-17

C++11 是现代 C++（Modern C++）的分水岭，引入了移动语义、智能指针、Lambda 表达式、可变参数模板与标准线程库，彻底改变了资源管理与泛型编程的写法。

## 推荐阅读顺序

| 阶段 | 专题文章 | 核心收获 |
| :---: | :--- | :--- |
| **01** | [C++11 新特性概览](https://light-city.github.io/stories_things/zh/modern-cpp/cpp11/cpp11/index.md) | 纵览 `auto`、`nullptr`、统一初始化、`constexpr`、委托构造与无序容器 |
| **02** | [C++ `std::move` 原理与用法](https://light-city.github.io/stories_things/zh/modern-cpp/cpp11/cpp-std-move/index.md) | 理解值类别（lvalue/xvalue/prvalue）、移动构造、`noexcept` 与完美转发 |
| **03** | [C++ `std::bind` 与 Lambda 对比](https://light-city.github.io/stories_things/zh/modern-cpp/cpp11/std-bind-vs-lambda/index.md) | 为什么现代 C++ 优先用 Lambda 替代 `std::bind`：内联优化、可读性与捕获语义 |
| **04** | [C++ 可变参数模板](https://light-city.github.io/stories_things/zh/modern-cpp/cpp11/variadic-templates-cpp/index.md) | 掌握参数包展开、递归特化、`sizeof...` 与工厂函数完美转发 |

## 延伸进阶路线

- 掌握 C++11 后，建议继续阅读 **[C++17 核心特性专题](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/index.md)**（`std::string_view`、`std::variant`、结构化绑定、CTAD、PMR）与 **[C++20 现代特性专题](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/index.md)**（Concepts、Ranges、Coroutines、Modules）。
- 配套可编译代码位于仓库 [`cpp2.0/cpp11/`](https://github.com/Light-City/CPlusPlusThings/tree/master/cpp2.0/cpp11)。
