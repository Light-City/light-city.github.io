# C++ PImpl Idiom: Compilation Firewall & ABI Stability

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-idioms/pimpl/) · 2026-12-17

**PImpl (Pointer to Implementation)** — also known as the **Compilation Firewall** or **Opaque Pointer** idiom — moves a class's private data members and heavy implementation headers out of the public header (`.hpp`) into a separate `Impl` struct defined solely in the source file (`.cpp`).

---

## 1. Why Production C++ Libraries Use PImpl

| Benefit | Mechanism | Real-World Usage |
| :--- | :--- | :--- |
| **Faster incremental builds** | Public headers drop heavy third-party `#include`s; editing private members recompiles only one `.cpp` | Qt (`d-pointer`), LLVM, database SDKs |
| **ABI stability** | `sizeof(Widget)` remains one pointer (8 bytes); adding/reordering private fields does not break binary layout | Shared libraries (`.so` / `.dll`) |
| **True encapsulation** | Internal algorithms and proprietary dependencies stay invisible in public headers | Commercial SDKs |

---

## 2. Modern C++ Implementation (`std::unique_ptr`)

### Public Header (`widget.hpp`)

```cpp
#pragma once
#include <memory>
#include <string>

class Widget {
public:
    explicit Widget(std::string name);
    ~Widget(); // Must be declared here and defined in widget.cpp!

    Widget(Widget&&) noexcept;
    Widget& operator=(Widget&&) noexcept;

    Widget(const Widget& other);
    Widget& operator=(const Widget& other);

    void draw() const;
    const std::string& name() const;

private:
    struct Impl; // Forward declaration (incomplete type)
    std::unique_ptr<Impl> pimpl_;
};
```

### Source File (`widget.cpp`)

```cpp
#include "widget.hpp"
#include <iostream>
#include <vector>

struct Widget::Impl {
    std::string name;
    std::vector<int> cache;

    explicit Impl(std::string n) : name(std::move(n)) {}
    void draw() const { std::cout << "Drawing widget: " << name << '\n'; }
};

Widget::Widget(std::string name)
    : pimpl_(std::make_unique<Impl>(std::move(name))) {}

// Defined where Widget::Impl is complete so default_delete<Impl> compiles
Widget::~Widget() = default;
Widget::Widget(Widget&&) noexcept = default;
Widget& Widget::operator=(Widget&&) noexcept = default;

Widget::Widget(const Widget& other)
    : pimpl_(other.pimpl_ ? std::make_unique<Impl>(*other.pimpl_) : nullptr) {}

Widget& Widget::operator=(const Widget& other) {
    if (this != &other) {
        if (!other.pimpl_) {
            pimpl_.reset();
        } else if (pimpl_) {
            *pimpl_ = *other.pimpl_;
        } else {
            pimpl_ = std::make_unique<Impl>(*other.pimpl_);
        }
    }
    return *this;
}

void Widget::draw() const { pimpl_->draw(); }
const std::string& Widget::name() const { return pimpl_->name; }
```

---

## 3. The Classic Pitfall: Why `~Widget()` Must Be Defined in `.cpp`

If you omit `~Widget()` (or write `~Widget() = default;` in the header), callers hit:

```text
error: invalid application of 'sizeof' to incomplete type 'Widget::Impl'
```

**Why**: The compiler-generated destructor is inline and instantiates `std::default_delete<Impl>` in the caller's translation unit, where `Impl` is still incomplete. The same applies to move constructors and move assignment operators. Declaring them in `.hpp` and defaulting them in `.cpp` after `struct Widget::Impl { ... };` completely solves the issue without paying `std::shared_ptr`'s atomic ref-count overhead.

---

## 4. `const`-Propagation Caveat

Inside a `const` member function, `pimpl_` is `const std::unique_ptr<Impl>`, which prevents reassigning the pointer but **still allows mutating `*pimpl_`**. Guard against accidental mutation with paired accessors:

```cpp
const Impl* impl() const noexcept { return pimpl_.get(); }
Impl* impl() noexcept { return pimpl_.get(); }
```

---

## 5. Runtime Cost & Fast PImpl

Standard PImpl adds one heap allocation per object and one pointer indirection. When you want a compilation firewall without heap allocation, **Fast PImpl** stores an `alignas(kAlign) std::byte storage_[kSize]` buffer inline in the header and constructs `Impl` via placement `new` in the `.cpp`, guarded by `static_assert(sizeof(Impl) <= kSize && alignof(Impl) <= kAlign)`.

---

## 6. When to Use (and Avoid) PImpl

- **Use**: Public C++ SDKs, high fan-out subsystems, shared libraries requiring ABI compatibility.
- **Avoid**: Tiny value types (`Vec3`, `Timestamp`), header-only templates, hot inner-loop objects.

> Related: [Copy-and-Swap Idiom](https://light-city.github.io/stories_things/cpp-idioms/copy-swap/index.md) · [RAII](https://light-city.github.io/stories_things/cpp-idioms/raii/index.md) · [C++ Idioms Hub](https://light-city.github.io/stories_things/cpp-idioms/index.md)
