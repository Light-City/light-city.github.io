# 现代 C++ 设计模式实战专题指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/design-patterns/) · 2026-12-22

传统设计模式书籍（GoF）诞生于 C++98 之前，大量依赖裸指针、深层虚继承与手动 `new/delete`。在现代 C++（C++17/20/23）中，借助 `std::unique_ptr`、`std::weak_ptr`、`std::function`、`std::variant` 与编译期模板策略（Policy），我们可以用**更少的代码、零内存泄漏、甚至零虚表开销**落地经典设计模式。

---

## 核心模式导读

| 设计模式 | 传统 C++98 痛点 | 现代 C++ 解决方案 | 配套源码 |
| :--- | :--- | :--- | :--- |
| **[C++ 单例模式详解](https://light-city.github.io/stories_things/zh/design-patterns/singleton-pattern/index.md)** | 双检锁（DCLP）内存乱序 Bug、手动释放泄漏 | C++11 Magic Static 线程安全局部静态变量 + CRTP 复用模板 | [`design_pattern/singleton`](https://github.com/Light-City/CPlusPlusThings/tree/master/design_pattern/singleton) |
| **[C++ 自注册工厂模式](https://light-city.github.io/stories_things/zh/design-patterns/factory-registry-pattern/index.md)** | 巨型 `switch-case` 每加一个子类就要改核心工厂文件 | `unordered_map<string, Creator>` + 静态注册器解耦插件扩展 | [`factory_registry.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/factory_registry/factory_registry.cpp) |
| **[C++ `weak_ptr` 线程安全观察者模式](https://light-city.github.io/stories_things/zh/design-patterns/observer-pattern-weak-ptr/index.md)** | 观察者销毁忘记反注册导致 Use-After-Free；回调内反注册死锁 | `vector<weak_ptr>` 自动剔除失效节点 + 锁内快照、**锁外回调** | [`observer_weak_ptr.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/observer/observer_weak_ptr.cpp) |
| **[现代 C++ 策略模式三种范式](https://light-city.github.io/stories_things/zh/design-patterns/strategy-pattern-modern-cpp/index.md)** | 为一个简单算法被迫写一堆单方法虚子类与堆分配 | 按场景选型：`std::function` vs `std::variant` 栈值多态 vs 模板 Policy | [`strategy_modern.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/strategy/strategy_modern.cpp) |

> 延伸阅读：[C++ 经典惯用法专栏](https://light-city.github.io/stories_things/zh/cpp-idioms/index.md) · [C++ 多态性能实测：虚函数、CRTP 与 `variant`](https://light-city.github.io/stories_things/zh/cpp-benchmarks/polymorphism-crtp-variant-virtual/index.md)
