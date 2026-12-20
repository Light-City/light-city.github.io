# C++17 核心特性专题指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/) · 2026-12-17

C++17 是目前工业界最普及的生产标准之一：它在保持零开销抽象的前提下，显著降低了模板样板代码（CTAD、结构化绑定、折叠表达式），并补齐了高频基础设施（`std::string_view`、`std::variant`、`std::optional`、PMR 内存资源）。

## 按应用场景分类导读

### 值类型与零拷贝基础设施
- [C++17 `std::string_view`](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/cpp-string-view/index.md) — 非拥有字符串视图、寄存器传参与悬空视图避坑。
- [C++17 `std::variant`](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/std-variant/index.md) — 类型安全联合体、`std::monostate`、`std::visit` 与 `valueless_by_exception`。
- [C++17 `optional_ref`](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/optional-ref/index.md) — 在 `std::optional` 不支持引用的前提下如何优雅表达可选引用。
- [C++17 PMR 内存资源](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/cpp17-pmr/index.md) — `std::pmr::monotonic_buffer_resource` 与容器无侵入定制内存池。

### 语法糖与编译期表达力
- [C++17 结构化绑定](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/structured-bindings/index.md) — 解构 `std::pair`、`std::tuple`、结构体与自定义类型绑定协议。
- [C++17 类模板参数推导（CTAD）](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/ctad-class-template-argument-deduction/index.md) — 隐式推导与自定义推导指引（deduction guides）。
- [C++17 模板 `auto` 推导](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/template-auto-deduction/index.md) — 非类型模板参数（NTTP）的 `auto` 化简写法。
- [C++17 变量模板](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/variable-templates/index.md) — 理解 `_v` 类型萃取常量（如 `is_same_v`）的实现机制。
- [C++17 `[[nodiscard]]` 属性](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/cpp-nodiscard/index.md) — 在编译期强制调用方处理错误码与返回值。
- [C++17 十七项高级特性](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/cpp17-top-17-features/index.md) — 一文速览 C++17 工程高频语法与标准库更新。

## 延伸阅读

- 上一步：[C++11 现代特性专题](https://light-city.github.io/stories_things/zh/modern-cpp/cpp11/index.md) · 下一步：[C++20 现代特性专题](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/index.md)
