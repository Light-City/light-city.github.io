# C++ 依赖注入（Dependency Injection）实战指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-idioms/dependency-injection-cpp/) · 2026-12-23

依赖注入（DI）的核心目标只有一个：**让业务逻辑不再硬编码创建外部基础设施（如网络客户端、数据库、时钟），从而支持零网络/零磁盘的确定性单元测试与灵活替换**。

与 Java/Go 只靠运行时接口不同，C++ 同时拥有**运行时虚函数多态注入**和**编译期零开销模板（Concept）注入**两条路线。

---

## 1. 三种注入模式选型对比

| 注入方式 | 运行时开销 | 编译速度与二进制体积 | 运行期动态切换实现 | 典型适用场景 |
| :--- | :--- | :--- | :---: | :--- |
| **直接硬编码成员（反模式）** | 零 | 快 | 否（无法单测 Mock） | 仅玩具脚本 |
| **1. 虚接口构造函数注入** | 虚表间接调用（~1–2ns）+ 堆对象 | **快**（`.hpp/.cpp` 可分离） | **支持**（按配置切后端） | 绝大多数业务服务、RPC/存储层 |
| **2. 模板 + C++20 Concept 注入** | **零开销（完全可内联）** | 头文件实例化（体积略增） | 否（编译期确定） | 高频交易、存储内核、热路径组件 |
| **3. `std::function` 回调注入** | 小对象优化或间接调用 | 快 | 支持 | 仅依赖单一动作（如 `NowFn` 时钟） |

---

## 2. 模式一：虚接口构造函数注入（业务工程首选）

务必在构造函数中检查空指针（或在非空契约下传引用），将“对象组装”与“业务执行”彻底分离：

```cpp
#include <cassert>
#include <memory>
#include <stdexcept>
#include <string>

struct IHttpClient {
    virtual ~IHttpClient() = default;
    virtual std::string get(const std::string& url) = 0;
};

class UserService {
public:
    explicit UserService(std::unique_ptr<IHttpClient> client)
        : client_(std::move(client)) {
        if (!client_) {
            throw std::invalid_argument("IHttpClient must not be null");
        }
    }

    std::string fetch_profile(int uid) {
        return client_->get("https://api.example.com/users/" + std::to_string(uid));
    }

private:
    std::unique_ptr<IHttpClient> client_;
};

// 单元测试：无需真实网络，直接注入 Fake / GoogleMock 实现
struct FakeHttpClient final : IHttpClient {
    std::string last_url;
    std::string get(const std::string& url) override {
        last_url = url;
        return R"({"id":42,"name":"light"})";
    }
};

int main() {
    auto fake = std::make_unique<FakeHttpClient>();
    auto* raw_fake = fake.get();
    UserService svc(std::move(fake));

    assert(svc.fetch_profile(42) == R"({"id":42,"name":"light"})");
    assert(raw_fake->last_url == "https://api.example.com/users/42");
}
```

---

## 3. 模式二：C++20 `concept` 约束模板注入（零虚表开销）

传统模板注入（`template <typename THttpClient>`）最大的痛点是传错类型时报错信息长达几百行。配合 **C++20 `concept`**，既能保留**零虚函数开销与跨函数内联**，又能获得像接口一样清晰的编译期契约报错，还能把生产实现设为默认模板参数：

```cpp
#include <concepts>
#include <string>

template <typename T>
concept HttpClientLike = requires(T client, const std::string& url) {
    { client.get(url) } -> std::convertible_to<std::string>;
};

struct CurlHttpClient {
    std::string get(const std::string& url) { return "real:" + url; }
};

template <HttpClientLike Client = CurlHttpClient>
class FastUserService {
public:
    explicit FastUserService(Client client = Client{})
        : client_(std::move(client)) {}

    std::string fetch_profile(int uid) {
        return client_.get("/users/" + std::to_string(uid));
    }

private:
    Client client_; // 直接内联存储在对象内部，零堆分配、零虚表！
};

// 生产代码直接写：FastUserService<> prod_svc;
// 单测代码直接写：FastUserService<FakeClient> test_svc{FakeClient{}};
```

---

## 4. 模式三：单方法轻量时钟/随机数注入

如果类仅仅为了获取当前时间（方便单测测试超时过期逻辑），没必要专门定义一个 `IClock` 虚基类，直接注入函数签名即可：

```cpp
#include <chrono>
#include <functional>

class TokenValidator {
public:
    using ClockFn = std::function<std::chrono::system_clock::time_point()>;

    explicit TokenValidator(ClockFn now_fn = std::chrono::system_clock::now)
        : now_fn_(std::move(now_fn)) {}

    bool is_expired(std::chrono::system_clock::time_point deadline) const {
        return now_fn_() >= deadline;
    }

private:
    ClockFn now_fn_;
};
```

> 相关阅读：[C++20 Concepts 概念详解](https://light-city.github.io/stories_things/zh/modern-cpp/cpp20/cpp20-concepts/index.md) · [C++ 多态性能对比：虚函数、CRTP 与 variant](https://light-city.github.io/stories_things/zh/cpp-benchmarks/polymorphism-crtp-variant-virtual/index.md) · [GoogleTest 单元测试入门](https://light-city.github.io/blog/googletest)
