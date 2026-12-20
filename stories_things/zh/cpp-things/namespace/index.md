# C++ 命名空间（`namespace`）与作用域运算符（`::`）详解

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/namespace/) · 2026-12-17

命名空间（`namespace`）用于将大型工程中的类、函数、变量与类型别名划分到逻辑作用域中，从根本上避免全局符号冲突。

---

## 1. 作用域解析运算符 `::` 的三种用法

```cpp
#include <iostream>

int count = 0; // 全局命名空间变量

namespace net {
    int count = 10;
}

class Server {
public:
    static int count;
    void show() const {
        int count = 99;
        std::cout << "local   = " << count << '\n';         // 99
        std::cout << "global  = " << ::count << '\n';       // 0  （全局作用域符）
        std::cout << "net     = " << net::count << '\n';    // 10 （命名空间作用域符）
        std::cout << "Server  = " << Server::count << '\n'; // 42 （类作用域符）
    }
};
int Server::count = 42;
```

- **全局作用域符 `::name`**：当局部变量遮蔽全局符号时，显式访问全局命名空间。
- **命名空间作用域符 `ns::name`**：限定符号属于指定命名空间。
- **类作用域符 `Class::name`**：访问类的静态成员、嵌套类型或在类外定义成员函数。

---

## 2. 现代 C++ 命名空间语法演进

### 2.1 嵌套命名空间简化（C++17）与命名空间别名

```cpp
// C++17 起可直接扁平化书写，无需层层缩进
namespace company::storage::v2 {
    struct Engine {};
}

// 命名空间别名：缩短长前缀，且不污染作用域
namespace store = company::storage::v2;
store::Engine engine;
```

### 2.2 匿名命名空间 vs `static`

在 `.cpp` 源文件中隐藏仅限本翻译单元使用的辅助函数与类时，**现代 C++ 推荐使用匿名命名空间**（而非 C 风格 `static`）：

```cpp
namespace {
    // 拥有内部链接（internal linkage），其他 .cpp 文件无法链接到这些符号
    int helper_counter = 0;
    struct LocalHelper { /* static 无法修饰类定义，但匿名命名空间可以！ */ };
    void parse_internal() {}
}
```

| 维度 | `namespace { ... }`（推荐） | 文件作用域 `static` |
| :--- | :--- | :--- |
| 可修饰对象 | 函数、变量、**类、结构体、模板、枚举** | 仅函数与变量 |
| 链接属性 | 内部链接（C++11 起） | 内部链接 |
| 模板实参 | 可作为模板类型参数 | 不适用 |

### 2.3 `inline namespace`：库版本演进与 ABI 隔离（C++11）

`inline namespace` 中的符号会自动提升到外层命名空间，同时在符号修饰（name mangling）中保留版本号，是大型库（如 GCC `libstdc++` 的 `std::__cxx11`）实现多 ABI 并存的标准机制：

```cpp
namespace mylib {
    namespace v1 {
        struct Config { int timeout; };
    }
    inline namespace v2 {
        struct Config { int timeout; int retries; };
    }
}

mylib::Config cfg;     // 默认使用最新的 v2::Config
mylib::v1::Config old; // 老代码仍可显式指定 v1::Config，且两者符号名不同不会冲突
```

---

## 3. ADL（参数依赖查找，Koenig Lookup）

调用非限定函数 `f(x)` 时，编译器不仅在当前作用域查找 `f`，还会自动到**实参 `x` 所属类型的命名空间**里查找 `f`。这就是为什么你写 `std::cout << "hi"` 时无需写 `std::operator<<(std::cout, "hi")`，以及为什么泛型代码中常用经典的 `using std::swap; swap(a, b);` 写法：

```cpp
namespace geo {
    struct Point { int x, y; };
    void swap(Point& a, Point& b) noexcept { /* 自定义高效交换 */ }
}

template <typename T>
void generic_swap(T& a, T& b) {
    using std::swap; // 兜底：若 T 没有自定义 swap 则调用 std::swap
    swap(a, b);      // ADL 优先找到 geo::swap(Point&, Point&)
}
```

---

## 4. 工程避坑：为什么严禁在头文件写 `using namespace std;`？

1. **污染所有间接包含该头文件的翻译单元**，调用方无法撤销该指令；
2. **极易引发静默重载劫持或编译歧义**：例如 `std::distance`、`std::count`、`std::size`、`std::byte` 与业务代码同名，升级 C++17/20 标准时可能突然编译报错或悄悄调用到错误重载；
3. **规范做法**：头文件一律写完整前缀 `std::string`；`.cpp` 源文件内最多按需引入单个符号（如 `using std::cout;`）。

> 配套源码：[`basic_content/maohao/maohao.cpp`](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/maohao/maohao.cpp) · 相关阅读：[C++ `using` 声明与别名](https://light-city.github.io/stories_things/zh/cpp-things/using/index.md) · [C++ `extern` 与链接属性](https://light-city.github.io/stories_things/zh/cpp-things/extern/index.md)
