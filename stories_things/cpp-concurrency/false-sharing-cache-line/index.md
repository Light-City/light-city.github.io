# C++ False Sharing & CPU Cache Lines

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-concurrency/false-sharing-cache-line/) · 2026-12-23

When two threads frequently modify **independent variables** that happen to reside on the **same 64-byte CPU cache line**, hardware MESI invalidations bounce that cache line back and forth across cores — making multithreaded code **slower than a single thread**.

---

## 1. Key Mechanics

- **Cache Line**: Minimum unit of cache transfer and coherence (64 bytes on x86-64 and most server ARM64; 128 bytes on parts of Apple Silicon).
- **MESI Protocol**: Modified, Exclusive, Shared, Invalid. Every write by Core 0 invalidates Core 1's copy of the entire 64-byte line.
- **Fix with `alignas(64)`**:
  ```cpp
  struct alignas(64) PaddedCounter {
      std::atomic<std::size_t> value{0};
  };
  static_assert(sizeof(PaddedCounter) == 64);
  ```
  In our 4-thread benchmark, padding each atomic counter to its own cache line cut runtime from **8.81 ms down to 1.16 ms (7.6x faster)**.
- **C++17 `<new>` constants**:
  - `std::hardware_destructive_interference_size`: minimum offset to avoid false sharing.
  - `std::hardware_constructive_interference_size`: maximum size to promote true spatial locality.
- **Linux profiling**: `perf c2c record -- ./app && perf c2c report` pinpoints exact struct offsets suffering remote `HITM` (Hit-in-Modified) contention.

> Verified source: [`concurrency/memory_order/memory_order_acquire_release.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/concurrency/memory_order/memory_order_acquire_release.cpp) · Related: [C++ `std::memory_order` Guide](https://light-city.github.io/stories_things/cpp-concurrency/cpp-memory-order-guide/index.md)
