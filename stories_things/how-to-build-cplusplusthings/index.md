# Build & Run Guide for `CPlusPlusThings`

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/how-to-build-cplusplusthings/) · 2026-12-17

[`Light-City/CPlusPlusThings`](https://github.com/Light-City/CPlusPlusThings) ships with **250+ compilable C++ targets** (including C++17/20 self-checking examples) continuously verified on GCC and Clang via GitHub Actions.

---

## 1. Clone & Prerequisites

- **Compiler**: GCC 9+, Clang 10+, or MSVC 2019+ (GCC 10+ / Clang 13+ for C++20 targets)
- **Build tool**: CMake 3.16+ (recommended) or Bazel 7+

```bash
git clone https://github.com/Light-City/CPlusPlusThings.git
cd CPlusPlusThings
```

---

## 2. Option 1: CMake + CTest (Recommended)

```bash
cmake -B build -DCMAKE_BUILD_TYPE=Debug -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
cmake --build build -j
ctest --test-dir build --output-on-failure
```

### Enable AddressSanitizer + UBSan

```bash
cmake -B build-asan -DENABLE_ASAN=ON
cmake --build build-asan --target cpp2_0_cpp17__std_variant cpp2_0_cpp20__concepts_and_ranges -j
ctest --test-dir build-asan -R "cpp2_0_cpp" --output-on-failure
```

---

## 3. Option 2: Bazel (Bzlmod)

```bash
bazel run //codingStyleIdioms/3_RAII:RAII
bazel run //cpp2.0/cpp17:std_variant
bazel run //cpp2.0/cpp20:concepts_and_ranges
```

---

## 4. Option 3: Docker or Single-File `g++` / `clang++`

```bash
docker pull xingfranics/cplusplusthings:latest
# Or compile a single file directly:
g++ -std=c++20 -Wall -Wextra cpp2.0/cpp20/bit_cast_and_span.cpp -o bit_cast_and_span && ./bit_cast_and_span
```

> Related: [CMake Essentials](https://light-city.github.io/stories_things/cpp-tools/cmake-essentials/index.md) · [ASan, TSan & UBSan Playbook](https://light-city.github.io/stories_things/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md)
