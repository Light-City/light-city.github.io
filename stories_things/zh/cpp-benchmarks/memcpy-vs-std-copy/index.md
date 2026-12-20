# `memcpy` 与 `std::copy` 深度对比：底层优化、安全性与性能实测

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-benchmarks/memcpy-vs-std-copy/) · 2026-12-17

在 C++ 性能优化中，经常有人纠结：把 `std::copy` 换成 `std::memcpy` 会不会更快？

**直接给结论**：对于**可平凡拷贝（`std::is_trivially_copyable`）且连续存储的指针/迭代器**，在开启 `-O2` / `-O3` 时，主流标准库（GCC libstdc++、Clang libc++、MSVC STL）都会在编译期把 `std::copy` 自动优化为 `__builtin_memmove` / `memcpy` 同级指令，**性能几乎完全一致**；而 `std::copy` 在类型安全与可维护性上完胜 `memcpy`。

---

## 1. 核心维度对比

| 维度 | `std::copy` | `std::memcpy` | `std::memmove` |
| :--- | :--- | :--- | :--- |
| **适用类型** | 任意可拷贝赋值类型（包括 `std::string`、自定义类） | **仅限 `std::is_trivially_copyable`**（否则 UB） | **仅限 `std::is_trivially_copyable`**（否则 UB） |
| **内存重叠** | 仅允许目标起点不在 `[first, last)` 内（否则用 `std::copy_backward`） | **严格禁止重叠**（重叠即 UB） | **允许任意重叠** |
| **迭代器支持** | 任意输入/输出迭代器（`vector`、`list`、`deque`、`span`） | 仅原始连续内存指针 | 仅原始连续内存指针 |
| **空指针 + 长度 0** | `std::copy(p, p, q)` 合法安全 | **`memcpy(nullptr, nullptr, 0)` 在 C/C++ 中是 UB！** | **`memmove(nullptr, nullptr, 0)` 同样是 UB！** |
| **编译器优化** | 对连续平凡类型自动降级为 `memmove`/SIMD | 直接调用内建向量化拷贝 | 直接调用内建向量化拷贝（带方向判断） |

---

## 2. 底层揭秘：`std::copy` 为什么能跑得和 `memcpy` 一样快？

在 GCC `libstdc++` 的 `<bits/stl_algobase.h>` 中，`std::copy` 内部通过类型萃取器（`__is_trivially_copyable` 与连续迭代器判断）进行编译期分派：

```cpp
// libstdc++ 内部简化逻辑示意
template <typename T>
T* __copy_move_a(const T* first, const T* last, T* result) {
    const ptrdiff_t n = last - first;
    if constexpr (std::is_trivially_copy_assignable_v<T>) {
        if (n > 0) {
            __builtin_memmove(result, first, sizeof(T) * n);
        }
        return result + n;
    } else {
        for (; first != last; ++first, ++result) {
            *result = *first;
        }
        return result;
    }
}
```

可以看到：
1. **自动守护空区间**：`if (n > 0)` 避免了 `nullptr` + `0` 长度传入 `memmove` 的 UB。
2. **编译期零开销分派**：一旦 `T` 是 `int`、`double` 或平凡结构体，循环完全消失，直接生成与 `memcpy` 同等的 `rep movsb` / AVX2 / NEON 向量指令。
3. **防止误用非平凡类型**：如果后期有人往结构体里加了一个 `std::string` 成员，`std::copy` 会自动切回逐元素拷贝赋值，而 `memcpy` 会**静默破坏对象内部指针**导致 Double Free 崩溃！

---

## 3. Quick-Bench 实测结果

在 Quick-Bench（Clang / `-O3`）对连续数组进行基准对比：

> 测试链接：[Quick-Bench: `std::copy` vs `memcpy`](https://quick-bench.com/q/QER6YyI5f33kmqNqV7_Zdw8P5AE)

![](https://light-city.github.io/stories_things/assets/images/2024/bench/img/copy_memcpy.png)

可以看到，两者耗时处于**同一误差范围内**。仅在少数编译器无法证明源/目标指针无别名（aliasing）且数据量极小的场景，`memcpy` 的“无重叠假设”可能省去一次极轻量的方向判断分支。

---

## 4. 常见坑点与现代 C++ 替代方案

### 坑 1：对含 `std::string` / `std::vector` / 虚表的类用 `memcpy`

```cpp
struct Record {
    int id;
    std::string name; // 非平凡拷贝！
};
static_assert(!std::is_trivially_copyable_v<Record>);
// std::memcpy(&dst, &src, sizeof(Record)); // 严重 UB：浅拷贝内部指针，析构时 Double Free
```

### 坑 2：用 `memcpy` 做类型双关（Type Punning）

在 C++20 之前，将 `float` 的二进制位安全读取为 `uint32_t` 的标准做法是 `std::memcpy`（不能用 `reinterpret_cast`，那违反严格别名规则 Strict Aliasing）；在 **C++20 及以后**，应优先使用编译期零开销的 `std::bit_cast`：

```cpp
#include <bit>
#include <cstdint>

constexpr uint32_t float_to_bits(float f) noexcept {
    return std::bit_cast<uint32_t>(f); // 编译为单条 movd 指令，且支持 constexpr
}
```

### 坑 3：跨非重叠指针极热点场景需要消除 `memmove` 分支

如果你通过 `perf` 确认确实在极热路径上因 `memmove` 重叠检查损失性能，务必在 `memcpy` 前加上编译期断言与长度检查：

```cpp
template <typename T>
void fast_copy_non_overlapping(const T* __restrict src, T* __restrict dst, std::size_t count) {
    static_assert(std::is_trivially_copyable_v<T>, "T must be trivially copyable");
    if (count > 0) {
        std::memcpy(dst, src, count * sizeof(T));
    }
}
```

---

## 5. 工程选型建议

1. **99% 的业务与库代码默认用 `std::copy`（或 C++20 `std::ranges::copy`）**：既享受到与 `memcpy` 同级的向量化性能，又天然具备类型安全与空指针防护。
2. **反序列化字节流（`std::byte*` / `uint8_t*`）到平凡结构体**：使用 `std::memcpy`（配合 `static_assert(std::is_trivially_copyable_v<T>)`）或 C++20 `std::bit_cast`。
3. **切勿凭直觉手动把 `std::copy` 改成 `memcpy`**：先用 `perf` / Google Benchmark 验证是否真的存在瓶颈。

> 相关阅读：[C++ 性能基准测试专栏](https://light-city.github.io/stories_things/zh/cpp-benchmarks/index.md) · [GCC STL 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/index.md)
