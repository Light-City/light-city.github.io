# C++ Benchmarks & Performance Hub

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-benchmarks/) · 2026-12-17

Measure before optimizing. Every guide in this section pairs real benchmark measurements with memory layout and compiler codegen analysis.

| Benchmark Guide | Focus | Key Takeaway |
| :--- | :--- | :--- |
| [`memcpy` vs `std::copy`](https://light-city.github.io/stories_things/cpp-benchmarks/memcpy-vs-std-copy/index.md) | Trivial contiguous copy throughput & safety | `std::copy` lowers to `memmove`/SIMD under `-O2` with full type safety |
| [`std::string` SSO Benchmark](https://light-city.github.io/stories_things/cpp-benchmarks/cpp-sso-benchmark/index.md) | Inline stack buffer vs heap allocation thresholds | Staying within SSO (15/22 bytes) avoids heap allocations entirely |
| [`unique_ptr` vs `shared_ptr` Overhead](https://light-city.github.io/stories_things/cpp-benchmarks/smart-pointer-overhead/index.md) | Control blocks, atomic refcounts & `make_shared` | Default to `unique_ptr`; atomic refcount contention hurts hot multithreaded paths |
| [Virtual vs CRTP vs `std::variant`](https://light-city.github.io/stories_things/cpp-benchmarks/polymorphism-crtp-variant-virtual/index.md) | Dispatch cost, inlining & code size | Prefer CRTP/`variant` for closed hot sets; virtual dispatch for open extensibility |
