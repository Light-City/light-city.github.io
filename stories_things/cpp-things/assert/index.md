# C++ `assert` & `static_assert` Guide

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/assert/) · 2026-12-23

C++ provides two zero-overhead assertion tools: the `<cassert>` runtime macro **`assert(expr)`** (active in Debug builds) and the compile-time keyword **`static_assert(expr)`** (C++11, message optional since C++17).

---

## 1. The #1 Production Bug: Side Effects Inside `assert()`

CMake `Release` builds pass `-DNDEBUG`, turning `assert(expr)` into `((void)0)`. Any function call or mutation inside `assert` **disappears completely in production**:

```cpp
// BUG: send_packet() is NEVER called in Release (-DNDEBUG) builds!
assert(send_packet(sock, buf) == 0);

// SAFE: execute first, then assert on the result
[[maybe_unused]] const int rc = send_packet(sock, buf);
assert(rc == 0 && "send_packet failed");
```

---

## 2. Prefer `static_assert` Whenever Evaluable at Compile Time

```cpp
static_assert(sizeof(void*) == 8, "64-bit target required");

template <typename T>
void raw_copy(const T& v) {
    static_assert(std::is_trivially_copyable_v<T>);
}
```

Use `assert` / `static_assert` for **internal programmer invariants**, and exceptions / error codes (`std::expected` / `std::optional`) for **recoverable external runtime failures**.

> Source: [`basic_content/assert/assert.c`](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/assert/assert.c) · Related: [C++ Macros](https://light-city.github.io/stories_things/cpp-things/macro/index.md) · [C++20 Concepts](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-concepts/index.md)
