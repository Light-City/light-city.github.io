# C++ Insights 编译期观察

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-tools/cpp-insights/) · 2026-10-13

经常有读者问我：range-for 到底编译成了什么？lambda 捕获是不是就是成员变量？auto 推导的规则记不住怎么办？这类问题的答案其实都写在编译器眼里，但我们平时看不到。今天介绍一个工具，直接把这些"编译器视角"的代码给你翻译出来：[C++ Insights](https://cppinsights.io/)。

## 1.是什么

C++ Insights 是 Andreas Fertig 开发的开源工具（[GitHub](https://github.com/andreasfertig/cppinsights)），本质是一个改造过的 Clang：把你的 C++ 源码做语义分析后，重新"反编译"成等价但全部显式化的 C++。它不优化、不生成汇编，专门回答"编译器替我写了什么"。

## 2.能看出什么

以几个最常被问的场景为例，建议直接打开网站把下面的代码贴进去对照。

（1）range-for 的真面目：

```cpp
std::vector<int> v{1, 2, 3};
for (auto x : v) {
  std::cout << x;
}
```

Insights 会告诉你它实际是：

```cpp
{
  auto&& __range = v;
  for (auto __begin = __range.begin(), __end = __range.end();
       __begin != __end; ++__begin) {
    auto x = *__begin;
    std::cout << x;
  }
}
```

这也解释了为什么 `__range` 悬垂后循环行为未定义。

（2）lambda 就是匿名类的 operator()：

```cpp
int base = 10;
auto add = [base](int x) { return base + x; };
```

展开后能看到编译器生成的闭包类型和捕获成员，`mutable`、引用捕获与值捕获的差异一目了然。

（3）auto/decltype、结构化绑定、模板实例化后的真实类型，统统显式化。

## 3.怎么用

在线版：[cppinsights.io](https://cppinsights.io/)，左边贴代码右边出结果，支持选择 C++ 标准（11/14/17/20/23）。

命令行版可以装本地：

```
git clone https://github.com/andreasfertig/cppinsights
cd cppinsights && mkdir build && cd build
cmake .. -DCMAKE_BUILD_TYPE=Release
make -j8
```

编译出的 `insights` 二进制可以直接对文件用：`insights hello.cpp -- -std=c++20`。

## 4.小结

写文章、做分享、准备面试的时候，Insights 都是验证"编译器到底做了什么"的最快途径，比背规则靠谱得多。有问题欢迎留言区交流~
