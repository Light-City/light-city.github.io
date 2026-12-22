# Thread-Safe Observer Pattern with `std::weak_ptr`

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/design-patterns/observer-pattern-weak-ptr/) · 2026-12-22

Raw-pointer `std::vector<Observer*>` observers suffer from two classic multithreaded bugs: **Use-After-Free** when an observer dies without unsubscribing, and **re-entrant deadlocks** when a callback calls back into the subject while the subject holds its mutex.

Storing `std::weak_ptr<IEventListener>` and snapshotting live `std::shared_ptr`s before releasing the lock solves both cleanly:

```cpp
class EventBus {
public:
    void subscribe(const std::shared_ptr<IEventListener>& listener) {
        std::lock_guard<std::mutex> lock(mu_);
        listeners_.push_back(listener);
    }

    void publish(const std::string& topic, int value) {
        std::vector<std::shared_ptr<IEventListener>> alive;
        {
            std::lock_guard<std::mutex> lock(mu_);
            for (auto it = listeners_.begin(); it != listeners_.end();) {
                if (auto sp = it->lock()) {
                    alive.push_back(std::move(sp));
                    ++it;
                } else {
                    it = listeners_.erase(it); // Auto-prune expired observer
                }
            }
        } // Release lock BEFORE invoking user callbacks!

        for (const auto& listener : alive) {
            listener->on_event(topic, value);
        }
    }

private:
    std::mutex mu_;
    std::vector<std::weak_ptr<IEventListener>> listeners_;
};
```

- **No dangling UAF**: `it->lock()` atomically promotes live observers (keeping them alive until `on_event` finishes) and prunes expired ones.
- **No deadlocks**: User callbacks run with `mu_` unlocked.

> Verified source: [`design_pattern/observer/observer_weak_ptr.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/observer/observer_weak_ptr.cpp) · Related: [`unique_ptr` vs `shared_ptr` Overhead](https://light-city.github.io/stories_things/cpp-benchmarks/smart-pointer-overhead/index.md)
