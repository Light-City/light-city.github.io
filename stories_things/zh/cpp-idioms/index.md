# C++ 经典惯用法（Idioms）专题指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-idioms/) · 2026-12-17

C++ 惯用法是经过数十年大型工程验证的“标准解题套路”。掌握这些惯用法，不仅能写出异常安全、零泄漏的代码，也是阅读 LLVM、Abseil、Boost 与标准库源码的必备前提。

## 按工程问题分类学习

### 1. 资源管理与异常安全
- [C++ RAII 资源管理](https://light-city.github.io/stories_things/zh/cpp-idioms/raii/index.md) — 将内存、文件句柄、锁的生命周期绑定到栈对象作用域。
- [C++ Copy-and-Swap 惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/copy-swap/index.md) — 用 3 行代码实现强异常安全且天然防自赋值的赋值运算符。
- [C++ 类初始化列表惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/class-initializer-list/index.md) — 避免先默认构造再赋值的双重开销，处理 `const` 与引用成员。

### 2. 封装、ABI 稳定与编译加速
- [C++ PImpl 惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/pimpl/index.md) — 编译防火墙、`std::unique_ptr` 不完整类型析构陷阱与 Fast PImpl。
- [C++ Header-Only 与实现分离](https://light-city.github.io/stories_things/zh/cpp-idioms/header-only-vs-implementation/index.md) — 权衡模板库与动态库的编译速度、内联优化和分发成本。
- [C++ 依赖注入](https://light-city.github.io/stories_things/zh/cpp-idioms/dependency-injection-cpp/index.md) — 在 C++ 中分别用构造函数多态与编译期模板策略解耦测试依赖。

### 3. 类型安全与泛型设计
- [C++ `enum class` 强类型枚举](https://light-city.github.io/stories_things/zh/cpp-idioms/enum-class/index.md) — 消除传统枚举的名称污染与隐式整型转换隐患。
- [C++ 避免默认构造函数](https://light-city.github.io/stories_things/zh/cpp-idioms/avoid-default-constructor/index.md) — 用类型系统消除“半初始化对象”状态。
- [C++ 类模板优于函数模板](https://light-city.github.io/stories_things/zh/cpp-idioms/class-template-over-function-template/index.md) — 为什么偏特化与定制点更适合通过类模板实现。
- [C++ Mixin 惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/mixin-idiom/index.md) — 通过模板继承实现零虚表开销的横切能力组合。
- [C++ 成员指针与类型信息](https://light-city.github.io/stories_things/zh/cpp-idioms/member-pointer-type-info/index.md) — 成员函数指针与数据成员指针的语法与回调应用。

### 4. 性能技巧与语言冷知识
- [C++ 延迟计算惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/lazy-evaluation-cpp/index.md) — 表达式模板与按需计算思想。
- [C++ 查表法惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/lookup-table-idiom/index.md) — 用 `constexpr` 查表将分支与复杂计算降为 $O(1)$ 访存。
- [C++ 三字母词（Trigraphs）](https://light-city.github.io/stories_things/zh/cpp-idioms/trigraphs-cpp/index.md) — 了解历史词法陷阱与 C++17 移除背景。

> 配套源码：[`codingStyleIdioms/`](https://github.com/Light-City/CPlusPlusThings/tree/master/codingStyleIdioms)
