# `std::unordered_map` vs SwissTable（`absl::flat_hash_map`）深度剖析

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/stl-source-analysis/unordered-map-vs-swisstable/) · 2026-12-17

在现代 C++ 性能调优中，一个广为人知的结论是：**`std::unordered_map` 往往慢得惊人**。在 Google、Meta、ClickHouse、DuckDB 等高性能系统中，热路径哈希表几乎全部替换为基于 **SwissTable** 设计的 `absl::flat_hash_map`、`folly::F14FastMap` 或 `ankerl::unordered_dense`。

为什么标准库团队不直接把 `std::unordered_map` 改成开放寻址？不是他们不想，而是 **C++ 标准规范本身锁死了它的底层数据结构**。

---

## 1. 一张表看懂核心差异

| 维度 | `std::unordered_map` (libstdc++) | SwissTable (`absl::flat_hash_map`) |
| :--- | :--- | :--- |
| **冲突解决策略** | 链地址法（Separate Chaining，单链表节点） | 开放寻址（Open Addressing，二次探测组） |
| **内存布局** | 桶数组 + 每个元素一次独立 `new` 堆节点 | **连续扁平数组**：控制字节数组 + 槽位数组 |
| **缓存局部性** | 极差（每次查找至少 2 次随机指针跳转，频繁 L1/L3 Cache Miss） | 极佳（控制字节 16 字节一组，一次加载进 SIMD 寄存器） |
| **内存开销 / 元素** | 额外 16–24 字节（`next` 指针 + 缓存 hash + `malloc` 元数据） | **仅 1 字节控制字节** + 槽位本身（负载因子可达 87.5%） |
| **引用/指针稳定性** | **标准强制保证**：`rehash` 后元素地址与引用绝不失效 | **不保证**：`rehash` 会移动元素，旧指针/引用失效 |
| **典型查找速度** | 基准 1x | 通常 **2x–4x 更快**（内存占用减少 30%–60%） |

---

## 2. `std::unordered_map` 为什么被标准“锁死”？

C++11 标准对 `std::unordered_map` 提出了两项刚性约束：
1. **指针与引用稳定性（Pointer/Reference Stability）**：插入元素触发 `rehash` 时，迭代器可以失效，但指向已有元素的**指针和引用绝对不能失效**；
2. **桶接口（Bucket Interface）**：必须暴露 `begin(size_type n)`、`bucket_size(n)`、`extract(key)`（C++17 节点句柄无拷贝迁移）。

这两条约束几乎迫使所有标准库实现（GCC `libstdc++`、Clang `libc++`、MSVC STL）采用**基于独立堆节点的链地址法**：

```text
buckets[] (连续指针数组)
  [0] ──▶ Node{ next*, hash, pair<K,V> } ──▶ Node{ next*, hash, pair<K,V> }
  [1] ──▶ nullptr
  [2] ──▶ Node{ next*, hash, pair<K,V> }
```

**由此产生的 4 大性能杀手**：
- **高频 `malloc/free`**：每插入一个键值对就触发一次堆分配；
- **指针追逐（Pointer Chasing）**：CPU 硬件预取器无法预测链表下一个节点地址，每次查找极易触发长达 ~100ns 的内存延迟；
- **严重内存碎片与膨胀**：存一个 `<int, int>`（仅 8 字节有效数据），在 64 位系统上连同节点头和 `malloc` 对齐开销可能吃掉 **40–48 字节**！
- **低效取模**：GCC 早期实现使用质数桶数组，每次定位需做除法取模（比 2 的幂位掩码慢一个量级）。

---

## 3. SwissTable（`absl::flat_hash_map`）的三大核心黑科技

Google 在 CppCon 2017 公布的 SwissTable 算法，把开放寻址与现代 CPU 的 SIMD 指令完美结合：

### 3.1 元数据与数据分离（1 字节 Control Byte）

SwissTable 维护两块连续内存：
- **`ctrl[]` 控制字节数组**：每个槽位仅占 **1 字节**；
- **`slots[]` 槽位数组**：紧挨着存放真实的 `std::pair<const K, V>`。

