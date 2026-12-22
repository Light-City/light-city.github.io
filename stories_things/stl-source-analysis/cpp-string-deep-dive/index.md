# Modern C++ `std::string` Deep Dive (C++11–C++23)

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/stl-source-analysis/cpp-string-deep-dive/) · 2026-12-22

`std::string` (`std::basic_string<char>`) has evolved dramatically from C++11's ban on Copy-On-Write (COW) in favor of Small String Optimization (SSO) through C++23's zero-initialization-free `resize_and_overwrite`.

---

## 1. Character & String Specializations

| Type | Code Unit | Standard | Notes |
| :--- | :---: | :---: | :--- |
| `std::string` | `char` | C++98 | Narrow bytes; de-facto UTF-8 carrier in cross-platform systems |
| `std::wstring` | `wchar_t` | C++98 | Non-portable width: 16-bit on Windows, 32-bit on Linux/macOS |
| `std::u16string` | `char16_t` | **C++11** | UTF-16 code units (`u"..."`) |
| `std::u32string` | `char32_t` | **C++11** | UTF-32 code points (`U"..."`) |
| `std::u8string` | `char8_t` | **C++20** | Distinct unsigned UTF-8 type (`u8"..."`) |

---

## 2. Key Milestones Across Standards

- **C++11**: Eliminated COW; standardized null-terminated `data()`; universalized SSO (15 inline chars on libstdc++/MSVC, 22 on libc++).
- **C++17**: Added `std::string_view` (eliminating temporary heap allocations for literal arguments) and mutable `char* data()`.
- **C++20**: Added `starts_with()`, `ends_with()`, and `constexpr std::string` for compile-time string manipulation.
- **C++23**: Added `contains()` and `resize_and_overwrite()` (eliminating redundant zero-fill before C API writes).

```cpp
// C++23: write directly into uninitialized string capacity without redundant memset(0)
std::string buf;
buf.resize_and_overwrite(64, [](char* p, std::size_t cap) noexcept {
    int n = std::snprintf(p, cap, "id=%d", 1024);
    return n > 0 ? static_cast<std::size_t>(n) : 0;
});
```

> Related: [`std::string` & `string_view` Interview Traps](https://light-city.github.io/stories_things/stl-source-analysis/cpp-string-interview/index.md) · [`std::string` SSO Benchmark](https://light-city.github.io/stories_things/cpp-benchmarks/cpp-sso-benchmark/index.md)
