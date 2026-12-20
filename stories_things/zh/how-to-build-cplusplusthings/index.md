# 编译与运行 `CPlusPlusThings` 指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/how-to-build-cplusplusthings/) · 2026-12-17

[`Light-City/CPlusPlusThings`](https://github.com/Light-City/CPlusPlusThings) 内置 **250+ 可独立编译的 C++ 示例目标**（覆盖基础语法、C++11/17/20、STL 源码、并发、惯用法与实战练习），并已在 GitHub Actions 的 Ubuntu GCC / Clang 矩阵下持续验证。

---

## 1. 环境要求与克隆仓库

- **编译器**：GCC 9+ / Clang 10+ / MSVC 2019+（支持 C++17；C++20 示例需 GCC 10+ / Clang 13+）
- **构建工具**：CMake 3.16+（推荐）或 Bazel 7+，也可直接用 `g++` / `clang++` 编译单文件

```bash
git clone https://github.com/Light-City/CPlusPlusThings.git
cd CPlusPlusThings
```

---

## 2. 方式一：CMake + CTest 一键构建（推荐）

支持 CLion、VS Code（CMake Tools）与 Visual Studio 开箱即用，自动生成 `compile_commands.json` 供 `clangd` 跳转：

```bash
# 配置并编译全部目标
cmake -B build -DCMAKE_BUILD_TYPE=Debug -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
cmake --build build -j

# 运行内置 CTest 冒烟测试（含 C++17/20 示例自检）
ctest --test-dir build --output-on-failure
```

### 开启 AddressSanitizer / ThreadSanitizer 检测

仓库顶层 `CMakeLists.txt` 已内置 `-DENABLE_ASAN=ON`（ASan + UBSan）与 `-DENABLE_TSAN=ON` 开关，可按需编译并检测单个模块：

```bash
# 以 ASan + UBSan 编译并运行 C++17 / C++20 示例
cmake -B build-asan -DENABLE_ASAN=ON
cmake --build build-asan --target \
  cpp2_0_cpp17__std_variant \
  cpp2_0_cpp17__string_view_safety \
  cpp2_0_cpp17__structured_bindings \
  cpp2_0_cpp20__concepts_and_ranges \
  cpp2_0_cpp20__bit_cast_and_span -j
ctest --test-dir build-asan -R "cpp2_0_cpp" --output-on-failure
```

---

## 3. 方式二：Bazel (Bzlmod)

根目录已配置 `MODULE.bazel` 与 `WORKSPACE`，适合习惯按单一目标运行学习的同学：

```bash
bazel run //codingStyleIdioms/3_RAII:RAII
bazel run //cpp2.0/cpp17:std_variant
bazel run //cpp2.0/cpp20:concepts_and_ranges
bazel run //concurrency/Threading_In_CPlusPlus/1.thread:intro
```

> 配套视频：[第 1 期：Step by Step 上手编译本项目](https://www.bilibili.com/video/BV1Rv4y1H7LB/)

---

## 4. 方式三：Docker 免配置开发环境

不想在宿主机折腾工具链，可直接拉取预置镜像：

```bash
docker pull xingfranics/cplusplusthings:latest
docker run -it --rm xingfranics/cplusplusthings:latest bash
```

> 配套视频：[第 2 期：免开发环境 Docker 上手](https://www.bilibili.com/video/BV1oz4y1a7Pu/)

---

## 5. 方式四：单文件快速编译（`g++` / `clang++`）

```bash
# 编译 C++17 示例
g++ -std=c++17 -Wall -Wextra -pthread cpp2.0/cpp17/std_variant.cpp -o std_variant && ./std_variant

# 编译 C++20 示例
g++ -std=c++20 -Wall -Wextra cpp2.0/cpp20/concepts_and_ranges.cpp -o concepts_and_ranges && ./concepts_and_ranges
```

> 相关阅读：[CMake 入门与实战](https://light-city.github.io/stories_things/zh/cpp-tools/cmake-essentials/index.md) · [ASan / TSan / UBSan 生产排错指南](https://light-city.github.io/stories_things/zh/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md)
