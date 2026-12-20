# C++17 `std::variant` 详解：类型安全的联合体

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/std-variant/) · 2026-12-17

`std::variant` 是 C++17 引入的**类型安全联合体（type-safe union）**，定义在 `<variant>` 头文件中。与传统 `union` 相比，它会在编译期与运行期严格追踪当前活跃的类型索引，自动调用非平凡类型（如 `std::string`、`std::vector`）的构造与析构函数，同时**不涉及任何堆内存分配**。

---

## 1. 一句话核心结论

| 维度 | `std::variant<Ts...>` | 传统 `union` | 虚函数多态（基类指针） |
| :--- | :--- | :--- | :--- |
| **类型安全** | 编译期 + 运行期检查（`std::bad_variant_access`） | 无类型记录，读错成员即 UB | 运行期安全（`dynamic_cast`） |
| **内存分配** | 栈上内联（`max(sizeof(Ts)) + index`） | 栈上内联（`max(sizeof(Ts))`） | 通常需堆分配（`unique_ptr` / `new`） |
| **非平凡类型管理** | 自动构造、拷贝、移动、析构 | 需手动 placement new 与显式析构 | 自动管理 |
| **扩展性** | 适合**封闭类型集合**（如 AST 节点、状态机、错误码） | 适合底层协议/位表示 | 适合**开放类型集合**（插件架构） |

---

## 2. 默认构造规则与 `std::monostate`

### 问题 1：`std::variant` 默认构造会构造几个类型？

**答案：只构造第 1 个备选类型（索引 `0`）。**

```cpp
#include <iostream>
#include <string>
#include <variant>

struct A {
    A() { std::cout << "A()\n"; }
};

struct B {
    B() { std::cout << "B()\n"; }
};

int main() {
    std::variant<A, B> v;          // 只输出 "A()"，v.index() == 0
    std::variant<std::string, int> s; // 构造空 std::string，s.index() == 0
}
```

- `std::variant` 默认构造时总是值初始化**第一个类型 `T0`**。
- 如果 `T0` 没有默认构造函数，**即使后面的 `T1`、`T2` 有默认构造函数，默认构造 `std::variant` 也会直接编译失败**。

### 问题 2：所有类型都没有默认构造函数怎么办？

```cpp
struct X {
    explicit X(int v) : v_(v) {}
    int v_;
};

struct Y {
    explicit Y(double v) : v_(v) {}
    double v_;
};

// std::variant<X, Y> a1;  // 编译错误！X 不可默认构造
```

有 3 种常见解决方式：

1. **在首位加入 `std::monostate`（推荐，用于表示“空状态”）**：
   ```cpp
   std::variant<std::monostate, X, Y> a1; // OK，默认处于 std::monostate（index == 0）
   ```
   `std::monostate` 是标准库提供的空结构体占位类型（大小通常为 1 字节，支持默认构造、比较与哈希），专门用于让不包含可默认构造类型的 `std::variant` 支持默认构造，或表达“尚未初始化”的语义。
2. **显式提供初始值或使用 `std::in_place_type` / `std::in_place_index` 原位构造**：
   ```cpp
   std::variant<X, Y> a2(X{42});
   std::variant<X, Y> a3(std::in_place_type<Y>, 3.14); // 零临时对象原位构造
   std::variant<X, Y> a4(std::in_place_index<0>, 100);
   ```
3. **调整类型顺序**：如果某个备选类型本身可默认构造且适合作为默认值，把它放在第一位。

---

## 3. 安全访问值的三种方式

### 3.1 `std::get` 与 `std::get_if`

```cpp
std::variant<int, double, std::string> v = "hello";

// 方式 1：std::get —— 类型不匹配会抛出 std::bad_variant_access
try {
    std::cout << std::get<std::string>(v) << '\n';
    std::cout << std::get<int>(v) << '\n'; // 抛异常
} catch (const std::bad_variant_access& e) {
    std::cerr << "Access error: " << e.what() << '\n';
}

// 方式 2：std::get_if —— 传指针，不匹配返回 nullptr（零异常开销）
if (auto* p = std::get_if<std::string>(&v)) {
    std::cout << "string value = " << *p << '\n';
}
```

