# C++ `.template` 与 `typename` 模板消歧详解

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/cpp-template-disambiguator/) · 2026-12-23

在阅读 Apache Arrow、Eigen 或标准库模板源码时，经常能看到一行看似“语法诡异”的调用：

```cpp
auto chunk_left = first_sort_key.template GetChunk<ArrayType>(left);
```

为什么在 `.` 后面、成员函数名 `GetChunk` 前面，必须多写一个 **`template`** 关键字？如果删掉它，编译器为什么会报出一串匪夷所思的 `expected primary-expression before '>' token` 错误？

---

## 1. 罪魁祸首：C++ 两阶段名称查找与 `<` 的语法二义性

在模板定义阶段（第一阶段解析，尚未代入具体类型 `T` 时），如果某个对象的类型**依赖于模板参数 `T`**（即**依赖名称 Dependent Name**），编译器对 `T` 内部有什么成员一无所知。

根据 C++ 标准铁律，编译器对未知依赖成员**默认做两个保守假设**：
1. 遇到 `T::Sub`：**默认假设 `Sub` 是一个静态变量/值，而不是类型**（除非你在前面加 `typename`！）；
2. 遇到 `obj.GetChunk<ArrayType>(left)`：**默认假设 `GetChunk` 是一个普通成员变量，于是把后面的 `<` 当作“小于号运算符”来解析**！

看看编译器眼里的灾难现场：

```cpp
template <typename Key, typename ArrayType>
auto bad_call(const Key& first_sort_key, int left) {
    // 编译器尚未实例化 Key，默认把 GetChunk 当作变量，解析成：
    // ((first_sort_key.GetChunk) < ArrayType) > (left)  —— 直接语法崩溃！
    // return first_sort_key.GetChunk<ArrayType>(left); // 编译错误！

    // 加上 .template 显式消歧：告诉编译器 GetChunk 是一个成员函数模板，后面的 < 是模板左尖括号！
    return first_sort_key.template GetChunk<ArrayType>(left); // 编译通过！
}
```

---

## 2. 完整可编译对比示例（覆盖 `.`、`->`、`::` 与 `typename` 组合）

`template` 消歧符只能出现在 **`::`**、**`.`** 或 **`->`** 紧后方：

```cpp
#include <cassert>
#include <cstddef>

struct BufferBlock {
    template <typename T>
    struct Rebind {
        using Ptr = T*;
    };

    template <typename T>
    static constexpr T magic() noexcept {
        return T{42};
    }

    template <typename T>
    T read_as(int scale) const noexcept {
        return static_cast<T>(scale * 10);
    }
};

template <typename Block, typename Elem>
Elem run_dependent_calls(const Block& blk, const Block* blk_ptr) {
    // 1. 依赖作用域下的静态成员函数模板 -> ::template
    constexpr Elem a = Block::template magic<Elem>();

    // 2. 依赖对象实例调用成员函数模板 -> .template
    Elem b = blk.template read_as<Elem>(2);

    // 3. 依赖指针（包括模板派生类里的 this->）调用成员函数模板 -> ->template
    Elem c = blk_ptr->template read_as<Elem>(3);

    // 4. 终极组合：既是嵌套成员类模板（::template），取出的 ::Ptr 又是依赖类型（头部加 typename）！
    typename Block::template Rebind<Elem>::Ptr p = nullptr;
    (void)p;

    return a + b + c;
}

int main() {
    BufferBlock blk;
    assert((run_dependent_calls<BufferBlock, int>(blk, &blk)) == 42 + 20 + 30);
}
```

---

## 3. 什么时候**不能**加 `.template`？

只有在 `.` / `->` / `::` **左侧本身依赖于模板参数**时，才需要（且才允许）写 `.template`。如果对象已经是确定无疑的具体类型：

```cpp
BufferBlock concrete;
// concrete 类型完全已知，编译器直接查表就知道 read_as 是模板，无需加 .template
int x = concrete.read_as<int>(5);
```

*(注：在非依赖类型上多写 `.template` 在早期 C++ 标准中甚至是非法的，C++23 起才放宽了部分上下文限制，因此牢记**“只有左侧依赖模板参数时才加”**最稳妥。)*

---

## 4. `typename` vs `.template` 一秒区分口诀

- 当编译器把**依赖类型**误当成变量时（例如 `T::value_type x;` 报错）👉 在最前面加 **`typename`**（`typename T::value_type x;`；注：C++20 P0634 已在 `using`、函数返回值、成员声明等纯类型上下文自动推导免写 `typename`）。
- 当编译器把**依赖成员模板的 `<`** 误当成小于号时（例如 `obj.foo<int>()` 报错）👉 在 `.` / `->` / `::` 紧后面加 **`template`**（`obj.template foo<int>()`）。

> 相关阅读：[STL `typename` 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/typename/index.md) · [STL `traits` 类型萃取技法](https://light-city.github.io/stories_things/zh/stl-source-analysis/traits/index.md)
