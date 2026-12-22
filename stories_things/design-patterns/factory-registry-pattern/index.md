# Self-Registering Factory Pattern in Modern C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/design-patterns/factory-registry-pattern/) · 2026-12-22

In storage engines (compression codecs), RPC frameworks, and ML runtimes (`REGISTER_KERNEL`), centralized `switch-case` factories violate the Open-Closed Principle. A **self-registering factory** returns `std::unique_ptr<Base>` from a creator map populated automatically by translation units.

---

## 1. Implementation

```cpp
struct ICompressor {
    virtual ~ICompressor() = default;
    virtual std::string compress(const std::string& raw) const = 0;
};

class CompressorFactory {
public:
    using Creator = std::function<std::unique_ptr<ICompressor>()>;

    static CompressorFactory& instance() {
        static CompressorFactory inst; // Initialized on first use (immune to SIOF)
        return inst;
    }

    bool register_codec(std::string key, Creator creator) {
        return registry_.emplace(std::move(key), std::move(creator)).second;
    }

    std::unique_ptr<ICompressor> create(const std::string& key) const {
        auto it = registry_.find(key);
        return it != registry_.end() ? (it->second)() : nullptr;
    }

private:
    std::unordered_map<std::string, Creator> registry_;
};
```

---

## 2. Two Critical Production Pitfalls

1. **Static Initialization Order Fiasco (SIOF)**: Never make `registry_` a global/namespace-scope variable; wrap it inside a function-local `static` (`CompressorFactory::instance()`) so it initializes before the first registrar touches it.
2. **Static library (`.a` / `.lib`) linker dead-stripping**: Linkers drop `.o` members from static archives if no symbol inside them is directly referenced by `main`. Fix with CMake `OBJECT` libraries, CMake 3.24+ `$<LINK_LIBRARY:WHOLE_ARCHIVE,codecs>`, or an explicit `register_all_codecs()` bootstrap function.

> Verified source: [`design_pattern/factory_registry/factory_registry.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/factory_registry/factory_registry.cpp) · Related: [Singleton Pattern](https://light-city.github.io/stories_things/design-patterns/singleton-pattern/index.md)
