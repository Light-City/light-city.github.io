# C++ `std::memory_order` Deep Dive

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-concurrency/cpp-memory-order-guide/) · 2026-12-23

`std::memory_order` controls not the atomicity of the atomic variable itself (which is always atomic), but **how surrounding non-atomic reads and writes may be reordered by the compiler and CPU hardware**.

---

## 1. The Six Memory Orders at a Glance

| Order | Operations | Semantics | x86-64 Cost | ARM64 Cost |
| :--- | :--- | :--- | :--- | :--- |
| **`relaxed`** | Load / Store / RMW | Atomicity only; zero ordering guarantees on other memory | Plain `mov` / `lock xadd` | Plain `ldr` / `str` |
| **`acquire`** | Load | Prevents subsequent reads/writes from hoisting above this load | Plain `mov` (free on x86 TSO) | `ldar` |
| **`release`** | Store | Prevents preceding reads/writes from sinking below this store | Plain `mov` (free on x86 TSO) | `stlr` |
| **`acq_rel`** | RMW (`fetch_sub`, CAS) | Both `acquire` and `release` barriers on read-modify-write | `lock xadd` / `lock cmpxchg` | `ldaxr` + `stlxr` |
| **`seq_cst`** | Default on all ops | `acq_rel` + single total global order observed by all threads | Load = `mov`, **Store = `xchg`/`mfence`** | `ldar` + `stlr` |
| **`consume`** | Discouraged since C++17 | Data-dependency ordering (compilers promote to `acquire`) | Same as `acquire` | Same as `acquire` |

---

## 2. Three Idiomatic Patterns

1. **`memory_order_relaxed` for standalone metrics counters**: `requests.fetch_add(1, std::memory_order_relaxed);`
2. **`release` + `acquire` pair for lock-free payload publication**:
   ```cpp
   // Producer
   slot.payload = "columnar-batch-42";
   slot.ready.store(true, std::memory_order_release);

   // Consumer
   while (!slot.ready.load(std::memory_order_acquire)) {}
   assert(slot.payload == "columnar-batch-42"); // Guaranteed visible!
   ```
   *(Real-world note: `std::shared_ptr` increments its refcount with `relaxed`, but decrements with `acq_rel` so prior mutations happen-before the final destructor run!)*
3. **`memory_order_seq_cst` when coordinating multiple independent atomics** (e.g., work-stealing deque `top`/`bottom` indices) or whenever correctness hasn't been profiled as a bottleneck.

> Verified source: [`concurrency/memory_order/memory_order_acquire_release.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/concurrency/memory_order/memory_order_acquire_release.cpp) · Related: [False Sharing & Cache Lines](https://light-city.github.io/stories_things/cpp-concurrency/false-sharing-cache-line/index.md) · [ASan, TSan & UBSan Playbook](https://light-city.github.io/stories_things/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md)
