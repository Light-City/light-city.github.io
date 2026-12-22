# STL `std::string` 现代演进深析（C++11–C++23）

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/stl-source-analysis/cpp-string-deep-dive/) · 2026-12-23

`std::string` 本质上是类模板 `std::basic_string<CharT, Traits, Allocator>` 对 `char` 的特化。从 C++11 废除写时拷贝（COW）、全面转向短字符串优化（SSO），再到 C++17/20/23 补齐零拷贝视图与高频工程 API，现代 C++ 字符串体系已经发生了彻底进化。

---

## 1. 标准库字符串与字符类型全家福

回答一个高频基础考点：**`char16_t` 与 `char32_t` 是在 C++11 引入的，而专用于 UTF-8 的 `char8_t` 是在 C++20 引入的。**

| 字符串类型 | 底层字符类型 | 引入标准 | 编码语义与注意事项 |
| :--- | :---: | :---: | :--- |
| `std::string` | `char` | C++98 | 单字节窄字符（工程中最常直接承载 UTF-8 字节流） |
| `std::wstring` | `wchar_t` | C++98 | **跨平台宽度不一致**：Windows 为 2 字节（UTF-16），Linux/macOS 为 4 字节（UTF-32） |
| `std::u16string` | `char16_t` | **C++11** | 固定至少 16 位无符号字符，承载 UTF-16（字面量前缀 `u"..."`） |
| `std::u32string` | `char32_t` | **C++11** | 固定至少 32 位无符号字符，承载 UTF-32 单码点（字面量前缀 `U"..."`） |
| `std::u8string` | `char8_t` | **C++20** | 强类型无符号 UTF-8 字符（字面量 `u8"..."` 在 C++20 起类型变为 `const char8_t[]`） |

> **常见编译坑**：不要写 `std::wcout << u32str;`！`std::wcout` 的字符类型是 `wchar_t`，标准库并未为 `std::u16string` / `std::u32string` 重载 `wcout` 流输出（会直接编译报错）。跨平台推荐统一在内部使用 UTF-8 编码的 `std::string` / `std::string_view`。

---

## 2. C++11：废除 COW 与普及 SSO（短字符串优化）

C++11 标准要求 `s[0]`、`s.data()` 在多线程读及非重分配操作下满足严格的迭代器失效契约，彻底终结了 GCC 4.x 时代的写时拷贝（Copy-On-Write）实现。

如今三大主流 STL 均采用 **SSO（Small String Optimization）**：
- 当字符串长度不超过内联阈值（GCC/MSVC 为 **15 字节**，Clang `libc++` 为 **22 字节**）时，字符直接存放在栈上 `std::string` 对象自身空间内，**零 `malloc` 堆分配**！
- 此外，C++11 起标准保证 `s.data()` 与 `s.c_str()` 等价，**始终以 `'\0'` 结尾**；C++17 起进一步开放了非 `const` 的 `char* s.data()`，可直接作为 C API 的可写输出缓冲区。

---

## 3. C++17：`std::string_view` 消除只读传参拷贝

```cpp
#include <iostream>
#include <string>
#include <string_view>

void log_path(std::string_view path) {
    // 无论是字面量、std::string 还是子串切片，均零堆分配传入！
    std::cout << "path=" << path << '\n';
}

int main() {
    log_path("/etc/nginx/nginx.conf"); // 以前传 const std::string& 会隐式堆分配构造临时 string！
    std::string owned = "/var/log/syslog";
    log_path(owned);
}
```

---

## 4. C++20：`constexpr std::string` 与 `starts_with` / `ends_with`

1. **告别手写 `rfind(prefix, 0) == 0`**：`std::string` 与 `std::string_view` 均原生支持 `starts_with` 和 `ends_with`：
   ```cpp
   #include <cassert>
   #include <string>

   int main() {
       const std::string url = "https://light-city.github.io/stories_things/";
       assert(url.starts_with("https://"));
       assert(url.ends_with('/'));
   }
   ```
2. **编译期动态字符串（`constexpr std::string`）**：C++20 允许在编译期 `constexpr` 函数内部构造、拼接与销毁 `std::string`（只要该动态内存不逃逸到运行时，或拷入 `std::array` 中）。

---

## 5. C++23：`contains` 与高性能 `resize_and_overwrite`

C++23 进一步补齐了两项极实用的能力（GCC 12+ / Clang 14+ / MSVC 19.30+ 已全面支持）：

### 5.1 `str.contains(...)`
直观替代易写错的 `str.find(sub) != std::string::npos`：

```cpp
#include <cassert>
#include <string>

int main() {
    const std::string line = "C++23 introduces std::string::contains";
    assert(line.contains("introduces"));
    assert(!line.contains("Java"));
}
```

### 5.2 `str.resize_and_overwrite(max_n, op)`：消除零初始化浪费
以前调用 C API（如 `snprintf`、`read`、压缩库）填充 `std::string` 时，先调用 `s.resize(4096)` 会被迫先把 4096 字节全部清零（`memset 0`），紧接着又被 C API 覆写一遍。C++23 的 `resize_and_overwrite` 直接分配未清零缓冲区并由回调返回真实写入长度，是序列化与网络库的利器：

```cpp
std::string buf;
buf.resize_and_overwrite(64, [](char* p, std::size_t cap) noexcept {
    // 直接往 p 写入数据并返回实际字节数，省去预先清零开销
    int n = std::snprintf(p, cap, "id=%d", 1024);
    return n > 0 ? static_cast<std::size_t>(n) : 0;
});
```

> 相关阅读：[STL `string` 与 `string_view` 悬空视图面试题](https://light-city.github.io/stories_things/zh/stl-source-analysis/cpp-string-interview/index.md) · [`std::string` SSO 性能实测](https://light-city.github.io/stories_things/zh/cpp-benchmarks/cpp-sso-benchmark/index.md) · [`std::string` ABI 兼容性陷阱](https://light-city.github.io/stories_things/zh/cpp-things/cpp-string-abi-compatibility/index.md)
