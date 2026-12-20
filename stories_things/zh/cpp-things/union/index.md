# C++ `union` 联合体详解

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/union/) · 2026-12-17

`union`（联合体）是一种所有非静态数据成员**共享同一块起始内存**的特殊类类型。任意时刻最多只有一个数据成员处于“活跃（active）”状态，适合节省内存、实现带标签联合（tagged union）或对接底层 C 协议结构。

---

## 1. 核心规则与内存布局

```cpp
#include <cstdint>
#include <iostream>

union Data {
    uint8_t  bytes[4];
    uint32_t word;
    double   real;
};

int main() {
    std::cout << "sizeof(Data)  = " << sizeof(Data) << '\n';   // 8
    std::cout << "alignof(Data) = " << alignof(Data) << '\n';  // 8
}
```

- **大小与对齐**：`sizeof(U)` 为最大成员大小并按所有成员中**最大对齐值**向上取整。
- **默认访问权限**：与 `struct` 一致，默认 `public`。
- **受限特性**：
  - 不能继承其他类，也不能作为基类被继承；
  - 不能包含虚函数；
  - 不能包含引用类型成员（如 `int&`）。

---

## 2. C++11 非受限联合体（Unrestricted Union）

C++98 禁止 `union` 包含带有自定义构造/析构函数的非平凡类型（如 `std::string`）。**C++11 放开了该限制**，但编译器不知道析构时哪个成员处于活跃状态，因此会**隐式将 `union` 的默认构造/析构函数标记为 `= delete`**，需要开发者结合标签枚举 + `placement new` + 显式析构来手动管理生命周期：

```cpp
#include <iostream>
#include <new>
#include <string>

struct TaggedValue {
    enum class Kind { Int, String } kind = Kind::Int;

    union Storage {
        int i;
        std::string s;
        Storage() : i(0) {}
        ~Storage() {} // 必须手动定义空析构，由外层根据 kind 显式析构
    } storage;

    explicit TaggedValue(int v) : kind(Kind::Int) { storage.i = v; }
    explicit TaggedValue(std::string v) : kind(Kind::String) {
        new (&storage.s) std::string(std::move(v));
    }

    ~TaggedValue() {
        if (kind == Kind::String) {
            storage.s.~basic_string(); // 显式调用析构函数
        }
    }
};
```

> 在 C++17 及以上，除非你在实现极其底层的内存分配器或标准库组件，否则**强烈建议直接使用 [`std::variant`](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/std-variant/index.md)** 替代手写 Tagged Union。

---

## 3. 匿名联合体（Anonymous Union）

匿名 `union` 可以直接把成员暴露到外层作用域，常用于封装协议包或变体结构：

```cpp
struct Packet {
    int type;
    union {
        int   int_payload;
        float float_payload;
    }; // 可直接访问 pkt.int_payload / pkt.float_payload
};
```

- 匿名 `union` 不能包含 `private` / `protected` 成员，也不能定义成员函数。
- 定义在命名空间或全局作用域的匿名 `union` 必须声明为 `static`。

---

## 4. 活跃成员与类型双关（Type Punning）陷阱

在 **C++ 标准**（不同于 C99/C11）中，**写入 `union` 的成员 `a` 后再去读取非活跃成员 `b` 属于未定义行为（UB）**！

- 唯一例外：两个成员均为标准布局结构体且共享相同前缀（common initial sequence）。
- 如果你需要把 `float` 的二进制位解释为 `uint32_t`，**不要用 `union` 做类型双关**，应使用：
  - C++20：`std::bit_cast<uint32_t>(f)`
  - C++11/17：`std::memcpy(&u, &f, sizeof(u))`（编译器会优化为单条寄存器指令）

---

## 5. `union` vs `struct` vs `std::variant`

| 特性 | `struct` | `union` | `std::variant`（C++17） |
| :--- | :--- | :--- | :--- |
| 内存占用 | 各成员之和 + 对齐填充 | 最大成员大小 + 对齐填充 | 最大成员 + 1 字节类型索引 |
| 同时活跃成员 | 全部 | 至多 1 个 | 恰好 1 个（异常时可能为空） |
| 非平凡类型管理 | 自动 | 需手写 placement new 与析构 | 自动 |
| 类型安全 | 编译期强类型 | 无运行期检查 | 编译期 + 运行期检查 |

> 配套源码：[`basic_content/union`](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/union) · 相关阅读：[C++17 `std::variant` 详解](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/std-variant/index.md) · [C++ 与 Rust 析构对比](https://light-city.github.io/stories_things/zh/cpp-things/cpp-vs-rust-destructor/index.md)
