# C++ 线程安全观察者模式：用 `std::weak_ptr` 根治悬空回调与死锁

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/design-patterns/observer-pattern-weak-ptr/) · 2026-12-23

教科书上用 `std::vector<Observer*>` 裸指针实现的观察者模式，一旦放进真实多线程 C++ 服务里立刻会撞上**两大致命崩溃**：

1. **悬空指针（Use-After-Free）**：某个观察者已经析构（或正在另一个线程析构），但忘了调用 `unsubscribe()`，被观察者遍历列表一调虚函数直接段错误！
2. **回调重入死锁（Re-entrant Deadlock）**：如果在持有 `std::mutex` 期间直接调用 `observer->on_event()`，而观察者在回调函数里又调了 `bus.subscribe()` / `unsubscribe()` 或试图获取另一把锁（锁顺序反转 AB-BA），当场死锁！

陈硕在《Linux 多线程服务端编程》中总结的经典现代解法，只需 **`std::weak_ptr` + 锁外回调快照** 即可优雅根治这两大顽疾。

---

## 1. 生产级线程安全 `EventBus` 实现

```cpp
#include <iostream>
#include <memory>
#include <mutex>
#include <string>
#include <vector>

struct IEventListener {
    virtual ~IEventListener() = default;
    virtual void on_event(const std::string& topic, int value) = 0;
};

class EventBus {
public:
    void subscribe(const std::shared_ptr<IEventListener>& listener) {
        std::lock_guard<std::mutex> lock(mu_);
        listeners_.push_back(listener); // 隐式转换为 std::weak_ptr，不延长观察者寿命！
    }

    void publish(const std::string& topic, int value) {
        std::vector<std::shared_ptr<IEventListener>> alive_snapshot;
        {
            std::lock_guard<std::mutex> lock(mu_);
            auto it = listeners_.begin();
            while (it != listeners_.end()) {
                // weak_ptr::lock() 是原子线程安全的：
                // - 若观察者已销毁，返回空 shared_ptr，顺手从列表惰性清理！
                // - 若观察者存活，引用计数 +1，保证在本次回调执行期间绝不会中途析构！
                if (auto sp = it->lock()) {
                    alive_snapshot.push_back(std::move(sp));
                    ++it;
                } else {
                    it = listeners_.erase(it);
                }
            }
        } // <-- 关键：在这里立刻释放互斥锁 mu_！

        // 在锁外安全触发所有回调：即便回调内部再次调用 bus.subscribe() 也绝不会死锁
        for (const auto& listener : alive_snapshot) {
            listener->on_event(topic, value);
        }
    }

private:
    std::mutex mu_;
    std::vector<std::weak_ptr<IEventListener>> listeners_;
};
```

---

## 2. 为什么这套设计能同时解决三大并发难题？

| 并发难题 | 解决机制 |
| :--- | :--- |
| **观察者忘记反注册就析构** | `EventBus` 只存 `std::weak_ptr`（非拥有弱引用），不会阻止观察者正常析构；下次 `publish` 时 `it->lock()` 返回 `nullptr` 并自动清理。 |
| **线程 A 正在执行回调，线程 B 恰好销毁观察者** | `it->lock()` 成功后，`alive_snapshot` 持有一份临时的 `std::shared_ptr`，保证观察者对象的析构至少推迟到本次 `on_event()` 返回之后！ |
| **回调函数里反过来调用 `subscribe` 或加外部锁** | 互斥锁 `mu_` 仅保护极短的指针快照拷贝过程；执行用户回调时**完全不持有 `mu_`**，彻底杜绝重入死锁与锁顺序反转。 |

---

## 3. 使用注意事项

1. **不要在观察者自己的构造函数里调 `shared_from_this()` 注册自己**：构造函数执行期间，外部的 `std::shared_ptr` 控制块尚未初始化完毕，此时调用 `shared_from_this()` 会直接抛出 `std::bad_weak_ptr`！应拆分为工厂函数 `create()` 或构造后单独调用 `init_and_subscribe()`。
2. **明确观察者生命周期归属**：`EventBus` 使用 `weak_ptr` 意味着**订阅者调用方必须持有至少一份 `std::shared_ptr`**；如果写 `bus.subscribe(std::make_shared<MyListener>())` 而不保存返回值，临时 `shared_ptr` 在分号处立即销毁，订阅会当场失效。

> 配套可编译源码：[`design_pattern/observer/observer_weak_ptr.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/observer/observer_weak_ptr.cpp) · 相关阅读：[智能指针开销剖析：`unique_ptr` vs `shared_ptr`](https://light-city.github.io/stories_things/zh/cpp-benchmarks/smart-pointer-overhead/index.md) · [C++ 死锁排查指南](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-deadlock-debugging/index.md)
