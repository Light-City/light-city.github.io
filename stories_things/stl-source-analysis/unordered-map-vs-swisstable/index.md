# `std::unordered_map` vs SwissTable (`absl::flat_hash_map`) Deep Dive

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/stl-source-analysis/unordered-map-vs-swisstable/) · 2026-12-17

One of the highest-ROI optimizations in modern C++ is replacing `std::unordered_map` on hot paths with a **SwissTable** map (`absl::flat_hash_map`, `folly::F14FastMap`, or `ankerl::unordered_dense`).

Standard library implementers are not unaware of open addressing — **the C++ standard itself locks `std::unordered_map` into node-based separate chaining**.

---

## 1. Architecture Comparison

| Dimension | `std::unordered_map` (libstdc++) | SwissTable (`absl::flat_hash_map`) |
| :--- | :--- | :--- |
| **Collision strategy** | Separate chaining (singly linked heap nodes) | Open addressing with 16-slot SIMD groups |
| **Memory layout** | Bucket array + 1 heap allocation per element | Flat contiguous `ctrl[]` bytes + `slots[]` array |
| **Cache locality** | Poor (pointer chasing across heap nodes) | Excellent (16 control bytes probed in one SIMD register) |
| **Overhead / element** | ~16–24 bytes (`next*`, cached hash, allocator header) | **1 control byte** (up to 87.5% load factor) |
| **Pointer stability** | **Guaranteed** across `rehash` | **Not guaranteed** (elements move on `rehash`) |
| **Lookup speed** | 1x baseline | Typically **2x–4x faster** with 30%–60% less RAM |

---

## 2. Why the C++ Standard Locks `std::unordered_map`

Two C++11 requirements force node-based chaining:
1. **Reference & pointer stability**: References/pointers to existing elements must remain valid after `insert()` triggers a `rehash()`.
2. **Bucket & node-handle API**: Exposing per-bucket iterators and `extract()` node transfers.

As a result, every entry triggers an independent heap allocation, causing pointer chasing and severe cache misses.

---

## 3. How SwissTable Achieves 2x–4x Speedups

1. **1-byte control metadata (`ctrl[]`)**: Bit 7 flags empty (`0x80`), deleted (`0xFE`), or sentinel (`0xFF`); bits 0–6 store a 7-bit hash fingerprint `H2(hash)`.
2. **16-way SIMD probing**: A single SSE2 `_mm_cmpeq_epi8` + `_mm_movemask_epi8` checks **16 slots in parallel** in ~3 CPU cycles. Lookup misses stop immediately upon seeing `kEmpty` without ever touching the `slots[]` payload array.
3. **87.5% max load factor**: Triangular group probing maintains low probe lengths while slashing memory footprint.

---

## 4. When to Use Which

- **Hot-path maps / caches / aggregations**: `absl::flat_hash_map` (or `ankerl::unordered_dense`).
- **Strict pointer stability required**: `absl::node_hash_map` or `std::unordered_map`.
- **Zero external dependencies**: `std::unordered_map` with upfront `reserve(n)`.

> Related: [GCC STL `hashtable` Internals](https://light-city.github.io/stories_things/stl-source-analysis/hashtable/index.md) · [`std::unordered_map` Internals](https://light-city.github.io/stories_things/stl-source-analysis/unordered_map/index.md) · [C++ Benchmarks Hub](https://light-city.github.io/stories_things/cpp-benchmarks/index.md)
