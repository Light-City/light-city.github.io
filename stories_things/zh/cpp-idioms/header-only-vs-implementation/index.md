# C++ Header-Only 与声明实现分离详解

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-idioms/header-only-vs-implementation/) · 2026-12-17

在 C++ 面试与库架构设计中，“Header-Only vs 声明与实现分离（`.hpp/.cpp`）”是最能考察工程师对**编译链接模型（Translation Unit & ODR）**理解深度的经典问题。

---

## 1. Header-Only 与声明实现分离怎么选？

| 维度 | Header-Only（全头文件） | 声明与实现分离（`.hpp` + `.cpp`） |
| :--- | :--- | :--- |
| **接入成本** | 极低：拷贝头文件即可，无需链接 `.a`/`.so`（如 `nlohmann/json`、`fmt`、Eigen） | 需要配置构建系统链接静态库/动态库 |
| **编译速度** | 差：每个 `#include` 它的 `.cpp` 都要重复解析与编译，改动一行引发大面积重编 | **优秀**：修改 `.cpp` 实现只需重编 1 个翻译单元 |
| **内联优化** | 天然支持跨模块内联（不依赖 LTO） | 非 LTO 模式下跨翻译单元难以内联 |
| **ABI 与信息隐藏** | 无法隐藏实现细节，难以维护二进制兼容 | 配合 [PImpl 惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/pimpl/index.md) 可实现强 ABI 稳定与代码隐藏 |
| **典型适用场景** | 高度泛型模板库、轻量工具库 | 大型业务工程、底层引擎、闭源 SDK 与共享库 |

---

## 2. C++ 里所有函数都能声明与实现分离吗？为什么？

**答案：不能。** 以下三类实体在传统编译模型下必须让编译器在**调用点可见其完整定义**：

1. **函数模板与类模板的成员函数**：模板不是真正的机器码，而是“代码生成蓝图”。当 `main.cpp` 调用 `max_val<int>(1, 2)` 时，编译器必须在当前翻译单元看到模板定义才能实例化出 `max_val<int>`；如果定义藏在 `math.cpp` 里且未显式实例化，链接阶段必然报 `undefined reference`。
2. **`inline` 函数**：C++ 要求 `inline` 函数在**每一个使用它的翻译单元**中都有完全一致的定义（满足 ODR 规则），否则无法完成内联展开且行为未定义。
3. **`constexpr` / `consteval` 函数**：编译期求值需要编译器在调用点直接解释执行函数体，因此定义必须放在头文件中。

---

## 3. 模板的声明与实现分离：3 种工程方案对比

如果你希望头文件保持干净，或者必须把模板实现拆出主头文件，有 3 种主流方案：

### 方案一：`.hpp` + `.tpp`（或 `.inl`）文件拆分（最常用）

在头文件末尾 `#include "matrix.tpp"`，逻辑上分离声明与实现，编译期仍合并在同一翻译单元：

```cpp
// matrix.hpp
#pragma once
template <typename T>
class Matrix {
public:
    explicit Matrix(std::size_t n);
    T trace() const;
};

#include "matrix.tpp" // 放在声明之后
```

- **优点**：头文件清爽易读，支持任意类型 `T` 实例化。
- **缺点**：并未减少编译时间（本质上仍是头文件包含）。

### 方案二：显式模板实例化（Explicit Instantiation，适合类型集合有限）

如果你明确知道模板只会用于少数几种类型（如 `float`、`double`），可以把实现真正放进 `.cpp`，并在 `.cpp` 末尾显式实例化，同时在 `.hpp` 用 `extern template` 禁止调用方重复实例化：

```cpp
// solver.hpp
#pragma once
template <typename T>
class Solver {
public:
    T solve(T x) const;
};
extern template class Solver<float>;
extern template class Solver<double>;

// solver.cpp
#include "solver.hpp"
template <typename T>
T Solver<T>::solve(T x) const { return x * x + T{1}; }

template class Solver<float>;
template class Solver<double>;
```

- **优点**：**真正大幅缩短编译时间**，且彻底隐藏实现源码。
- **缺点**：调用方无法对未列出的自定义类型进行实例化（会链接报错）。

### 方案三：C++20 Modules（现代终极解）

使用 C++20 `export module` 将模板接口编译为二进制模块接口（BMI），既支持任意类型实例化，又避免文本级 `#include` 重复解析：

```cpp
// math.ixx
export module mymath;
export template <typename T>
T add(T a, T b) { return a + b; }
```

- **优点**：消除宏污染，显著加速大型模板工程编译。
- **缺点**：目前仍受限于团队编译器版本与 CMake/Bazel 构建链成熟度。

> 相关阅读：[C++ PImpl 编译防火墙](https://light-city.github.io/stories_things/zh/cpp-idioms/pimpl/index.md) · [C++20 模块 Modules](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-modules/index.md) · [C++ 惯用法专栏](https://light-city.github.io/stories_things/zh/cpp-idioms/index.md)
