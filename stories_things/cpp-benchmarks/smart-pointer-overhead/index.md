# `std::unique_ptr` vs `std::shared_ptr`: Memory & Performance Breakdown

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-benchmarks/smart-pointer-overhead/) · 2026-12-17

Default to **`std::unique_ptr`**, and reach for **`std::shared_ptr`** only when ownership is genuinely shared. Beneath their similar syntax lie dramatically different runtime costs.

---

## 1. Cost Matrix

| Metric | Raw `T*` | `std::unique_ptr<T>` (default deleter) | `std::shared_ptr<T>(new T)` | `std::make_shared<T>()` |
| :--- | :---: | :---: | :---: | :---: |
| **`sizeof(ptr)`** | 8 B | **8 B (zero overhead)** | **16 B** (`T*` + `ctrl*`) | **16 B** |
| **Heap allocations** | 1 | 1 | **2** (object + control block) | **1** (combined block) |
| **Copy cost** | 1 reg copy | Non-copyable (move = 1 reg) | **Atomic `lock xadd`** | **Atomic `lock xadd`** |

---

## 2. The Multithreaded Trap: Atomic Refcount Cache-Line Bouncing

Passing `std::shared_ptr<T>` **by value** on hot multithreaded paths forces atomic increments (`lock xadd`) and decrements on the shared control block's cache line — even when threads only read `*ptr`. Under MESI cache coherence, this triggers severe cross-core cache-line bouncing.

**Rule**: When a function only borrows an object without taking ownership, accept `const T&` (non-null) or `const T*` (nullable) instead of `std::shared_ptr<T>`.

---

## 3. The `std::make_shared` + `std::weak_ptr` Retention Caveat

`std::make_shared<T>()` allocates the control block and `T` in a single memory block. When the last `shared_ptr` dies (`strong_count == 0`), `~T()` runs immediately, **but the backing memory cannot be freed until the last `std::weak_ptr` also dies**. For multi-megabyte buffers observed by long-lived `weak_ptr`s, prefer `std::shared_ptr<BigBuf>(new BigBuf())`.

> Related: [Empty Base Optimization (EBO)](https://light-city.github.io/stories_things/stl-source-analysis/ebo-empty-base-optimization/index.md) · [False Sharing & Cache Lines](https://light-city.github.io/stories_things/cpp-concurrency/false-sharing-cache-line/index.md) · [C++ Benchmarks Hub](https://light-city.github.io/stories_things/cpp-benchmarks/index.md)
