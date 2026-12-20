# C++ 与 Rust 析构对比：如何在 C++ 中跳过析构函数？

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/cpp-vs-rust-destructor/) · 2026-12-17

在 Rust 中，标准库原生提供了 `std::mem::forget(val)` 与 `std::mem::ManuallyDrop<T>`，用于**主动放弃对象的自动析构（`Drop`）**，常用于 FFI 跨语言转移所有权、避免进程退出时耗时的全局静态对象析构（Immortal Singleton）等场景：

```rust
use std::fs::File;
use std::mem;

fn main() {
    let file = File::open("foo.txt").unwrap();
    mem::forget(file); // 跳过 Drop，不关闭 fd（资源转交或进程退出由 OS 回收）
}
```

在 C++ 中，RAII 默认在作用域结束时自动调用析构函数。如果出于底层工程需要，确实想在 C++ 中实现类似 `mem::forget` / `ManuallyDrop<T>` 的效果，有哪些规范做法？下面给出完整可编译实现与底层原理解析。

---

## 1. 方案对比总览

| 方案 | 内存位置 | 支持任意构造参数 | 后续可手动析构 | 典型场景 |
| :--- | :--- | :---: | :---: | :--- |
| **1. `union` 包装器（最接近 `ManuallyDrop`）** | 栈 / 成员内联 | 是 | 是 | 零开销实现 `ManuallyDrop<T>`、不朽单例 |
| **2. `alignas` + `placement new`** | 栈 / 静态区 | 是 | 是 | 底层内存池、延迟初始化 |
| **3. `unique_ptr` + 空删除器** | 堆 | 是 | 需手动 `delete` | 将堆对象转为永不释放 |
| **4. 静态局部裸指针（`static auto* p = new T()`）** | 堆（全局单例） | 是 | 否（由 OS 回收） | 解决静态析构顺序灾难（Static Destruction Order Fiasco） |

---

## 2. 方案一：C++11 非受限 `union`（最优雅，等价于 Rust `ManuallyDrop<T>`）

```cpp
#include <iostream>
#include <utility>

template <typename T>
union ManuallyDrop {
    T value;

    template <typename... Args>
    explicit ManuallyDrop(Args&&... args) : value(std::forward<Args>(args)...) {}

    // 关键：自定义空析构函数，编译器不会自动析构 union 中的任何成员！
    ~ManuallyDrop() {}

    // 禁止隐式拷贝/移动，避免误触发未初始化成员操作
    ManuallyDrop(const ManuallyDrop&) = delete;
    ManuallyDrop& operator=(const ManuallyDrop&) = delete;

    void drop() noexcept { value.~T(); }
};

struct Foo {
    Foo()  { std::cout << "Foo()\n"; }
    ~Foo() { std::cout << "~Foo()\n"; }
};

int main() {
    ManuallyDrop<Foo> guard; // 输出 Foo()，离开作用域时不会输出 ~Foo()
    // 如确实需要手动释放，可调用：guard.drop();
}
```

### 为什么 `union` 能跳过成员析构？（核心原理）

根据 C++11 标准（`[class.union]`）：
- 编译器无法在编译期确定 `union` 析构时究竟哪个成员处于活跃状态；
- 因此，如果 `union` 显式定义了 `~ManuallyDrop() {}`，**编译器不会为 `union` 的任何非静态数据成员自动生成析构调用**；
- 相比 `std::byte` 数组 + `placement new`，`union` 方式**天然保留了正确的类型对齐、无须 `std::launder`**，且在 C++20 中甚至支持 `constexpr`！这正是 Rust `ManuallyDrop<T>` 底层（`#[lang = "manually_drop"]`）的 C++ 镜像实现。

---

## 3. 方案二：`alignas` 原始缓冲区 + `placement new`

```cpp
#include <cstddef>
#include <iostream>
#include <new>

struct Foo {
    int id;
    explicit Foo(int v) : id(v) { std::cout << "Foo(" << id << ")\n"; }
    ~Foo() { std::cout << "~Foo(" << id << ")\n"; }
};

int main() {
    alignas(Foo) std::byte storage[sizeof(Foo)];
    Foo* p = new (storage) Foo(42); // 在栈缓冲区原位构造
    std::cout << "id = " << p->id << '\n';
    // 故意不调用 p->~Foo()，离开作用域时仅回收栈帧，不执行 ~Foo()
}
```

- 注意：如果后续需要通过 `storage` 指针重新访问该对象，在 C++17+ 中严格规范的做法是通过 `std::launder(reinterpret_cast<Foo*>(storage))` 获取指针，而直接保存 `placement new` 返回的 `p` 则无需 `std::launder`。

---

## 4. 方案三：`std::unique_ptr` 自定义空删除器

```cpp
#include <iostream>
#include <memory>

struct NoOpDeleter {
    template <typename T>
    void operator()(T*) const noexcept {} // 什么都不做，跳过 delete 与析构
};

struct Foo {
    ~Foo() { std::cout << "~Foo()\n"; }
};

int main() {
    std::unique_ptr<Foo, NoOpDeleter> ptr(new Foo());
    // 离开作用域时不调用 ~Foo()，也不释放堆内存
}
```

- 相比直接 `ptr.release()`，自定义 `NoOpDeleter` 在 API 签名上能显式表达“不负责销毁”的契约，常用于对接外部内存池或 FFI 托管句柄。

---

## 5. 为什么生产环境真的需要“故意不析构”？

并不是只有“内存泄漏”才会跳过析构，在大型 C++ 服务（如 Google Abseil `absl::NoDestructor<T>`、Chromium `base::NoDestructor<T>`）中，**故意跳过全局单例析构**是公认的最佳实践：

1. **避免静态析构顺序灾难**：进程退出时，后台线程可能仍在访问某个全局日志器或指标单例；如果主线程已经析构了该单例，就会在退出瞬间触发 Use-After-Free 崩溃。
2. **加速进程退出**：进程退出时操作系统会瞬间回收整个虚拟地址空间，逐个释放几百万个全局哈希表节点纯属浪费 CPU 时间。
3. **注意与 ASan/LSan 配合**：刻意不释放堆对象可能被 LeakSanitizer 报漏，优先使用 `union`（静态存储期）而非 `new` 可同时避免 LSan 误报。

> 相关阅读：[C++ `union` 联合体详解](https://light-city.github.io/stories_things/zh/cpp-things/union/index.md) · [RAII 资源管理](https://light-city.github.io/stories_things/zh/cpp-idioms/raii/index.md) · [C++ 线程安全单例模式](https://light-city.github.io/stories_things/zh/design-patterns/singleton-pattern/index.md)
