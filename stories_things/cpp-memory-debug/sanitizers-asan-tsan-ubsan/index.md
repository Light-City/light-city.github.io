# C++ ASan, TSan & UBSan Production Playbook

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-memory-debug/sanitizers-asan-tsan-ubsan/) · 2026-12-17

Compiler-integrated **Sanitizers** in GCC and Clang are 5–10x faster than Valgrind and catch out-of-bounds bugs, use-after-free, data races, and undefined behavior directly inside local tests and CI.

---

## 1. Capability & Compatibility Matrix

| Sanitizer | Flag | Catches | Overhead | Compatibility |
| :--- | :--- | :--- | :---: | :--- |
| **ASan (+LSan)** | `-fsanitize=address` | Heap/stack/global OOB, UAF, double-free, leaks | ~2x | Pairs with **UBSan**; **incompatible with TSan** |
| **UBSan** | `-fsanitize=undefined` | Signed overflow, null deref, misalignment, bad shifts | ~1.2x | Pairs with ASan or TSan |
| **TSan** | `-fsanitize=thread` | Data races, lock-order inversions | ~5–15x | **Run in a separate build** |

---

## 2. Clean CMake Integration

```cmake
option(ENABLE_ASAN "Enable AddressSanitizer + UBSan" OFF)
option(ENABLE_TSAN "Enable ThreadSanitizer" OFF)

if(ENABLE_ASAN AND ENABLE_TSAN)
    message(FATAL_ERROR "ENABLE_ASAN and ENABLE_TSAN cannot be enabled together.")
endif()

function(apply_sanitizers target_name)
    if(ENABLE_ASAN)
        target_compile_options(${target_name} PRIVATE -fsanitize=address,undefined -fno-omit-frame-pointer -g -O1)
        target_link_options(${target_name} PRIVATE -fsanitize=address,undefined)
    elseif(ENABLE_TSAN)
        target_compile_options(${target_name} PRIVATE -fsanitize=thread -fno-omit-frame-pointer -g -O1)
        target_link_options(${target_name} PRIVATE -fsanitize=thread)
    endif()
endfunction()
```

Run in CI with strict fail-fast environment flags:

```bash
ASAN_OPTIONS=detect_leaks=1:halt_on_error=1 \
UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1 \
ctest --test-dir build-asan --output-on-failure
```

---

## 3. How They Work

- **ASan**: Maps every 8 application bytes to 1 byte of **Shadow Memory**, surrounds allocations with poisoned **Redzones**, and holds freed blocks in a **Quarantine** queue to catch use-after-free.
- **TSan**: Instruments memory accesses and synchronization primitives with **Happens-Before vector clocks** to detect unsynchronized concurrent accesses where at least one is a write.

> Related: [AddressSanitizer Deep Dive](https://light-city.github.io/stories_things/cpp-memory-debug/address-sanitizer-asan/index.md) · [Valgrind Massif Heap Profiling](https://light-city.github.io/stories_things/cpp-memory-debug/valgrind-massif-memory/index.md) · [Memory & Debugging Hub](https://light-city.github.io/stories_things/cpp-memory-debug/index.md)
