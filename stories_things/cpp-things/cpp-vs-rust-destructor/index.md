# C++ vs Rust Destructors: Suppressing Destruction Safely

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/cpp-vs-rust-destructor/) · 2026-12-17

Rust provides `std::mem::forget` and `std::mem::ManuallyDrop<T>` to intentionally skip running a value's `Drop` implementation (common in FFI ownership transfer and immortal singletons). In C++, RAII runs destructors automatically at scope exit — here are the idiomatic ways to achieve the same control and why large codebases use them.

---

## 1. Option 1: C++11 Unrestricted `union` (Closest to `ManuallyDrop<T>`)

```cpp
template <typename T>
union ManuallyDrop {
    T value;

    template <typename... Args>
    explicit ManuallyDrop(Args&&... args) : value(std::forward<Args>(args)...) {}

    ~ManuallyDrop() {} // Empty user-defined dtor: compiler will NOT destroy `value`

    ManuallyDrop(const ManuallyDrop&) = delete;
    ManuallyDrop& operator=(const ManuallyDrop&) = delete;

    void drop() noexcept { value.~T(); }
};
```

**Why it works**: Under C++11 (`[class.union]`), the compiler cannot know which union member is active at destruction, so an explicit empty `~ManuallyDrop() {}` suppresses automatic member destruction with zero heap allocation and no `std::launder` gymnastics.

---

## 2. Option 2: `alignas` Buffer + Placement `new`

```cpp
alignas(Foo) std::byte storage[sizeof(Foo)];
Foo* p = new (storage) Foo(42);
// Intentionally omit p->~Foo() to skip destruction
```

---

## 3. Option 3: `std::unique_ptr` with a No-Op Deleter

```cpp
struct NoOpDeleter {
    template <typename T>
    void operator()(T*) const noexcept {}
};
std::unique_ptr<Foo, NoOpDeleter> ptr(new Foo());
```

---

## 4. Real-World Use Case: `NoDestructor<T>` Immortal Singletons

Production codebases like Google Abseil (`absl::NoDestructor<T>`) and Chromium (`base::NoDestructor<T>`) deliberately suppress destructors on process-wide singletons (loggers, registries) to prevent **Static Destruction Order Fiasco** crashes when background threads race with `exit()`, and to let the OS reclaim process memory instantaneously.

> Related: [C++ `union` Deep Dive](https://light-city.github.io/stories_things/cpp-things/union/index.md) · [RAII Idiom](https://light-city.github.io/stories_things/cpp-idioms/raii/index.md) · [Singleton Pattern](https://light-city.github.io/stories_things/design-patterns/singleton-pattern/index.md)