### 3.2 `std::visit` + `overloaded` 模式（最推荐）

在工程中，用 `std::visit` 配合经典的 `overloaded` 辅助模板可以实现**编译期穷尽检查（exhaustive matching）**——一旦往 `variant` 里新增类型而漏写分支，编译器会直接报错：

```cpp
#include <iostream>
#include <string>
#include <variant>

template <class... Ts>
struct overloaded : Ts... {
    using Ts::operator()...;
};
// C++17 需要显式推导指引；C++20 起可省略
template <class... Ts>
overloaded(Ts...) -> overloaded<Ts...>;

using Value = std::variant<int, double, std::string>;

void print_value(const Value& v) {
    std::visit(overloaded{
        [](int i) { std::cout << "int: " << i << '\n'; },
        [](double d) { std::cout << "double: " << d << '\n'; },
        [](const std::string& s) { std::cout << "string: " << s << '\n'; },
    }, v);
}
```

---

## 4. 内存布局与性能特征

在 x86-64 GCC (libstdc++) / Clang (libc++) 上，`std::variant<Ts...>` 的内存大小遵循：

$$\text{sizeof(variant)} = \text{align\_up}\Big(\max_i \text{sizeof}(T_i) + \text{sizeof}(\text{index\_t}),\ \max_i \text{alignof}(T_i)\Big)$$

- 当备选类型数 $\le 255$ 时，`index_t` 通常只占 **1 字节**（`unsigned char`）。
- 例如 `std::variant<int, double>`：最大成员 8 字节 + 1 字节索引，按 8 字节对齐后为 **16 字节**。
- **避免大小失衡**：如果把一个 256 字节的 `BigStruct` 和一个 4 字节的 `int` 放进同一个 `variant`，哪怕存的是 `int`，每个对象也会占 264 字节。此时应将超大成员包装为 `std::unique_ptr<BigStruct>`。
- **`std::visit` 分发开销**：标准库通常生成静态函数指针跳转表（jump table），时间复杂度 $O(1)$，在开启 `-O2` 且访问者足够简单时常被编译器完全内联。

---

## 5. 异常安全陷阱：`valueless_by_exception`

如果从一个活跃类型 `A` 切换赋值给另一个类型 `B`，在销毁旧对象 `A` 之后、构造新对象 `B` 时**抛出异常**，`std::variant` 会进入特殊的空壳状态：`v.valueless_by_exception() == true`（此时 `v.index() == std::variant_npos`）。

- **如何避免**：尽量让备选类型的移动构造函数标记为 `noexcept`，或使用 `emplace` 时做好异常边界处理。
- 处于 `valueless_by_exception` 状态的对象，重新 `emplace` 或赋值合法值后可恢复正常。

---

## 6. 常见面试追问

1. **`std::variant` 和 `std::any` 有什么区别？**
   - `std::variant` 是**封闭类型集合**、编译期已知大小、无堆分配；`std::any` 可存任意可拷贝类型（开放集合），超过小对象优化（SBO）阈值时会触发堆分配和类型擦除。
2. **`std::variant` 能不能存引用或数组或 `void`？**
   - 不能。若要存引用，可使用 `std::reference_wrapper<T>` 或指针；若要表示空状态，使用 `std::monostate`。
3. **如何用 `std::variant` 替代虚函数实现零堆分配状态机？**
   - 将每个状态定义为独立结构体（`struct Idle {}; struct Running { int fd; }; struct Closed {};`），用 `std::variant<Idle, Running, Closed>` 存储当前状态，配合 `std::visit` 处理事件迁移，既有缓存局部性，又免去了堆分配与虚表指针开销。

> 配套可编译源码：[`cpp2.0/cpp17/std_variant.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/cpp2.0/cpp17/std_variant.cpp) · 相关阅读：[C++ `union` 联合体详解](https://light-city.github.io/stories_things/zh/cpp-things/union/index.md) · [C++17 核心特性总览](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/index.md)
