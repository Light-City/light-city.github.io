# C++ Header-Only vs Separate Compilation

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-idioms/header-only-vs-implementation/) · 2026-12-17

Choosing between **header-only** and **`.hpp`/`.cpp` separation** tests your understanding of C++ translation units, linkage, and the One Definition Rule (ODR).

---

## 1. Trade-Off Matrix

| Aspect | Header-Only | `.hpp` + `.cpp` Separation |
| :--- | :--- | :--- |
| **Integration** | Drop-in (no linker config; e.g., `nlohmann/json`, Eigen) | Requires linking `.a`/`.so`/`.lib` |
| **Build speed** | Slower: re-parsed in every TU that includes it | **Fast incremental builds**: editing `.cpp` recompiles 1 TU |
| **ABI & hiding** | Exposes internals; hard to maintain binary compatibility | Strong encapsulation & ABI stability (especially with [PImpl](https://light-city.github.io/stories_things/cpp-idioms/pimpl/index.md)) |

---

## 2. Why Can't All Functions Be Separated into `.cpp`?

Three categories require visible definitions at the call site:
1. **Templates**: Must be instantiated with concrete types at the call site (otherwise `undefined reference` at link time).
2. **`inline` functions**: Must be defined identically in every TU that ODR-uses them.
3. **`constexpr` / `consteval` functions**: Must be evaluated at compile time where called.

---

## 3. Three Ways to Separate Template Declarations and Definitions

1. **`.hpp` + `.tpp` / `.inl` inclusion**: Keeps declaration headers readable by `#include "foo.tpp"` at the bottom of `foo.hpp` (does not cut compile time).
2. **Explicit instantiation (`template class Solver<double>;` + `extern template`)**: Truly hides implementation in `.cpp` and speeds up builds when the supported type set is closed.
3. **C++20 Modules (`export module`)**: Precompiles template interfaces into binary module interfaces (BMI) without repeated header parsing.

> Related: [PImpl Idiom](https://light-city.github.io/stories_things/cpp-idioms/pimpl/index.md) · [C++20 Modules](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-modules/index.md) · [C++ Idioms Hub](https://light-city.github.io/stories_things/cpp-idioms/index.md)
