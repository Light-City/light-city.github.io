# Concurrency Programming · Article Index

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-concurrency/) · 2026-10-31

Start with correctness before trying to make concurrent code faster. The articles below move from thread lifetime and synchronization to diagnosis and performance.

## Recommended path

1. Build a working mental model with [multithreading basics](https://light-city.github.io/stories_things/cpp-concurrency/threading-in-cpp/index.md), the [chapter 1–2 code guide](https://light-city.github.io/stories_things/cpp-concurrency/cpp-concurrency-in-action/index.md), and [std::thread versus jthread](https://light-city.github.io/stories_things/cpp-concurrency/std-thread-jthread-guide/index.md).
2. When a program hangs, follow the [deadlock troubleshooting guide](https://light-city.github.io/stories_things/cpp-concurrency/cpp-deadlock-debugging/index.md), then use [GDB](https://light-city.github.io/stories_things/cpp-concurrency/gdb-multi-thread-debug/index.md) or [Helgrind](https://light-city.github.io/stories_things/cpp-concurrency/helgrind-concurrency-check/index.md) to gather evidence.
3. Once the result is correct, investigate [false sharing](https://light-city.github.io/stories_things/cpp-concurrency/false-sharing-cache-line/index.md) before assuming more threads will help.
4. Compare [parallel STL](https://light-city.github.io/stories_things/cpp-concurrency/cpp17-parallel-stl/index.md) and [SIMD vectorization](https://light-city.github.io/stories_things/cpp-concurrency/cpp-simd/index.md) for workloads that can actually benefit from them.

## All concurrency articles

- [C++ Concurrency in Action Reading Guide](https://light-city.github.io/stories_things/cpp-concurrency/cpp-concurrency-in-action/index.md)
- [C++ Deadlock Troubleshooting](https://light-city.github.io/stories_things/cpp-concurrency/cpp-deadlock-debugging/index.md)
- [C++ SIMD Vectorization](https://light-city.github.io/stories_things/cpp-concurrency/cpp-simd/index.md)
- [C++17 Parallel STL](https://light-city.github.io/stories_things/cpp-concurrency/cpp17-parallel-stl/index.md)
- [C++ False Sharing and Cache Lines](https://light-city.github.io/stories_things/cpp-concurrency/false-sharing-cache-line/index.md)
- [GDB Multi-Threaded All-Stop Debugging](https://light-city.github.io/stories_things/cpp-concurrency/gdb-multi-thread-debug/index.md)
- [Helgrind Concurrency Error Detection](https://light-city.github.io/stories_things/cpp-concurrency/helgrind-concurrency-check/index.md)
- [libev Event Loop Internals](https://light-city.github.io/stories_things/cpp-concurrency/libev-event-loop/index.md)
- [C++ std::thread Implementation Internals](https://light-city.github.io/stories_things/cpp-concurrency/std-thread-internals/index.md)
- [C++ std::thread and jthread](https://light-city.github.io/stories_things/cpp-concurrency/std-thread-jthread-guide/index.md)
- [Getting Started with C++ Multithreading](https://light-city.github.io/stories_things/cpp-concurrency/threading-in-cpp/index.md)