这 1 个控制字节的 8 个 bit 被精妙拆分：
- **最高位（bit 7）为 `1`**：表示特殊状态——`0x80`（`kEmpty` 空槽）、`0xFE`（`kDeleted` 墓碑）、`0xFF`（`kSentinel` 哨兵）；
- **最高位（bit 7）为 `0`**：表示槽位**已占用**，低 7 位存放该 Key 哈希值的低 7 位指纹 **`H2(hash)`**！

```text
64-bit Hash(key):
  [ 高 57 位: H1(hash) -> 决定起始探测组 ] [ 低 7 位: H2(hash) -> 存入 ctrl[i] ]
```

### 3.2 SIMD 一次并发比对 16 个槽位

查找 `key` 时，SwissTable 不会逐个去读体积庞大的 `slots[i]`，而是直接把 `ctrl[group .. group+15]` 连续 **16 个控制字节**一次加载进一个 128 位 **SSE2**（x86）或 **NEON**（ARM）寄存器：

```cpp
// x86 SSE2 伪代码：3 条指令同时对比 16 个槽位的 H2 指纹！
__m128i ctrl_group = _mm_loadu_si128(reinterpret_cast<const __m128i*>(ctrl + pos));
__m128i match_vec  = _mm_set1_epi8(h2);
uint16_t bitmask   = _mm_movemask_epi8(_mm_cmpeq_epi8(ctrl_group, match_vec));

// 只有 7 位指纹命中的槽位（误报率仅 1/128）才需要真正去比对 key == slots[i].key
while (bitmask) {
    int idx = __builtin_ctz(bitmask);
    if (slots[pos + idx].first == key) return &slots[pos + idx];
    bitmask &= (bitmask - 1);
}
// 如果本组存在 kEmpty (0x80)，说明 key 绝不可能在后续探测组中，立刻结束查找！
```

**为什么这么快？**
- 16 个控制字节总共只有 **16 字节**，连 1/4 条 CPU 缓存行（64 字节）都不到；
- 绝大多数“查不到（Lookup Miss）”请求，**根本不需要触碰 `slots[]` 数组里的任何元素**，仅凭 1 次 SIMD 比较看到 `kEmpty` 就直接返回 `end()`！
- 即便命中，99.2% 的概率只需要做 **1 次** 真正的 `key` 相等比较。

### 3.3 87.5% 高负载因子与墓碑清理

传统线性探测在负载因子超过 50%–60% 后就会因聚集效应（clustering）性能雪崩；而 SwissTable 凭借 16 槽位 SIMD 组查找 + 三角数探测步长（`+16, +32, +48...`），在 **87.5%（7/8）负载因子**下依然保持极低的平均探测次数，大幅节省内存。

---

## 4. 工程选型建议：什么时候该换，什么时候保留？

| 业务场景 | 推荐容器 | 原因 |
| :--- | :--- | :--- |
| **绝大多数高性能业务（缓存、索引、去重、聚合）** | `absl::flat_hash_map` / `ankerl::unordered_dense` | 速度快 2–4 倍，内存省一半，现代 C++ 首选 |
| **需要严格指针/引用稳定性（如缓存外部裸指针指向 Value）** | `absl::node_hash_map` 或 `std::unordered_map` | `flat_hash_map` 在 `rehash` 时会移动元素使引用失效 |
| **无第三方依赖限制、小型工具或教学项目** | `std::unordered_map`（配合 `reserve()`） | 务必提前 `reserve(n)` 减少 `rehash`，并给自定义 Key 提供高质量哈希（避免 `std::hash` 退化） |
| **Key 为极小范围整数（如 `0..10000`）** | `std::vector` 直接下标索引 | $O(1)$ 无哈希计算开销，最快 |

> 延伸阅读：[GCC STL `hashtable` 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/hashtable/index.md) · [`std::unordered_map` 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/unordered_map/index.md) · [C++ 性能测评专栏](https://light-city.github.io/stories_things/zh/cpp-benchmarks/index.md)
