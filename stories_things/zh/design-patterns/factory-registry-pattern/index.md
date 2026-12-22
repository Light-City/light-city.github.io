# C++ 工厂模式与自注册表工厂（Self-Registering Factory）实战

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/design-patterns/factory-registry-pattern/) · 2026-12-22

在存储引擎（压缩算法 `lz4`/`zstd`/`snappy`）、RPC 框架（序列化协议）与 AI 推理框架（算子注册 `REGISTER_KERNEL`）中，如果用传统的简单工厂写一个几百行的 `if-else` / `switch-case`，每次新增一种实现都要修改核心工厂文件并重新编译上游模块，严重违反**开闭原则（OCP）**。

现代 C++ 工业界的标准解法是：**`std::unique_ptr` 所有权返回 + 注册表驱动的自注册工厂**。

---

## 1. 现代自注册工厂完整实现

```cpp
#include <cassert>
#include <functional>
#include <memory>
#include <string>
#include <unordered_map>

// 1. 抽象产品接口
struct ICompressor {
    virtual ~ICompressor() = default;
    virtual std::string compress(const std::string& raw) const = 0;
};

// 2. 注册表工厂：核心文件永远不需要 #include 任何具体子类头文件！
class CompressorFactory {
public:
    using Creator = std::function<std::unique_ptr<ICompressor>()>;

    static CompressorFactory& instance() {
        static CompressorFactory inst; // C++11 线程安全静态局部变量，免除静态初始化顺序灾难
        return inst;
    }

    bool register_codec(std::string key, Creator creator) {
        return registry_.emplace(std::move(key), std::move(creator)).second;
    }

    // 返回 std::unique_ptr，强制在类型层面表达“调用方独占新建对象所有权”
    std::unique_ptr<ICompressor> create(const std::string& key) const {
        auto it = registry_.find(key);
        return it != registry_.end() ? (it->second)() : nullptr;
    }

private:
    std::unordered_map<std::string, Creator> registry_;
};

// 3. 辅助注册器模板
template <typename ConcreteCodec>
struct CodecRegistrar {
    explicit CodecRegistrar(const std::string& key) {
        CompressorFactory::instance().register_codec(
            key, [] { return std::make_unique<ConcreteCodec>(); });
    }
};
```

现在，任何团队新增一种 `ZstdCompressor`，只需要在自己的 `zstd_compressor.cpp` 里写下实现并放一行匿名命名空间注册变量，**零修改核心工厂代码**：

```cpp
struct ZstdCompressor final : ICompressor {
    std::string compress(const std::string& raw) const override {
        return "zstd(" + raw + ")";
    }
};

namespace {
const CodecRegistrar<ZstdCompressor> kRegZstd("zstd");
}
```

---

## 2. 两大必知工程陷阱（面试高频加分项）

### 陷阱 1：静态初始化顺序灾难（Static Initialization Order Fiasco）

如果把 `registry_` 定义成类的全局静态成员变量 `static std::unordered_map<...> registry_;`，当另一个 `.cpp` 里的 `kRegZstd` 在 `main()` 之前执行构造时，`registry_` 可能**还没来得及构造**，直接引发启动崩溃！
- **解法**：如上所示，务必通过 `CompressorFactory::instance()` 函数内的**局部静态变量**（Meyers Singleton）延迟到第一次注册调用时初始化，C++ 标准保证它在首次进入该函数时立即完成构造。

### 陷阱 2：静态库（`.a` / `.lib`）死代码剥离导致“注册神秘失效”！

这是无数 C++ 工程师在线上踩过的大坑：
- 如果你把 `zstd_compressor.cpp` 编译进一个静态库 `libcodecs.a`，而 `main.cpp` 里只调用了 `CompressorFactory::instance().create("zstd")`，**没有直接引用 `zstd_compressor.o` 里的任何符号**；
- 链接器（`ld` / `lld` / MSVC `link.exe`）会认为 `zstd_compressor.o` 未被使用，**直接丢弃整个目标文件**，导致 `kRegZstd` 根本不会运行，`create("zstd")` 返回 `nullptr`！

**3 种标准解决方案**：
1. **CMake 首选（OBJECT 库）**：将自注册插件定义为 `add_library(codecs OBJECT zstd_compressor.cpp ...)`，让目标文件直接参与最终可执行文件链接；
2. **链接器标志强制保留**：Linux GCC/Clang 使用 `-Wl,--whole-archive -lcodecs -Wl,--no-whole-archive`，macOS 使用 `-Wl,-force_load,libcodecs.a`，MSVC 使用 `/WHOLEARCHIVE:codecs.lib`（CMake 3.24+ 可统一写 `$<LINK_LIBRARY:WHOLE_ARCHIVE,codecs>`）；
3. **显式注册入口函数**：在模块初始化阶段显式调用一次 `register_all_codecs()`——最直白、零魔法、在大型项目中往往最易排查问题。

> 配套可编译源码：[`design_pattern/factory_registry/factory_registry.cpp`](https://github.com/Light-City/CPlusPlusThings/blob/master/design_pattern/factory_registry/factory_registry.cpp) · 相关阅读：[C++ 单例模式详解](https://light-city.github.io/stories_things/zh/design-patterns/singleton-pattern/index.md) · [现代 C++ 设计模式专题](https://light-city.github.io/stories_things/zh/design-patterns/index.md)
