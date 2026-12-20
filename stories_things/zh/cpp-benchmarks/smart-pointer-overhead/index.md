# `std::unique_ptr` vs `std::shared_ptr` 性能与内存开销深度剖析

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-benchmarks/smart-pointer-overhead/) · 2026-12-17

C++ 核心准则（C++ Core Guidelines）有一条铁律：**默认使用 `std::unique_ptr`，只有在确实存在共享所有权时才使用 `std::shared_ptr`**。两者在表面上都是智能指针，但在**对象体积、堆分配次数、多线程缓存一致性开销**上差异巨大。

---

## 1. 一张表看清底层开销

| 维度 | 裸指针 `T*` | `std::unique_ptr<T>` (默认删除器) | `std::shared_ptr<T>` (`new T`) | `std::make_shared<T>()` |
| :--- | :---: | :---: | :---: | :---: |
| **`sizeof` 指针本身** | 8 字节 | **8 字节（零额外开销）** | **16 字节**（对象指针 + 控制块指针） | **16 字节** |
| **堆分配次数** | 1 次 | 1 次 | **2 次**（对象 + 控制块分离） | **1 次**（对象与控制块合并） |
| **拷贝开销** | 寄存器拷贝 | 不可拷贝（移动即 1 条指令） | **原子递增 `lock xadd`** | **原子递增 `lock xadd`** |
| **析构开销** | 无 | 直接 `delete`（可完全内联） | **原子递减 + 虚函数调用释放控制块** | **原子递减 + 虚函数释放** |
| **异常安全** | 需手动保证 | 强异常安全 | `f(shared_ptr(new T), g())` 在 C++17 前可能泄漏 | **天然强异常安全** |

---

## 2. 内存布局对比

### `std::unique_ptr<T>`：真正的零开销抽象

借助空基类优化（EBO / `[[no_unique_address]]`），使用默认 `std::default_delete<T>` 的 `std::unique_ptr<T>` 在内存布局和生成汇编上**与裸指针几乎完全一致**：

```text
unique_ptr<T> (8 bytes) ──▶ [ T 对象 ]
```

### `std::shared_ptr<T>`：双指针 + 控制块（Control Block）

`std::shared_ptr<T>` 内部保存两个指针（共 16 字节）：一个指向实际对象 `T*`，另一个指向堆上的**控制块**（通常 24–32 字节，含虚表指针、强引用计数 `use_count`、弱引用计数 `weak_count`、自定义删除器与分配器）：

```text
方式 A：std::shared_ptr<T>(new T()) —— 两次独立堆分配
shared_ptr (16B): [ ptr_ ] ──▶ [ T 对象 ]
                  [ ctrl_] ──▶ [ vptr | atomic strong_cnt | atomic weak_cnt ]

方式 B：std::make_shared<T>() —— 一次合并堆分配（缓存局部性更好）
shared_ptr (16B): [ ptr_ ] ──┐
                  [ ctrl_] ──┴▶ [ vptr | atomic strong_cnt | atomic weak_cnt | T 对象 ]
```

---

## 3. 多线程热路径的隐形杀手：原子引用计数缓存行乒乓

为什么在多线程代码中**按值传递 `std::shared_ptr<T>`** 会导致性能断崖式下跌？

1. 每次按值拷贝 `shared_ptr`，CPU 都必须对控制块里的 `strong_cnt` 执行原子加一（x86 上为 `lock xadd`）；离开作用域时再执行原子减一。
2. 即使两个线程只是**只读访问**同一个 `T` 对象，只要它们频繁按值拷贝/销毁指向该对象的 `shared_ptr`，就会不断修改控制块所在的同一条 **64 字节 CPU 缓存行**，触发 MESI 缓存一致性协议下的跨核失效（**Cache Line Bouncing**），多核扩展性甚至会变成负增长！

### 正确写法：只借用不转移所有权时，传 `const T&` 或 `T*`

```cpp
// 差：每次调用触发一次原子 ++ 和一次原子 --
void process_bad(std::shared_ptr<const Config> cfg) {
    use(*cfg);
}

// 好：零原子操作，且不绑定调用方的内存管理方式（unique_ptr / 栈对象都能传！）
void process_good(const Config& cfg) {
    use(cfg);
}

// 如果确实需要检查是否持有 shared_ptr 但不增减计数，传 const std::shared_ptr<T>&
void inspect(const std::shared_ptr<const Config>& cfg) {
    if (cfg) use(*cfg);
}
```

---

## 4. `std::make_shared` 的唯一经典陷阱：配合 `std::weak_ptr` 延迟释放大内存

`std::make_shared<BigObject>()` 把**控制块和 `BigObject` 放在了同一块连续堆内存中**。这意味着：
- 当最后一个 `shared_ptr` 析构（`strong_cnt == 0`）时，`BigObject::~BigObject()` 会立刻执行（对象被析构）；
- **但如果此时仍有存活的 `std::weak_ptr`（`weak_cnt > 0`）**，控制块不能被 `free`，导致**整块包含 `BigObject` 原始内存的堆块也无法归还给分配器**，直到最后一个 `weak_ptr` 销毁！

**工程结论**：
- 普通中小对象：无脑首选 `std::make_shared<T>()`（少一次堆分配、缓存友好）。
- **超大对象（例如几十 MB 的缓冲区）且会被长生命周期 `std::weak_ptr` 观察**：改用 `std::shared_ptr<BigBuffer>(new BigBuffer())`，让对象内存与控制块分离，强引用归零时大内存立刻释放。

---

## 5. 现代 C++ 智能指针选型速查

1. **独占所有权**：无条件用 `std::make_unique<T>()`。
2. **仅借用对象（不涉及所有权）**：传 `T&` / `const T&`（非空）或裸指针 `T*`（可空），**不要把 `unique_ptr` / `shared_ptr` 当作普通函数形参到处传**。
3. **跨线程/图结构共享所有权**：用 `std::make_shared<T>()`；遇到循环引用时用 `std::weak_ptr` 打破；对超大对象 + 长期 `weak_ptr` 场景改用 `shared_ptr(new T)`。
4. **注意 `unique_ptr` 自定义删除器体积**：无状态仿函数结构体（`struct Deleter { void operator()(FILE* f); };`）受益于 EBO 仍占 8 字节；而传入函数指针 `void(*)(FILE*)` 会让 `sizeof(unique_ptr)` 膨胀到 **16 字节**。

> 延伸阅读：[STL 中的 EBO 空基类优化](https://light-city.github.io/stories_things/zh/stl-source-analysis/ebo-empty-base-optimization/index.md) · [伪共享与缓存行对齐](https://light-city.github.io/stories_things/zh/cpp-concurrency/false-sharing-cache-line/index.md) · [C++ 性能测评专栏](https://light-city.github.io/stories_things/zh/cpp-benchmarks/index.md)
