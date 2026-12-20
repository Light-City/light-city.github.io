# `memcpy` vs `std::copy` in C++: Performance, Safety & Internals

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-benchmarks/memcpy-vs-std-copy/) · 2026-12-17

Should you replace `std::copy` with `std::memcpy` for speed?

**Short answer**: For contiguous ranges of **trivially copyable** types (`std::is_trivially_copyable_v<T>`), GCC `libstdc++`, Clang `libc++`, and MSVC STL automatically lower `std::copy` to `__builtin_memmove` / SIMD instructions under `-O2`/`-O3`. Runtime performance is virtually identical, while `std::copy` remains type-safe and immune to silent UB when structs evolve.

---

## 1. Comparison Matrix

| Dimension | `std::copy` | `std::memcpy` | `std::memmove` |
| :--- | :--- | :--- | :--- |
| **Supported types** | Any copy-assignable type (`std::string`, custom classes) | **Only `std::is_trivially_copyable`** (else UB) | **Only `std::is_trivially_copyable`** (else UB) |
| **Overlapping ranges** | Safe unless `d_first` is inside `[first, last)` | **Strictly forbidden (UB)** | **Always safe** |
| **Null pointer + 0 bytes** | Safe (`std::copy(p, p, q)`) | **UB (`memcpy(nullptr, nullptr, 0)`)** | **UB (`memmove(nullptr, nullptr, 0)`)** |
| **Optimization** | Auto-dispatches to `memmove`/SIMD for trivial contiguous data | Builtin vectorized copy | Builtin vectorized copy + direction check |

---

## 2. Why `std::copy` Matches `memcpy` Under the Hood

Inside GCC `libstdc++` (`<bits/stl_algobase.h>`), `std::copy` inspects iterator category and type traits at compile time:

```cpp
template <typename T>
T* __copy_move_a(const T* first, const T* last, T* result) {
    const ptrdiff_t n = last - first;
    if constexpr (std::is_trivially_copy_assignable_v<T>) {
        if (n > 0) {
            __builtin_memmove(result, first, sizeof(T) * n);
        }
        return result + n;
    } else {
        for (; first != last; ++first, ++result) *result = *first;
        return result;
    }
}
```

- The `n > 0` guard prevents null-pointer UB on empty ranges.
- If someone later adds a `std::string` field to a struct, `std::copy` automatically switches to element-wise copy assignment, whereas `memcpy` would silently corrupt heap pointers and trigger double-free crashes.

---

## 3. Quick-Bench Measurement

> Benchmark link: [Quick-Bench: `std::copy` vs `memcpy`](https://quick-bench.com/q/QER6YyI5f33kmqNqV7_Zdw8P5AE)

![](https://light-city.github.io/stories_things/assets/images/2024/bench/img/copy_memcpy.png)

Both execute within measurement noise under `-O3`.

---

## 4. Common Pitfalls & Modern Alternatives

- **Type punning (`float` ↔ `uint32_t`)**: Use C++20 `std::bit_cast<uint32_t>(f)` instead of `memcpy` or UB `reinterpret_cast`.
- **Guarded raw `memcpy` for verified hot paths**:
  ```cpp
  template <typename T>
  void fast_copy_non_overlapping(const T* __restrict src, T* __restrict dst, std::size_t count) {
      static_assert(std::is_trivially_copyable_v<T>, "T must be trivially copyable");
      if (count > 0) std::memcpy(dst, src, count * sizeof(T));
  }
  ```

---

## 5. Practical Rule of Thumb

Default to **`std::copy` / `std::ranges::copy`**. Reach for `std::memcpy` only when deserializing raw byte buffers (with `static_assert(std::is_trivially_copyable_v<T>)`) or after profiling proves an actual bottleneck.

> Related: [C++ Benchmarks Hub](https://light-city.github.io/stories_things/cpp-benchmarks/index.md) · [GCC STL Source Analysis](https://light-city.github.io/stories_things/stl-source-analysis/index.md)
