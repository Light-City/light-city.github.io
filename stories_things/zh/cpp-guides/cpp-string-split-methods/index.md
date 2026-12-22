# C++ 字符串六种分割方法全面对比

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-guides/cpp-string-split-methods/) · 2026-12-22

C++ 标准库在 C++20 之前没有内置类似 Python `str.split()` 的单函数接口，因此在工程中衍生出多种写法。不同方案在**内存分配次数、时间复杂度、多字符分隔符支持与线程安全性**上差异悬殊。

---

## 1. 六种方案横向选型表

| 方案 | 最低标准 | 多字符分隔符 | 堆分配次数 | 线程安全 | 工程推荐度 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **1. `std::string_view` 零拷贝分割** | C++17 | 支持 | **仅结果 vector 1 次**（子串零拷贝） | 安全 | **五星首选（热路径最快）** |
| **2. `std::string::find` + `substr`** | C++98 | 支持 | 每个非长 SSO 子串 0–1 次 | 安全 | 四星（需独立拥有字符串时用） |
| **3. C++20 `std::views::split`** | C++20 | 支持 | 惰性零分配（按需物化） | 安全 | 四星半（现代管道流式处理） |
| **4. `std::istringstream` + `getline`** | C++98 | 仅单字符 `char` | 流缓冲 + 每个 token 分配 | 安全 | 三星（简单 CSV/配置解析） |
| **5. `std::sregex_token_iterator`** | C++11 | 支持复杂正则 | 极高（状态机编译 + 回溯） | 安全 | 二星（慢 20–50 倍，仅复杂模式用） |
| **6. C 风格 `strtok` / `strtok_r`** | C89/POSIX | 字符集合（OR 语义！） | 原地修改原串插入 `\0` | **`strtok` 线程不安全！** | 一星（现代 C++ 严禁使用 `strtok`） |

---

## 2. 方案一：`std::string_view` 零拷贝分割（C++17 性能首选）

在不修改原字符串且原字符串生命周期覆盖后续消费过程时，返回 `std::vector<std::string_view>` 可以彻底消除子串拷贝：

```cpp
#include <iostream>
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

> **千万别踩的反模式**：有些教程为了省一个 `start` 变量，在循环里写 `s.erase(0, pos + delim.size())`。每次从头部 `erase` 都会把剩余所有字符向前搬移，直接导致时间复杂度从 **$O(N)$ 退化为 $O(N^2)$**！

---

## 3. 方案二：`find` + `substr`（独立拥有 `std::string` 拷贝）

如果原字符串是即将销毁的临时缓冲区，必须保存拥有所有权的 `std::string`：

```cpp
#include <string>
#include <vector>

std::vector<std::string> split_owned(std::string_view str, std::string_view delim) {
    std::vector<std::string> out;
    if (delim.empty()) {
        out.emplace_back(str);
        return out;
    }
    std::size_t start = 0;
    for (std::size_t pos = str.find(delim); pos != std::string_view::npos;
         pos = str.find(delim, start)) {
        out.emplace_back(str.substr(start, pos - start));
        start = pos + delim.size();
    }
    out.emplace_back(str.substr(start));
    return out;
}
```

---

## 4. 方案三：C++20 `std::views::split` 惰性视图

C++20 Ranges 支持**零中间数组分配**的惰性遍历——如果你只是想边分割边过滤或求和，连 `std::vector` 都不需要分配：

```cpp
#include <iostream>
#include <ranges>
#include <string_view>

void print_parts_cpp20(std::string_view input, std::string_view delim) {
    for (auto part : std::views::split(input, delim)) {
        // C++20 中可用 string_view(part.begin(), part.end()) 构造（要求连续范围）
        std::string_view token(&*part.begin(), std::ranges::distance(part));
        std::cout << "[" << token << "]\n";
    }
}
```

*(注：C++23 起 `std::string_view(part)` 已原生支持直接从 `subrange` 构造，并新增 `std::ranges::to<std::vector<std::string>>()` 一键物化。)*

---

## 5. 方案四：`std::istringstream` + `std::getline`（单字符分隔）

```cpp
#include <sstream>
#include <string>
#include <vector>

std::vector<std::string> split_char(const std::string& s, char delim) {
    std::vector<std::string> out;
    std::istringstream iss(s);
    std::string item;
    while (std::getline(iss, item, delim)) {
        out.push_back(std::move(item));
    }
    // 注意：若末尾恰好是分隔符（如 "a,b,"），getline 会忽略末尾空串，需按业务语义补齐
    if (!s.empty() && s.back() == delim) {
        out.emplace_back();
    }
    return out;
}
```

---

## 6. 方案五：`std::sregex_token_iterator`（复杂正则分隔符）

当分隔符是“连续空白符 `\\s+`”或“逗号/分号混合 `[,;]+`”等模式时可使用正则，但切勿用于简单固定分隔符（`std::regex` 构造开销极大）：

```cpp
#include <regex>
#include <string>
#include <vector>

std::vector<std::string> split_regex(const std::string& s, const std::regex& re) {
    // 注意：re 应作为 static const 复用，避免每次调用重新编译状态机
    return {
        std::sregex_token_iterator(s.begin(), s.end(), re, -1),
        std::sregex_token_iterator()
    };
}
```

---

## 7. 方案六：为什么现代 C++ 严禁使用 C 风格 `strtok`？

```cpp
// 危险示例：仅用于维护老旧 C 代码时识别风险！
// char* tok = std::strtok(buf, ",;");
```

`strtok` 有 **三大致命缺陷**：
1. **线程不安全**：内部使用全局静态指针保存扫描位置，两个线程同时调用会互相覆盖数据；
2. **破坏原字符串**：原地把分隔符改写为 `'\0'`，若强转 `(char*)s.c_str()` 写入更会触发**未定义行为（UB）**；
3. **语义完全不同**：`delim = "::"` 在 `strtok` 中不是匹配双冒号子串，而是把任意 `':'` 字符全部当作分隔符，且会自动吞掉连续空字段！

> 相关阅读：[C++17 `std::string_view` 详解](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/cpp-string-view/index.md) · [C++20 Ranges 库导读](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-ranges/index.md)
