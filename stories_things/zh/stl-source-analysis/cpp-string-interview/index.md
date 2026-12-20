# STL `std::string` 与 `std::string_view` 面试题精讲

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/stl-source-analysis/cpp-string-interview/) · 2026-12-17

`std::string_view`（C++17）是一个**非拥有（non-owning）**的字符串只读视图，内部通常仅包含两个字段：`const char* data_` 和 `size_t size_`（16 字节）。它能避免大量不必要的堆拷贝，但也因此带来了 C++ 面试与工程中最常见的一类 Bug——**悬空视图（Dangling View）**。

---

## 1. 经典面试题：下面 4 处输出分别会发生什么？

```cpp
#include <iostream>
#include <string>
#include <string_view>

std::string_view getBar() {
    std::string b{"it is bar."};
    return b;
}

std::string_view getFoo() {
    return "It is foo.";
}

int main() {
    using namespace std::string_literals;
    using namespace std::string_view_literals;

    std::cout << getFoo() << std::endl;    // Case 1
    std::cout << getBar() << std::endl;    // Case 2

    std::string_view svf{"Hello foo"s};
    std::cout << svf << std::endl;         // Case 3

    std::string_view svff{"Hello foo"sv};
    std::cout << svff << std::endl;        // Case 4
}
```

---

## 2. 逐条深度解析

| Case | 结果 | 底层原因 |
| :--- | :--- | :--- |
| **Case 1: `getFoo()`** | **安全，正常输出 `"It is foo."`** | 字符串字面量 `"It is foo."` 具有**静态存储期（static storage duration）**，存于只读数据段（`.rodata`），整个程序运行期间有效。 |
| **Case 2: `getBar()`** | **未定义行为（UB）！悬空视图** | `b` 是函数内的局部 `std::string`。函数返回时 `b` 被销毁，其内部缓冲区（无论是 SSO 栈缓冲区还是堆内存）立即失效，返回的 `string_view` 指向已释放内存。 |
| **Case 3: `svf{"Hello foo"s}`** | **未定义行为（UB）！悬空视图** | `"Hello foo"s` 生成的是一个**临时 `std::string` 对象**。该完整表达式结束（分号处）时临时 `std::string` 立即析构，`svf` 成为悬空视图。 |
| **Case 4: `svff{"Hello foo"sv}`** | **安全，正常输出 `"Hello foo"`** | `"Hello foo"sv` 是 `constexpr` 构造的 `std::string_view`，直接指向静态存储期的字符串字面量，不存在临时 `std::string` 的销毁问题。 |

### 为什么 Case 2 / Case 3 在你本机“看起来”有时还能打印出来？

这是面试高频追问：
1. 对于短字符串（如 `"Hello foo"`，仅 9 字节），现代 `std::string` 会触发 **SSO（Small String Optimization，短字符串优化）**，字符直接存在栈上对象内部而非堆上。
2. 临时对象析构后，栈帧上的旧字节在尚未被下一次函数调用覆写前可能暂时“残留”，造成“看似正常”的假象。
3. 一旦开启 **AddressSanitizer (`-fsanitize=address`)** 或编译优化（`-O2`）或换成长字符串触发堆释放，立刻暴露 `heap-use-after-free` / `stack-use-after-scope` 崩溃！

```bash
# 用 ASan 一键捕获悬空视图
g++ -std=c++17 -g -O1 -fsanitize=address,undefined test_sv.cpp -o test_sv && ./test_sv
```

---

## 3. `std::string` 的底层内存模型（SSO 对比）

面试官常顺带追问主流标准库中 `std::string` 的实现差异（64 位平台）：

| 标准库 | `sizeof(std::string)` | SSO 最大容量（不含 `\0`） | 实现特点 |
| :--- | :---: | :---: | :--- |
| **GCC libstdc++ (C++11 ABI)** | 32 字节 | 15 字节 | 指针 + 长度 + 16 字节内联缓冲区（联合体存 capacity） |
| **LLVM libc++** | 24 字节 | 22 字节 | 利用最低/最高位标志位复用空间，极致紧凑 |
| **MSVC STL** | 32 字节 | 15 字节 | 16 字节内联缓冲区 + size + capacity |
| **GCC 旧版 COW ABI (GCC 4.x)** | 8 字节 | 无（堆分配） | 写时拷贝（Copy-On-Write），C++11 因线程安全与迭代器失效规则已废弃 |

---

## 4. 工程中安全使用 `std::string_view` 的 4 条黄金法则

1. **首选作为函数只读形参（按值传递）**：
   ```cpp
   // 推荐：可零拷贝接收 const char*、std::string、std::string_view
   bool starts_with_http(std::string_view url) {
       return url.substr(0, 7) == "http://";
   }
   ```
   按值传递 `std::string_view` 在 x86-64 System V ABI 下直接通过 2 个寄存器传递，比 `const std::string&` 更快且避免隐式构造临时 `std::string`。
2. **慎作函数返回值与类成员变量**：除非能明确证明底层字符缓冲区的生命周期**严格长于**视图本身（如返回指向成员 `std::string` 或静态字面量的切片）。
3. **不要假设 `sv.data()` 以 `'\0'` 结尾**：`std::string_view` 可能是更大字符串的中间子串（`substr`），将其直接传给 `printf("%s", sv.data())` 或 C API（如 `fopen`）会导致越界读取！必须使用 `printf("%.*s", (int)sv.size(), sv.data())` 或先构造 `std::string`。
4. **开启编译器静态告警**：GCC 13+ / Clang 16+ 的 `-Wdangling` 与 `clang-tidy` 的 `bugprone-dangling-handle` 能在编译期直接拦下 Case 2 / Case 3 这类 Bug。

> 配套可编译源码：[`cpp2.0/cpp17/string_view_safety.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/cpp2.0/cpp17/string_view_safety.cpp) · 相关阅读：[C++17 `std::string_view` 详解](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/cpp-string-view/index.md) · [C++ `std::string` ABI 兼容性](https://light-city.github.io/stories_things/zh/cpp-things/cpp-string-abi-compatibility/index.md)
