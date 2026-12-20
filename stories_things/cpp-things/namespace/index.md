# C++ Namespaces & the Scope Resolution Operator (`::`)

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/namespace/) · 2026-12-17

Namespaces organize classes, functions, and types into logical scopes to prevent symbol collisions across large codebases and third-party libraries.

---

## 1. Three Uses of `::`

```cpp
int count = 0;
namespace net { int count = 10; }
struct Server {
    static inline int count = 42;
    void show() const {
        int count = 99;
        // count == 99, ::count == 0, net::count == 10, Server::count == 42
    }
};
```

- `::name`: global namespace lookup when shadowed by a local variable.
- `ns::name`: namespace-qualified lookup.
- `Class::name`: static members, nested types, and out-of-line member definitions.

---

## 2. Modern Namespace Features

- **C++17 nested namespaces**: `namespace company::storage::v2 { ... }` plus short aliases (`namespace store = company::storage::v2;`).
- **Anonymous namespaces (`namespace { ... }`)**: Preferred over file-scope `static` in `.cpp` files because they grant internal linkage to **types, classes, and templates** as well as functions and variables.
- **`inline namespace` (C++11)**: Exposes symbols to the enclosing namespace while preserving the version tag in mangled names — the standard mechanism for ABI versioning (e.g., libstdc++ `std::__cxx11`).

---

## 3. Argument-Dependent Lookup (ADL)

When calling an unqualified function `swap(a, b)`, the compiler also searches the namespaces of the argument types. That is why generic code uses the two-step idiom:

```cpp
using std::swap;
swap(a, b); // Calls custom ADL swap if available, else falls back to std::swap
```

---

## 4. Engineering Rule: Never Put `using namespace std;` in Headers

Putting `using namespace std;` in a header pollutes every translation unit that transitively includes it and causes silent overload hijacking or C++17/20 upgrade breakages (`std::byte`, `std::size`, `std::count`). Always qualify `std::` in headers.

> Source: [`basic_content/maohao/maohao.cpp`](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/maohao/maohao.cpp) · Related: [C++ `using`](https://light-city.github.io/stories_things/cpp-things/using/index.md) · [C++ `extern` & Linkage](https://light-city.github.io/stories_things/cpp-things/extern/index.md)
