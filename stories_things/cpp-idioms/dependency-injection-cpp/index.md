# Dependency Injection in Modern C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-idioms/dependency-injection-cpp/) · 2026-12-23

Dependency Injection (DI) decouples business logic from concrete I/O, network clients, and clocks so components can be deterministically unit-tested. C++ uniquely offers both **runtime polymorphic DI** and **zero-overhead compile-time DI**.

---

## 1. Runtime Interface Injection (Best for Service Boundaries)

```cpp
struct IHttpClient {
    virtual ~IHttpClient() = default;
    virtual std::string get(const std::string& url) = 0;
};

class UserService {
public:
    explicit UserService(std::unique_ptr<IHttpClient> client)
        : client_(std::move(client)) {
        if (!client_) throw std::invalid_argument("client required");
    }
    std::string fetch_profile(int uid) {
        return client_->get("https://api.example.com/users/" + std::to_string(uid));
    }
private:
    std::unique_ptr<IHttpClient> client_;
};
```

---

## 2. Zero-Overhead Compile-Time DI with C++20 Concepts (Best for Hot Paths)

```cpp
template <typename T>
concept HttpClientLike = requires(T client, const std::string& url) {
    { client.get(url) } -> std::convertible_to<std::string>;
};

template <HttpClientLike Client = ProdHttpClient>
class FastUserService {
public:
    explicit FastUserService(Client client = Client{}) : client_(std::move(client)) {}
    std::string fetch_profile(int uid) { return client_.get("/users/" + std::to_string(uid)); }
private:
    Client client_; // Stored inline: zero heap allocation, zero virtual dispatch
};
```

> Related: [C++20 Concepts](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-concepts/index.md) · [Virtual vs CRTP vs `std::variant`](https://light-city.github.io/stories_things/cpp-benchmarks/polymorphism-crtp-variant-virtual/index.md)
