# C++ `assert` 与 `static_assert` 断言完全指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/assert/) · 2026-12-23

C++ 提供两套互补的契约断言机制：定义在 `<cassert>` 中的运行期宏 **`assert(expr)`**，以及无需头文件的编译期关键字 **`static_assert(expr)`**（C++11 引入，C++17 起可省略提示字符串）。

---

## 1. 运行期 `assert` vs 编译期 `static_assert` vs 异常

| 机制 | 检查时机 | Release (`-DNDEBUG`) 是否保留 | 适用目标 |
| :--- | :---: | :---: | :--- |
| **`static_assert`** | **编译期** | 始终生效（零运行期开销） | 类型大小/对齐契约、模板类型约束、平台位数假设 |
| **`assert(expr)`** | 运行期（仅 Debug） | **被彻底移除！** | 捕获**绝不该发生的内部代码逻辑 Bug**（前置/后置不变量） |
| **异常 / 错误码** | 运行期 | **始终保留** | 处理**预期可能发生的外部错误**（用户输入非法、网络超时、文件不存在） |

---

## 2. `assert` 的工作原理与头号线上事故陷阱

`assert` **是预处理器宏，不是函数**。它的简化展开逻辑等价于：

```cpp
#ifdef NDEBUG
#define assert(expr) ((void)0)
#else
#define assert(expr) ((expr) ? (void)0 : __assert_fail(#expr, __FILE__, __LINE__, __func__))
#endif
```

- CMake 的 `Release` / `RelWithDebInfo` 构建类型会自动传入 `-DNDEBUG`，使所有 `assert(...)` 在预处理阶段直接蒸发为零指令。

### 致命陷阱：千万不要在 `assert()` 里写任何带副作用的代码！

```cpp
// 灾难代码：Debug 模式下测试一切正常；一发到线上 Release (-DNDEBUG)，send_packet() 根本不会被调用！！
assert(send_packet(sock, buf) == 0);

// 正确写法：先把副作用结果存入变量，再对结果做 assert（用 [[maybe_unused]] 消除 Release 未使用变量警告）
[[maybe_unused]] const int rc = send_packet(sock, buf);
assert(rc == 0 && "send_packet invariant violated");
```

> 小技巧：如上所示，利用字符串字面量为真值的特性写 `assert(ptr != nullptr && "Session pointer must be initialized")`，触发断言失败时能把可读提示直接连同文件名和行号一起打印到 `stderr`！

---

## 3. 编译期守门员：`static_assert`（C++11 / C++17）

凡是能在编译期确定的类型大小、缓存行对齐或模板参数约束，一律优先用 `static_assert` 把 Bug 拦在上线前：

```cpp
#include <type_traits>

struct alignas(64) CacheAlignedSlot {
    int id;
    double score;
};

// C++17 起可省略第二个字符串参数
static_assert(sizeof(CacheAlignedSlot) == 64);
static_assert(alignof(CacheAlignedSlot) == 64);

template <typename T>
void fast_serialize(const T& obj) {
    static_assert(std::is_trivially_copyable_v<T>,
                  "fast_serialize requires a trivially copyable type");
    // ...
}
```

> 配套源码：[`basic_content/assert/assert.c`](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/assert/assert.c) · [`ignore_assert.c`](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/assert/ignore_assert.c) · 相关阅读：[C++ 宏与条件编译](https://light-city.github.io/stories_things/zh/cpp-things/macro/index.md) · [C++20 Concepts 概念](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-concepts/index.md)
