# Converting `string` to `int` in C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-tools/cpp-string-to-int/) · 2026-12-22

When parsing integers in C++, legacy `atoi` cannot distinguish `"0"` from invalid input `"abc"` and triggers **Undefined Behavior on overflow**. Modern C++17 provides **`std::from_chars`** — zero-allocation, non-throwing, locale-independent, and 3–5x faster than `std::stoi`.

---

## 1. Method Comparison

| Method | Standard | Accepts `string_view` | Error Reporting | Verdict |
| :--- | :---: | :---: | :--- | :--- |
| **`std::from_chars`** | **C++17** | **Yes** (`[first, last)`) | `{ptr, std::errc}` (no exceptions) | **Best choice for hot paths** |
| **`std::stoi`** | C++11 | No (needs `std::string`) | Throws `invalid_argument` / `out_of_range` | Good for simple config code |
| **`std::strtol`** | C89 | Needs `'\0'` | `endptr` + `errno == ERANGE` | Pre-C++17 non-throwing fallback |
| **`std::istringstream`** | C++98 | No | Stream `fail()` | Slow (locale lock overhead) |
| **`std::atoi`** | C89 | Needs `'\0'` | **Returns `0` on failure; UB on overflow** | **Never use in production** |

---

## 2. Recommended: C++17 `std::from_chars`

```cpp
#include <charconv>
#include <optional>
#include <string_view>

std::optional<int> parse_int_strict(std::string_view sv, int base = 10) noexcept {
    int value = 0;
    const char* first = sv.data();
    const char* last  = sv.data() + sv.size();
    auto [ptr, ec] = std::from_chars(first, last, value, base);
    if (ec == std::errc{} && ptr == last) return value; // Rejects trailing junk like "123abc"
    return std::nullopt;
}
```

> **Watch out with `std::stoi`**: `std::stoi("123abc")` silently returns `123` unless you pass `&pos` and verify `pos == s.size()`.
