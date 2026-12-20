# C++17 `std::variant`: Type-Safe Unions in Practice

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/modern-cpp/cpp17/std-variant/) · 2026-12-17

`std::variant` (header `<variant>`, introduced in C++17) is a **type-safe discriminated union**. Unlike a raw C/C++ `union`, it tracks the currently active alternative at runtime, automatically runs constructors and destructors for non-trivial types (`std::string`, `std::vector`, etc.), and requires **zero heap allocation**.

---

## 1. Quick Comparison

| Dimension | `std::variant<Ts...>` | Raw `union` | Virtual Polymorphism |
| :--- | :--- | :--- | :--- |
| **Type safety** | Compile-time + runtime (`std::bad_variant_access`) | None (reading inactive member is UB) | Runtime (`dynamic_cast`) |
| **Allocation** | Inline stack storage (`max(sizeof(Ts)) + index`) | Inline (`max(sizeof(Ts))`) | Typically heap (`std::unique_ptr`) |
| **Non-trivial types** | Automatic construction & destruction | Manual placement new & explicit dtor | Automatic |
| **Best fit** | **Closed type sets** (AST nodes, state machines, errors) | Low-level bit/protocol layouts | **Open type sets** (plugins) |

---

## 2. Default Construction & `std::monostate`

### How many types are constructed when default-constructing `std::variant`?

**Exactly one: the first alternative (index `0`).**

```cpp
#include <iostream>
#include <string>
#include <variant>

struct A { A() { std::cout << "A()\n"; } };
struct B { B() { std::cout << "B()\n"; } };

int main() {
    std::variant<A, B> v;             // Prints "A()" only; v.index() == 0
    std::variant<std::string, int> s; // Constructs empty std::string; s.index() == 0
}
```

If the first alternative `T0` is not default-constructible, default-constructing the `variant` fails to compile — **even if later alternatives are default-constructible**.

### Handling Non-Default-Constructible Types

```cpp
struct X { explicit X(int v) : v_(v) {} int v_; };
struct Y { explicit Y(double v) : v_(v) {} double v_; };

// std::variant<X, Y> a1; // Compile error: X is not default-constructible
```

Three standard solutions:

1. **Prepend `std::monostate`** (recommended when an explicit "empty/uninitialized" state makes sense):
   ```cpp
   std::variant<std::monostate, X, Y> a1; // Valid; holds std::monostate (index 0)
   ```
2. **Construct with an explicit value or `std::in_place_type` / `std::in_place_index`**:
   ```cpp
   std::variant<X, Y> a2(X{42});
   std::variant<X, Y> a3(std::in_place_type<Y>, 3.14); // In-place, no temporary
   ```
3. **Reorder alternatives** so a naturally default-constructible type comes first.

---

## 3. Safe Value Access

### `std::get` vs `std::get_if`

```cpp
std::variant<int, double, std::string> v = "hello";

// Throws std::bad_variant_access on mismatch
std::cout << std::get<std::string>(v) << '\n';

// Non-throwing pointer lookup (returns nullptr on mismatch)
if (auto* p = std::get_if<std::string>(&v)) {
    std::cout << "string = " << *p << '\n';
}
```

### Exhaustive Matching with `std::visit` + `overloaded`

```cpp
template <class... Ts>
struct overloaded : Ts... {
    using Ts::operator()...;
};
template <class... Ts>
overloaded(Ts...) -> overloaded<Ts...>; // Optional in C++20+

using Value = std::variant<int, double, std::string>;

void print_value(const Value& v) {
    std::visit(overloaded{
        [](int i) { std::cout << "int: " << i << '\n'; },
        [](double d) { std::cout << "double: " << d << '\n'; },
        [](const std::string& s) { std::cout << "string: " << s << '\n'; },
    }, v);
}
```

If you later add a new type to `Value` and forget to handle it in `overloaded`, the compiler immediately flags it.

---

## 4. Memory Layout & Performance

On GCC (libstdc++) and Clang (libc++), the footprint is:

$$\text{sizeof(variant)} = \text{align\_up}\Big(\max_i \text{sizeof}(T_i) + \text{sizeof}(\text{index\_t}),\ \max_i \text{alignof}(T_i)\Big)$$

- For $\le 255$ alternatives, `index_t` is 1 byte (`unsigned char`).
- **Avoid skewed sizes**: Mixing a 256-byte struct with an `int` forces every instance to reserve 264 bytes. Wrap rare oversized alternatives in `std::unique_ptr<BigStruct>`.
- **`std::visit` dispatch**: Typically lowers to an $O(1)$ jump table and is often fully inlined under `-O2`.

---

## 5. Exception Safety: `valueless_by_exception`

If assigning or emplacing a new alternative throws **after** destroying the previous value and **before** constructing the new one, `v.valueless_by_exception()` becomes `true` (`v.index() == std::variant_npos`).

- **Mitigation**: Mark move constructors of alternative types `noexcept` whenever possible.
- Assigning or calling `emplace` with a valid value restores the variant from the valueless state.

---

## 6. Common Interview Questions

1. **`std::variant` vs `std::any`?** `std::variant` holds a closed set of known types with zero heap allocation; `std::any` holds any copy-constructible type via type erasure and allocates on the heap once past SBO.
2. **Can `std::variant` hold references, arrays, or `void`?** No. Use `std::reference_wrapper<T>` for references and `std::monostate` for empty states.
3. **Why use `std::variant` for state machines?** Each state is a distinct struct; transitions via `std::visit` stay stack-allocated, cache-friendly, and statically checked.

> Related: [C++ `union` Deep Dive](https://light-city.github.io/stories_things/cpp-things/union/index.md) · [C++17 Feature Hub](https://light-city.github.io/stories_things/modern-cpp/cpp17/index.md)
