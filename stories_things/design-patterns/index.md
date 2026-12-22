# Modern C++ Design Patterns Hub

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/design-patterns/) · 2026-12-22

Classic GoF patterns written in C++98 style rely heavily on raw pointers and deep virtual hierarchies. Modern C++17/20 replaces much of that boilerplate with `std::unique_ptr`, `std::weak_ptr`, `std::function`, `std::variant`, and compile-time policies.

| Pattern Guide | Modern C++ Upgrade | Verified Source |
| :--- | :--- | :--- |
| **[Singleton Pattern](https://light-city.github.io/stories_things/design-patterns/singleton-pattern/index.md)** | C++11 thread-safe Meyers static local + CRTP mixin | [`design_pattern/singleton`](https://github.com/Light-City/CPlusPlusThings/tree/master/design_pattern/singleton) |
| **[Self-Registering Factory Pattern](https://light-city.github.io/stories_things/design-patterns/factory-registry-pattern/index.md)** | Eliminate giant `switch-case` blocks via creator maps & static registrars | [`factory_registry.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/factory_registry/factory_registry.cpp) |
| **[Thread-Safe `weak_ptr` Observer](https://light-city.github.io/stories_things/design-patterns/observer-pattern-weak-ptr/index.md)** | Prevent dangling observer UAF and re-entrant callback deadlocks | [`observer_weak_ptr.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/observer/observer_weak_ptr.cpp) |
| **[Strategy Pattern: 3 Modern Paradigms](https://light-city.github.io/stories_things/design-patterns/strategy-pattern-modern-cpp/index.md)** | `std::function` vs stack-allocated `std::variant` vs `constexpr` Policy | [`strategy_modern.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/strategy/strategy_modern.cpp) |
