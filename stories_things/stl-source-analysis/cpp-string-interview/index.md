# STL `std::string` & `std::string_view` Interview Traps

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/stl-source-analysis/cpp-string-interview/) · 2026-12-17

`std::string_view` (C++17) is a **non-owning**, read-only view over a contiguous character sequence — typically just `{ const char* data; size_t size; }` (16 bytes). While it eliminates unnecessary copies, it also introduces one of the most frequent bugs in modern C++: **dangling views**.

---

## 1. Classic Interview Question: What Happens in Each of the 4 Cases?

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

## 2. Case-by-Case Breakdown

| Case | Outcome | Root Cause |
| :--- | :--- | :--- |
| **Case 1: `getFoo()`** | **Safe** — prints `"It is foo."` | The string literal has **static storage duration** (`.rodata`) and outlives the entire program. |
| **Case 2: `getBar()`** | **Undefined Behavior (Dangling View)** | Local `std::string b` is destroyed upon returning; the returned `string_view` points into freed/dead storage. |
| **Case 3: `svf{"Hello foo"s}`** | **Undefined Behavior (Dangling View)** | `"Hello foo"s` constructs a **temporary `std::string`** destroyed at the semicolon, leaving `svf` dangling immediately. |
| **Case 4: `svff{"Hello foo"sv}`** | **Safe** — prints `"Hello foo"` | `"Hello foo"sv` creates a `constexpr` `string_view` pointing directly at the static literal. |

### Why Case 2 & 3 Sometimes "Appear to Work" Locally

Short strings trigger **SSO (Small String Optimization)**, storing bytes inline on the stack. Until a subsequent call overwrites those stack bytes, reading them may accidentally print the old characters. Enabling **AddressSanitizer** exposes the bug immediately:

```bash
g++ -std=c++17 -g -O1 -fsanitize=address,undefined test_sv.cpp -o test_sv && ./test_sv
```

---

## 3. `std::string` SSO Layouts Across Standard Libraries (64-bit)

| Implementation | `sizeof(std::string)` | Max Inline SSO Capacity | Notes |
| :--- | :---: | :---: | :--- |
| **GCC libstdc++ (C++11 ABI)** | 32 bytes | 15 chars | Pointer + size + 16-byte union buffer |
| **LLVM libc++** | 24 bytes | 22 chars | Bit-packed layout using flag bit in length/capacity |
| **MSVC STL** | 32 bytes | 15 chars | 16-byte inline buffer + size + capacity |
| **Legacy GCC COW (4.x)** | 8 bytes | None | Copy-on-write; deprecated by C++11 thread-safety rules |

---

## 4. Four Production Rules for `std::string_view`

1. **Pass by value as a read-only parameter**: Fits in two registers under System V x86-64 ABI and accepts `const char*`, `std::string`, and `std::string_view` with zero allocations.
2. **Be cautious returning or storing `std::string_view`**: Only do so when the backing buffer's lifetime is guaranteed to outlive the view.
3. **Never assume null-termination**: `sv.data()` on a `substr` is not null-terminated; never pass it directly to C APIs expecting C-strings (`fopen`, `printf("%s", ...)`).
4. **Enable static diagnostics**: Use GCC/Clang `-Wdangling` and `clang-tidy`'s `bugprone-dangling-handle`.

> Related: [C++17 `std::string_view`](https://light-city.github.io/stories_things/modern-cpp/cpp17/cpp-string-view/index.md) · [`std::string` ABI Compatibility](https://light-city.github.io/stories_things/cpp-things/cpp-string-abi-compatibility/index.md)
