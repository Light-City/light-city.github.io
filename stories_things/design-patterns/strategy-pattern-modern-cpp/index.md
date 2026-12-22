# Strategy Pattern in Modern C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/design-patterns/strategy-pattern-modern-cpp/) · 2026-12-22

In Modern C++, a single-method Strategy rarely needs a heap-allocated `IStrategy` class hierarchy. Match the mechanism to your extensibility and performance requirements:

| Approach | Heap Allocation | Inlineable | Runtime Swappable | Best For |
| :--- | :---: | :---: | :---: | :--- |
| **`std::function`** | SBO inline for small lambdas | Indirect call | Yes | Ergonomic single-callable rules |
| **`std::variant`** | **Zero** | Jump table / often inlined | Yes | **Closed set** of known value strategies |
| **Template Policy** | **Zero** | **100% (`constexpr`-capable)** | No | Hot inner loops, STL comparators/hashers |
| **`unique_ptr<IStrategy>`** | 1 per strategy | Virtual dispatch | Yes | Multi-method or open plugin architectures |

```cpp
template <typename Policy>
class PolicyPricer {
public:
    explicit constexpr PolicyPricer(Policy p = Policy{}) : policy_(p) {}
    constexpr double compute(double price) const noexcept { return policy_(price); }
private:
    [[no_unique_address]] Policy policy_; // Zero size overhead for stateless policies in C++20
};
```

> Verified source: [`design_pattern/strategy/strategy_modern.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/strategy/strategy_modern.cpp) · Related: [C++17 `std::variant`](https://light-city.github.io/stories_things/modern-cpp/cpp17/std-variant/index.md) · [C++20 `[[no_unique_address]]`](https://light-city.github.io/stories_things/modern-cpp/cpp20/no-unique-address/index.md)
