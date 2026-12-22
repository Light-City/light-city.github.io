# 现代 C++ 策略模式的四种实现：告别过度虚继承

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/design-patterns/strategy-pattern-modern-cpp/) · 2026-12-22

策略模式（Strategy Pattern）的本质是**把一组可互换的算法从上下文类中抽离出来**。在 Java 中你只能定义一个 `IStrategy` 接口再写一堆实现类；而在现代 C++ 中，你有 **4 种不同抽象成本的工具**，按场景精准选型能让代码精简一半且性能翻倍。

---

## 1. 四种实现范式全景对比

| 实现范式 | 堆内存分配 | 调用开销 / 内联能力 | 运行时动态切换 | 适用场景 |
| :--- | :---: | :--- | :---: | :--- |
| **1. `std::function` 函数策略** | 小闭包栈内联（SBO），大闭包堆分配 | 1 次间接调用 | **支持** | 单方法策略（排序、重试退避、计价规则），**代码最简洁** |
| **2. `std::variant` 值语义策略** | **零堆分配** | 跳转表（简单分支常被内联） | **支持** | **策略种类固定（封闭集合）**且追求缓存局部性 |
| **3. 模板 Policy 编译期策略** | **零堆分配** | **零开销（100% 内联，支持 `constexpr`）** | 否（编译期绑定） | 标准库分配器/比较器、数据库算子内核、高频热循环 |
| **4. 经典 `unique_ptr<IStrategy>`** | 每次创建 1 次 `new` | 1 次虚表调用（`vptr`） | **支持** | 策略包含**多个协同虚方法**或需支持外部动态插件（开放集合） |

---

## 2. 范式一：`std::function`（单动作策略首选）

如果一个策略接口里**只有一个 `execute()` 方法**，根本不需要定义 `IStrategy` 基类和一堆派生类——直接存 `std::function`，天然兼容普通函数、Lambda 闭包与仿函数：

```cpp
#include <functional>

class PricingCalculator {
public:
    using StrategyFn = std::function<double(double)>;

    explicit PricingCalculator(StrategyFn fn) : strategy_(std::move(fn)) {}
    void set_strategy(StrategyFn fn) { strategy_ = std::move(fn); }
    double compute(double price) const { return strategy_(price); }

private:
    StrategyFn strategy_;
};

// 调用方一行 Lambda 即可注入策略：
PricingCalculator calc([](double p) { return p * 0.85; });
```

---

## 3. 范式二：`std::variant` 栈上值语义策略（封闭集合零堆分配）

当所有策略在你的模块内部已知（例如：普通价、VIP 折扣、满减券三种），使用 `std::variant` 可以完全消除 `new` 堆分配，把整组策略作为紧凑的值类型存储在 `std::vector` 中：

```cpp
#include <variant>

struct RegularPricing {
    constexpr double operator()(double p) const noexcept { return p; }
};
struct VipDiscount {
    double ratio = 0.8;
    constexpr double operator()(double p) const noexcept { return p * ratio; }
};
struct ThresholdMinus {
    double threshold = 100.0, minus = 20.0;
    constexpr double operator()(double p) const noexcept {
        return p >= threshold ? p - minus : p;
    }
};

using PricingStrategy = std::variant<RegularPricing, VipDiscount, ThresholdMinus>;

double apply_strategy(const PricingStrategy& strategy, double price) noexcept {
    return std::visit([price](const auto& s) { return s(price); }, strategy);
}
```

---

## 4. 范式三：模板 Policy（编译期零开销，STL 同款）

`std::sort(first, last, comp)` 和 `std::unordered_map<K, V, Hash, KeyEqual>` 本质上都是**模板 Policy 策略模式**。编译器能直接看穿 `policy_(price)` 的具体实现并将其内联展开，甚至在编译期求值：

```cpp
template <typename Policy>
class PolicyPricer {
public:
    explicit constexpr PolicyPricer(Policy p = Policy{}) : policy_(p) {}
    constexpr double compute(double price) const noexcept { return policy_(price); }

private:
    [[no_unique_address]] Policy policy_; // C++20：若 Policy 为无状态空结构体，连 1 字节都不占！
};

constexpr PolicyPricer<VipDiscount> pricer{VipDiscount{0.5}};
static_assert(pricer.compute(80.0) == 40.0);
```

> 技巧：在 C++20 中给成员变量加上 `[[no_unique_address]]` 属性，当传入无状态策略（如 `RegularPricing`）时，`PolicyPricer` 不会因为空成员而额外膨胀体积（等价于现代简化的 EBO 空基类优化）。

> 配套可编译源码：[`design_pattern/strategy/strategy_modern.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/strategy/strategy_modern.cpp) · 相关阅读：[C++17 `std::variant` 详解](https://light-city.github.io/stories_things/zh/modern-cpp/cpp17/std-variant/index.md) · [C++20 `[[no_unique_address]]`](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/no-unique-address/index.md)
