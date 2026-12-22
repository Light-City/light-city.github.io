# C++ `string` 转 `int` 五种方法全面对比

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-tools/cpp-string-to-int/) · 2026-12-23

将字符串解析为整数是高频基础操作，但许多老代码仍在使用的 `atoi` 在遇到非法输入或溢出时无法安全报错。现代 C++ 已经提供了性能与安全性兼备的零开销方案——**C++17 `std::from_chars`**。

---

## 1. 五种方案核心能力对比

| 方案 | 最低标准 | 支持 `string_view`（免拷贝） | 错误处理机制 | 区域设置（Locale）开销 | 性能与推荐度 |
| :--- | :---: | :---: | :--- | :---: | :--- |
| **1. `std::from_chars`** | **C++17** | **原生支持**（指针区间） | 返回 `{ptr, std::errc}`（**零异常**） | **完全无关（最快）** | **五星首选（比 `stoi` 快 3–5 倍）** |
| **2. `std::stoi` / `stol`** | C++11 | 否（需构造 `std::string`） | 抛 `invalid_argument` / `out_of_range` | 受全局 Locale 影响 | 四星（常规低频业务配置解析） |
| **3. `std::strtol`** | C89 | 要求 `'\0'` 结尾 | `endptr` + 全局 `errno == ERANGE` | 受全局 Locale 影响 | 三星（需零异常的 C++11/14 环境） |
| **4. `std::istringstream`** | C++98 | 否 | 流状态位 `fail()` | 重度锁与 Locale 开销 | 二星（极慢，不推荐单值转换） |
| **5. `std::atoi`** | C89 | 要求 `'\0'` 结尾 | **失败返回 `0`，溢出即未定义行为（UB）！** | 受 Locale 影响 | **一星（生产代码禁用）** |

---

## 2. 现代首选：C++17 `std::from_chars`（零分配、零异常、零锁）

`<charconv>` 中的 `std::from_chars` 专为高性能解析器（JSON、HTTP 头、日志流）设计：它直接接收 `[first, last)` 指针区间（无需 `'\0'` 结尾，完美配合 `std::string_view`），不抛异常，也不查询全局 `locale` 互斥锁：

```cpp
#include <charconv>
#include <iostream>
#include <optional>
#include <string_view>
#include <system_error>

std::optional<int> parse_int_strict(std::string_view sv, int base = 10) noexcept {
    int value = 0;
    const char* first = sv.data();
    const char* last  = sv.data() + sv.size();
    auto [ptr, ec] = std::from_chars(first, last, value, base);

    // 必须同时检查 ec == std::errc{} 且 ptr == last（确保整串完全消费，拒绝 "123abc"）
    if (ec == std::errc{} && ptr == last) {
        return value;
    }
    return std::nullopt;
}

int main() {
    for (std::string_view input : {"42", "-108", "123abc", "99999999999999", ""}) {
        if (auto v = parse_int_strict(input)) {
            std::cout << input << " -> OK: " << *v << '\n';
        } else {
            std::cout << input << " -> INVALID or OVERFLOW\n";
        }
    }
}
```

- `ec == std::errc::invalid_argument`：起始字符不是有效数字；
- `ec == std::errc::result_out_of_range`：数值超出目标整型范围（如 `INT_MAX`）。

---

## 3. `std::stoi` 的部分匹配陷阱

`std::stoi` 很多人只知道它会抛异常，却常忽略**它默认允许尾部垃圾字符**！例如 `std::stoi("123abc")` **不会抛异常**，而是直接返回 `123`！

如果要用 `std::stoi` 做严格校验，必须传入第二个参数 `pos` 检查消费长度：

```cpp
#include <stdexcept>
#include <string>

int parse_stoi_strict(const std::string& s) {
    std::size_t pos = 0;
    int v = std::stoi(s, &pos, 10); // 空串或非数字抛 std::invalid_argument；溢出抛 std::out_of_range
    if (pos != s.size()) {
        throw std::invalid_argument("trailing non-digit characters");
    }
    return v;
}
```

---

## 4. 为什么永远不要用 `atoi`？

1. **无法区分合法 `"0"` 与错误输入 `"abc"`**：两者都返回 `0`；
2. **整数溢出是未定义行为（UB）**：C/C++ 标准明确规定 `atoi("999999999999999")` 的结果未定义；
3. 如果在 C++11/14 环境不能开异常，也应该用 **`std::strtol`**（调用前必须先执行 `errno = 0;`，调用后同时检查 `errno == ERANGE` 与 `endptr`）。

> 配套源码：[`extension/some_problem/string_int.md`](https://github.com/Light-City/CPlusPlusThings/blob/master/extension/some_problem/string_int.md) · 相关阅读：[C++17 `std::string_view` 详解](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/cpp-string-view/index.md)
