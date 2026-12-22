# C++ `std::memory_order` 六种内存序深度详解

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-memory-order-guide/) · 2026-12-23

很多 C++ 工程师一写 `std::atomic` 就只能靠默认的 `memory_order_seq_cst`（顺序一致），一旦在开源库（如 Abseil、Folly、LevelDB、RocksDB）里看到满屏的 `memory_order_acquire`、`memory_order_release` 和 `memory_order_relaxed` 就心里发虚。其实只要抓住 **“CPU 为什么会乱序”** 和 **“Acquire-Release 配对路障”** 这两个核心模型，内存序就会变得非常清晰。

---

## 1. 为什么单靠“原子性”还不够？

假设线程 1 准备数据并置标志位，线程 2 等待标志位后读取数据：

```cpp
std::string payload;
std::atomic<bool> ready{false};

// Thread 1 (Producer)
payload = "hello";
ready.store(true, std::memory_order_relaxed); // 危险！！

// Thread 2 (Consumer)
while (!ready.load(std::memory_order_relaxed)) {}
assert(payload == "hello"); // 在 ARM / PowerPC 或编译器重排下可能直接崩溃！！
```

为什么 `ready` 明明是 `std::atomic`，断言还会失败？
1. **编译器指令重排**：编译器分析单线程数据依赖时发现 `payload` 与 `ready` 是两个毫无关联的变量，完全合法地把 `ready = true` 提前到 `payload = "hello"` 之前执行！
2. **CPU 硬件 Store Buffer 与乱序执行**：尤其在弱内存模型架构（**ARM64** / Apple Silicon / RISC-V）上，核心 1 对 `ready` 的写入可能比 `payload` 的多个字节更早对核心 2 可见。

**结论**：`memory_order` 管的不只是当前这个原子变量自己，而是**“围绕这个原子操作前后的所有普通非原子内存读写，能不能越过它重排”**！

---

## 2. 六种内存序全景速查表

| 内存序 | 允许的操作 | 核心语义与重排屏障 | x86-64 机器指令代价 | ARM64 v8 机器指令代价 |
| :--- | :--- | :--- | :--- | :--- |
| **`relaxed`** | 读 / 写 / RMW | **只保证该原子变量自身的原子性**，对周围其他变量零顺序约束 | 普通 `mov` / `lock xadd` | 普通 `ldr` / `str` |
| **`acquire`** | 读 (`load`) | **获取屏障**：本线程中排在它**后面**的所有读写，绝不允许上移到它前面 | 普通 `mov`（x86 TSO 天然保证） | `ldar`（硬件加载获取） |
| **`release`** | 写 (`store`) | **释放屏障**：本线程中排在它**前面**的所有读写，绝不允许下移到它后面 | 普通 `mov`（x86 TSO 天然保证） | `stlr`（硬件存储释放） |
| **`acq_rel`** | 读改写 (`fetch_add`/`CAS`) | 同时具备 `acquire`（读阶段）与 `release`（写阶段）屏障 | `lock xadd` / `lock cmpxchg` | `ldaxr` + `stlxr` / LSE |
| **`seq_cst`** | 读 / 写 / RMW（**默认**） | 在 `acq_rel` 基础上，额外强制**所有线程看到完全一致的全局单一修改总顺序** | 读为 `mov`，**写为 `xchg`/`mov+mfence`（贵！）** | `ldar` + `stlr` |
| **`consume`** | 读（**不建议使用**） | 仅对有数据依赖的后续表达式保序；C++17 起标准委员会明确不建议使用（编译器直接退化为 `acquire`） | 等同 `acquire` | 等同 `acquire` |

> **关键硬件洞察**：在 x86-64（强内存模型 TSO）上，`load(acquire)` 和 `store(release)` 生成的汇编与普通内存读写完全一样（**零硬件栅栏指令开销**，仅限制编译器不乱重排），而默认的 `store(seq_cst)` 却必须生成昂贵的带 `LOCK` 前缀 `xchg` 或 `mfence` 指令清空 Store Buffer！在 ARM64 上差距则更加显著。

---

## 3. 三种实战黄金模型

### 模型一：`memory_order_relaxed` —— 纯统计计数器
当只需要原子递增一个指标（如 QPS 计数、Prometheus Counter），**不拿这个计数器的值去同步任何其他业务内存**时，放心用 `relaxed`：

```cpp
metrics_requests.fetch_add(1, std::memory_order_relaxed);
```

### 模型二：`release` + `acquire` 配对 —— 无锁数据发布 / 自旋锁 / 引用计数
当线程 A 写完业务数据后执行 **`x.store(val, memory_order_release)`**，线程 B 执行 **`x.load(memory_order_acquire)`** 并读到了线程 A 写入的那个 `val` 时，两者建立 **Synchronizes-With（同步关系）**：
- **铁律保证**：线程 A 在 `store(release)` **之前**写入的所有内存（哪怕是普通 `std::string`、数组、结构体），对线程 B 在 `load(acquire)` **之后**的代码 **100% 可见**！

```cpp
// Thread A (发布数据)
slot.payload  = "columnar-batch-42";
slot.checksum = 42;
slot.ready.store(true, std::memory_order_release); // 路障：上方写入绝不越过此线

// Thread B (消费数据)
while (!slot.ready.load(std::memory_order_acquire)) {} // 路障：下方读取绝不提前越过此线
assert(slot.payload == "columnar-batch-42"); // 100% 保证成立！
```

这也是 **`std::shared_ptr` 控制块引用计数**的标准工业实现方式：
- **引用计数 `+1`**：用 `fetch_add(1, memory_order_relaxed)`（新引用产生不依赖其他线程的新写入）；
- **引用计数 `-1`**：必须用 **`fetch_sub(1, memory_order_acq_rel)`**！因为必须确保所有其他线程在释放引用前对对象成员的最后修改，对最终负责执行 `delete` 析构对象的那个线程完全可见！

### 模型三：`memory_order_seq_cst` —— 多原子变量交叉协同或业务拿不准时
只有在涉及 **2 个及以上独立原子变量**交叉判断（如 Dekker / Peterson 互斥算法、无锁任务窃取队列 `Work-Stealing Deque` 的 `top`/`bottom` 竞争边界）时，`acquire-release` 无法阻止“Store-Load”跨变量乱序，此时必须使用 `seq_cst` 或显式 `atomic_thread_fence(memory_order_seq_cst)`。

---

## 4. 工程实战守则

1. **业务代码优先用 `std::mutex`**：不要在非热点路径过早手写无锁原子代码；
2. **一旦决定用 `std::atomic`，默认保持 `seq_cst`**，直到火焰图（`perf`）证明该原子写确实是热点，再按“纯计数用 `relaxed`、单向发布/锁同步用 `acquire/release`”精准降级；
3. **所有无锁与弱内存序代码必须跑通 [ThreadSanitizer (`-fsanitize=thread`)](https://light-city.github.io/stories_things/zh/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md)**。

> 配套可编译源码：[`concurrency/memory_order/memory_order_acquire_release.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/concurrency/memory_order/memory_order_acquire_release.cpp) · 相关阅读：[C++ 伪共享与缓存行详解](https://light-city.github.io/stories_things/zh/cpp-concurrency/false-sharing-cache-line/index.md) · [C++ `std::thread` 与 `std::jthread` 指南](https://light-city.github.io/stories_things/zh/cpp-concurrency/std-thread-jthread-guide/index.md)
