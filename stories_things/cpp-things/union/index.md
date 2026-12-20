# C++ `union` Deep Dive

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/union/) · 2026-12-17

A C++ `union` is a special class type in which all non-static data members **share the same starting memory address**. At most one member is active at any point in time.

---

## 1. Core Rules & Memory Layout

```cpp
union Data {
    uint8_t  bytes[4];
    uint32_t word;
    double   real;
};
// sizeof(Data) == 8, alignof(Data) == 8
```

- **Size & alignment**: `sizeof(U)` equals the largest member size rounded up to the strictest member alignment.
- **Restrictions**: Cannot inherit from or be inherited by another class, cannot have virtual functions, and cannot hold reference members (`int&`).

---

## 2. C++11 Unrestricted Unions

Since C++11, unions may hold non-trivial types (such as `std::string`). Because the compiler cannot know which member is active at destruction, it marks the union's special member functions as deleted — you must track the active tag manually and pair `placement new` with an explicit destructor call:

```cpp
struct TaggedValue {
    enum class Kind { Int, String } kind = Kind::Int;
    union Storage {
        int i;
        std::string s;
        Storage() : i(0) {}
        ~Storage() {}
    } storage;

    explicit TaggedValue(std::string v) : kind(Kind::String) {
        new (&storage.s) std::string(std::move(v));
    }
    ~TaggedValue() {
        if (kind == Kind::String) storage.s.~basic_string();
    }
};
```

In C++17+, prefer [`std::variant`](https://light-city.github.io/stories_things/modern-cpp/cpp17/std-variant/index.md) over hand-rolled tagged unions unless you are writing low-level library primitives.

---

## 3. Anonymous Unions & Type-Punning UB

- **Anonymous unions** inject their members directly into the enclosing scope (namespace-scope anonymous unions must be `static`).
- **Type-punning warning**: Unlike C99+, reading an inactive member of a `union` in C++ is **Undefined Behavior** (except for the common initial sequence of standard-layout structs). Use C++20 `std::bit_cast` or `std::memcpy` instead.

> Source: [`basic_content/union`](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/union) · Related: [C++17 `std::variant`](https://light-city.github.io/stories_things/modern-cpp/cpp17/std-variant/index.md) · [C++ vs Rust Destructors](https://light-city.github.io/stories_things/cpp-things/cpp-vs-rust-destructor/index.md)
