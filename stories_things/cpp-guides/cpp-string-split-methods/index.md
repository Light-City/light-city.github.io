# Six Ways to Split a String in C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-guides/cpp-string-split-methods/) · 2026-12-23

Different string-splitting techniques in C++ trade off **allocations, multi-character delimiter support, complexity, and thread safety**.

---

## 1. Comparison Matrix

| Approach | Standard | Multi-char Delim | Allocations | Verdict |
| :--- | :---: | :---: | :---: | :--- |
| **1. `std::string_view` + `find`** | C++17 | Yes | 1 (`vector` buffer only) | **Best default for hot paths** |
| **2. `std::string::find` + `substr`** | C++98 | Yes | Per non-SSO token | Best when tokens must own storage |
| **3. `std::views::split`** | C++20 | Yes | **0 (lazy range)** | Best for streaming pipelines |
| **4. `std::istringstream` + `getline`** | C++98 | Single `char` only | Stream + per token | Fine for cold config parsing |
| **5. `std::sregex_token_iterator`** | C++11 | Regex patterns | Heavy | Only for complex regex delimiters |
| **6. `std::strtok`** | C89 | Character set (OR) | Mutates input in place | **Avoid: non-reentrant, mutates buffer, skips empty tokens** |

---

## 2. Recommended: Zero-Copy `std::string_view` Split (C++17)

```cpp
#include <string_view>
#include <vector>

std::vector<std::string_view> split_sv(std::string_view str, std::string_view delim) {
    std::vector<std::string_view> out;
    if (delim.empty()) {
        out.push_back(str);
        return out;
    }
    std::size_t start = 0;
    while (true) {
        const std::size_t pos = str.find(delim, start);
        if (pos == std::string_view::npos) {
            out.push_back(str.substr(start));
            break;
        }
        out.push_back(str.substr(start, pos - start));
        start = pos + delim.size();
    }
    return out;
}
```

> **Performance trap**: Never call `s.erase(0, pos + delim.size())` inside the loop — erasing from the front shifts all remaining bytes on every token, turning an $O(N)$ scan into $O(N^2)$!

---

## 3. Lazy Zero-Allocation Split with C++20 `std::views::split`

```cpp
#include <iostream>
#include <ranges>
#include <string_view>

void print_parts(std::string_view input, std::string_view delim) {
    for (auto part : std::views::split(input, delim)) {
        std::string_view token(&*part.begin(), std::ranges::distance(part));
        std::cout << "[" << token << "]\n";
    }
}
```

> Related: [C++17 `std::string_view`](https://light-city.github.io/stories_things/modern-cpp/cpp17/cpp-string-view/index.md) · [C++20 Ranges](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-ranges/index.md)
