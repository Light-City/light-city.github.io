# C++ Memory Safety & Debugging Hub

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-memory-debug/) · 2026-12-17

A practical toolkit for catching out-of-bounds access, use-after-free, data races, undefined behavior, and heap growth before production.

| Tool | Detects | Typical Overhead | Best Used |
| :--- | :--- | :---: | :--- |
| **ASan (`-fsanitize=address`)** | Heap/stack/global OOB, UAF, double-free, leaks | ~2x | Daily dev & CI |
| **UBSan (`-fsanitize=undefined`)** | Signed overflow, null deref, misalignment, bad shifts | ~1.2x | Paired with ASan |
| **TSan (`-fsanitize=thread`)** | Multithreaded data races & lock-order inversions | ~5–15x | Concurrency test suites |
| **Valgrind Massif** | Heap peak & allocation-site growth over time | ~20x | Memory bloat profiling |

## Guides
- [AddressSanitizer (ASan) in Action](https://light-city.github.io/stories_things/cpp-memory-debug/address-sanitizer-asan/index.md)
- [ASan, TSan & UBSan Production Playbook with CMake](https://light-city.github.io/stories_things/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md)
- [C++ Memory Leak Detection Guide](https://light-city.github.io/stories_things/cpp-memory-debug/cpp-memory-leak-detection/index.md)
- [Heap Profiling with Valgrind Massif](https://light-city.github.io/stories_things/cpp-memory-debug/valgrind-massif-memory/index.md)
