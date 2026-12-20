# C++ PImpl 惯用法详解：编译防火墙与二进制兼容

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-idioms/pimpl/) · 2026-12-17

**PImpl（Pointer to Implementation，指向实现的指针）** 又称 **编译防火墙（Compilation Firewall）** 或 **Opaque Pointer（不透明指针）**。它的核心思想是：把类的私有成员变量与实现依赖从公开头文件（`.h`）中彻底剥离，放进源文件（`.cpp`）里的独立结构体 `Impl` 中，公开类只保留一个指向 `Impl` 的智能指针。

---

## 1. 为什么大型 C++ 库广泛使用 PImpl？

| 收益 | 原理说明 | 典型案例 |
| :--- | :--- | :--- |
| **大幅降低编译依赖** | 头文件不再 `#include` 第三方重型库（如 Boost、OpenSSL、Protobuf），修改私有成员只重编 1 个 `.cpp` | Qt (`d-pointer`)、LLVM、数据库 SDK |
| **保持 ABI 二进制兼容** | 公开类 `sizeof(Widget)` 恒等于一个指针大小（8 字节）；动态库升级增删私有字段不会破坏调用方二进制布局 | 商业/系统共享库（`.so` / `.dll`） |
| **真正的接口信息隐藏** | 公开头文件不暴露内部算法结构与专有依赖 | 闭源 SDK 与跨团队组件接口 |

---

## 2. 现代 C++ 规范实现（`std::unique_ptr` 版本）

### 头文件 `widget.hpp`

```cpp
#pragma once
#include <memory>
#include <string>

class Widget {
public:
    explicit Widget(std::string name);
    ~Widget(); // 必须在此声明，并在 .cpp 中定义！

    // 移动语义：同样必须在 .cpp 中定义（或声明后在 .cpp = default）
    Widget(Widget&&) noexcept;
    Widget& operator=(Widget&&) noexcept;

    // 如需拷贝语义，需自定义深拷贝
    Widget(const Widget& other);
    Widget& operator=(const Widget& other);

    void draw() const;
    const std::string& name() const;

private:
    struct Impl; // 前置声明（不完整类型）
    std::unique_ptr<Impl> pimpl_;
};
```

### 源文件 `widget.cpp`

```cpp
#include "widget.hpp"
#include <iostream>
#include <vector>

struct Widget::Impl {
    std::string name;
    std::vector<int> cache; // 增删此字段不影响 widget.hpp 的任何调用方！

    explicit Impl(std::string n) : name(std::move(n)) {}

    void draw() const {
        std::cout << "Drawing widget: " << name << '\n';
    }
};

Widget::Widget(std::string name)
    : pimpl_(std::make_unique<Impl>(std::move(name))) {}

// 关键：此时 Widget::Impl 已是完整类型，default_delete<Impl> 可以安全调用 delete
Widget::~Widget() = default;

Widget::Widget(Widget&&) noexcept = default;
Widget& Widget::operator=(Widget&&) noexcept = default;

Widget::Widget(const Widget& other)
    : pimpl_(other.pimpl_ ? std::make_unique<Impl>(*other.pimpl_) : nullptr) {}

Widget& Widget::operator=(const Widget& other) {
    if (this != &other) {
        if (!other.pimpl_) {
            pimpl_.reset();
        } else if (pimpl_) {
            *pimpl_ = *other.pimpl_;
        } else {
            pimpl_ = std::make_unique<Impl>(*other.pimpl_);
        }
    }
    return *this;
}

void Widget::draw() const { pimpl_->draw(); }
const std::string& Widget::name() const { return pimpl_->name; }
```

---

## 3. 最经典的坑：为什么 `~Widget()` 不能省略或写在头文件里？

如果你在 `widget.hpp` 里**不声明 `~Widget()`**（或写成 `~Widget() = default;`），在调用方包含 `widget.hpp` 并创建 `Widget w("a");` 时，编译器会报错：

```text
error: invalid application of 'sizeof' to incomplete type 'Widget::Impl'
```

**底层原因**：
1. 编译器隐式生成的 `~Widget()` 是 `inline` 函数，会在**调用方的翻译单元**里实例化 `std::unique_ptr<Impl>::~unique_ptr()`。
2. `std::default_delete<Impl>::operator()` 内部包含 `static_assert(sizeof(Impl) > 0)`，要求 `Impl` 必须是**完整类型**。
3. 在调用方翻译单元里，只能看到 `struct Impl;` 的前置声明，看不到定义，因此编译失败。
4. 同理，**移动构造函数与移动赋值运算符**也会触发 `unique_ptr` 的析构或销毁旧值逻辑，因此也必须在 `.hpp` 声明、在 `.cpp` 中 `= default`。

> 如果改用 `std::shared_ptr<Impl>`，由于删除器在构造时就被类型擦除进控制块，头文件中不写析构也能编过；但 `shared_ptr` 带来额外的原子引用计数与控制块开销，绝大多数场景下 **`std::unique_ptr` + `.cpp` 中 `= default`** 是更优选择。

---

## 4. `const` 传播陷阱与 `std::experimental::propagate_const`

在 `const` 成员函数（如 `void Widget::draw() const`）里，`pimpl_` 的类型是 `const std::unique_ptr<Impl>`——它只保证**指针本身不可重新指向**，并不阻止你修改 `pimpl_->name = "hack"`！

- **工程建议**：在 `.cpp` 中显式封装访问辅助函数，避免 `const` 成员函数意外修改 `Impl` 状态：
  ```cpp
  const Impl* impl() const noexcept { return pimpl_.get(); }
  Impl* impl() noexcept { return pimpl_.get(); }
  ```

---

## 5. 性能开销与 Fast PImpl 优化

PImpl 并非零成本，它的主要代价是：
1. **每次构造多一次堆分配**（`std::make_unique<Impl>`）；
2. **多一次指针间接寻址**，降低 CPU 缓存局部性，并阻止跨翻译单元内联。

如果处在性能敏感路径又需要编译防火墙，可以使用 **Fast PImpl（栈上对齐缓冲区）**：

```cpp
// 在头文件中预留固定大小与对齐的存储，在 .cpp 中用 placement new 构造 Impl
alignas(kImplAlign) std::byte storage_[kImplSize];
// 并在 .cpp 中用 static_assert(sizeof(Impl) <= kImplSize && alignof(Impl) <= kImplAlign) 校验
```

Fast PImpl 消除了堆分配，但当 `Impl` 尺寸超过预设缓冲区时需调大 `kImplSize`（会破坏 ABI 兼容），适合**内部模块降编译时间**而非跨版本动态库 ABI 稳定。

---

## 6. 适用场景决策清单

- **强烈推荐用 PImpl**：对外发布的 C++ SDK、大型工程顶层管理器类（编译扇出大）、需要严格 ABI 稳定的动态库接口。
- **不建议用 PImpl**：高频创建销毁的小值类型（`Vec3`、`Color`、`Timestamp`）、模板类（实现本身就在头文件）、性能极致敏感的内层循环对象。

> 相关阅读：[Copy-and-Swap 惯用法](https://light-city.github.io/stories_things/zh/cpp-idioms/copy-swap/index.md) · [RAII 资源管理](https://light-city.github.io/stories_things/zh/cpp-idioms/raii/index.md) · [C++ 惯用法专栏](https://light-city.github.io/stories_things/zh/cpp-idioms/index.md)
