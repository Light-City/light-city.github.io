# C++ ASan / TSan / UBSan 生产排错与 CMake 集成实战

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-memory-debug/sanitizers-asan-tsan-ubsan/) · 2026-12-17

现代 GCC 与 Clang 内置的 **Sanitizers（编译器插桩检测工具）** 是排查 C++ 内存越界、释放后使用（Use-After-Free）、多线程数据竞争与未定义行为的最高效武器——它们比 Valgrind 快 **5–10 倍**，且能无缝集成进本地调试与 GitHub Actions CI。

---

## 1. 三大 Sanitizer 核心能力与兼容性

| 工具 | 编译标志 | 核心检测范围 | 典型性能开销 | 能否同开 |
| :--- | :--- | :--- | :---: | :--- |
| **ASan (+LSan)** | `-fsanitize=address` | 堆/栈/全局缓冲区越界、Use-After-Free、Use-After-Return、Double-Free、内存泄漏 | ~2x CPU / ~2x RAM | 可与 **UBSan** 同开；**不可与 TSan 同开** |
| **UBSan** | `-fsanitize=undefined` | 有符号整数溢出、空指针解引用、未对齐访存、移位越界、除零、枚举越界 | ~1.2x | 可与 ASan 或 TSan 同开 |
| **TSan** | `-fsanitize=thread` | 多线程数据竞争（Data Race）、锁顺序反转潜在死锁、线程泄漏 | ~5–15x CPU / ~5x RAM | **必须单独开启**（或仅配 UBSan） |

---

## 2. 底层原理速览（面试高频）

- **ASan 如何抓住越界和 UAF？**
  1. **Shadow Memory（影子内存）**：每 8 字节应用内存映射到 1 字节影子内存，标记哪些字节可读/可写/已毒化（poisoned）。
  2. **Redzone（红区）**：在每次 `malloc` 堆块与栈变量前后插入不可访问的毒化红区；越界读写立刻触发硬件/软件检查并打印精确调用栈。
  3. **Quarantine（隔离区）**：`free` 后的内存不会立刻重用，而是先标记为毒化并放进隔离队列，从而捕获 Use-After-Free。
- **TSan 如何抓住数据竞争？**
  - 基于 **Happens-Before 向量时钟（Vector Clock）** 算法：在每次内存读写与锁/原子操作处插桩，记录最近访问该内存地址的线程 ID、读写类型和时钟快照；若两个线程在无同步关系下并发访问同一地址且至少一方为写，立刻报警。

---

## 3. CMake 生产级一键集成方案

在项目根目录 `CMakeLists.txt` 中通过选项优雅接入，避免污染默认 Release 构建：

```cmake
option(ENABLE_ASAN  "Enable AddressSanitizer + UBSan" OFF)
option(ENABLE_TSAN  "Enable ThreadSanitizer" OFF)

if(ENABLE_ASAN AND ENABLE_TSAN)
    message(FATAL_ERROR "ENABLE_ASAN and ENABLE_TSAN cannot be enabled simultaneously.")
endif()

function(apply_sanitizers target_name)
    if(ENABLE_ASAN)
        target_compile_options(${target_name} PRIVATE
            -fsanitize=address,undefined
            -fno-omit-frame-pointer
            -fno-optimize-sibling-calls
            -g -O1)
        target_link_options(${target_name} PRIVATE -fsanitize=address,undefined)
    elseif(ENABLE_TSAN)
        target_compile_options(${target_name} PRIVATE
            -fsanitize=thread
            -fno-omit-frame-pointer
            -g -O1)
        target_link_options(${target_name} PRIVATE -fsanitize=thread)
    endif()
endfunction()
```

### 为什么推荐 `-O1 -g -fno-omit-frame-pointer`？
- **`-g -fno-omit-frame-pointer`**：确保崩溃报告还原出完整的文件名、行号与精确调用栈；
- **`-O1`**：既能让测试跑得足够快，又不会像 `-O3` 那样过度内联把可疑调用栈抹平。

### 命令行一键运行

```bash
# 1. ASan + UBSan 回归测试
cmake -B build-asan -DENABLE_ASAN=ON
cmake --build build-asan -j
ASAN_OPTIONS=detect_leaks=1:halt_on_error=1 \
UBSAN_OPTIONS=print_stacktrace=1:halt_on_error=1 \
ctest --test-dir build-asan --output-on-failure

# 2. TSan 并发回归测试
cmake -B build-tsan -DENABLE_TSAN=ON
cmake --build build-tsan -j
TSAN_OPTIONS=halt_on_error=1:second_deadlock_stack=1 \
ctest --test-dir build-tsan --output-on-failure
```

---

## 4. 典型崩溃案例实战解读

### 案例 1：ASan 捕获 `std::string_view` 悬空视图（`stack-use-after-scope`）

```cpp
std::string_view sv;
{
    std::string tmp = "temporary_buffer_exceeding_sso_limit_12345";
    sv = tmp;
} // tmp 在此处析构并释放堆内存
std::cout << sv << '\n'; // ASan 报错：ERROR: AddressSanitizer: heap-use-after-free
```

ASan 报告会**同时给出三份栈**：
1. 非法读取发生的精确行号（`READ of size ...`）；
2. 该内存是在哪一行被释放的（`freed by thread T0 here:`）；
3. 该内存最初是在哪一行被分配的（`previously allocated by thread T0 here:`）。

### 案例 2：TSan 捕获多线程无锁读写竞争

```cpp
int counter = 0; // 未加锁且非 std::atomic
std::thread t1([&] { for (int i = 0; i < 10000; ++i) ++counter; });
std::thread t2([&] { for (int i = 0; i < 10000; ++i) ++counter; });
t1.join(); t2.join();
```

TSan 会直接标出 `WARNING: ThreadSanitizer: data race`，并同时展示线程 T1 的 `Write of size 4` 与线程 T2 的 `Previous write of size 4` 精确行号。修复方式：改为 `std::atomic<int>` 或加 `std::mutex` 保护。

---

## 5. CI 最佳实践建议

1. **PR 门禁必开 `ASan + UBSan`**：把单元测试在 `ASan + UBSan` 下跑一遍，能消灭 80% 以上的线上段错误（Segfault）与内存泄漏。
2. **并发模块单独加一个 `TSan` Job**：因为 ASan 与 TSan 互斥，CI 矩阵里拆成两个独立 Job 是工业界标准做法。
3. **注意第三方库误报抑制**：遇到无法修改的第三方动态库误报时，使用 `LSAN_OPTIONS=suppressions=lsan.supp` 或 `TSAN_OPTIONS=suppressions=tsan.supp` 精准屏蔽，不要整体关掉 Sanitizer。

> 延伸阅读：[AddressSanitizer 内存检测详解](https://light-city.github.io/stories_things/zh/cpp-memory-debug/address-sanitizer-asan/index.md) · [Valgrind Massif 堆内存分析](https://light-city.github.io/stories_things/zh/cpp-memory-debug/valgrind-massif-memory/index.md) · [C++ 内存与调试专题](https://light-city.github.io/stories_things/zh/cpp-memory-debug/index.md)
