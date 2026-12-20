# C++ 遅延評価イディオム

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ja/cpp-idioms/lazy-evaluation-cpp/) · 2026-10-12

---

ソフトウェア開発において、遅延評価（**lazy evaluation or call-by-need**）は強力な技術であり、式の評価を、本当に必要になるときまで先送りすることを可能にします。

この技術は、大規模なデータセットを扱う場合や、動的な計算が必要な場合に特に有用です。

### 1.遅延評価とは何ですか？

遅延評価とは、式の評価を、それが本当に必要になるときまで先送りすることを指します。この技術の利点は、プログラムの効率と性能を向上できる点にあり、とりわけ大規模なデータセットを扱う場合や動的な計算が必要な場合に有効です。

遅延評価の実装は、通常、関数呼び出しの遅延や式評価の遅延を通じて行われます。つまり、式の評価は定義時には直ちに実行されるのではなく、それが使われるときまで先送りされるのです。

### 2.いくつかの実装方法

C++ では、遅延評価を実現するための複数の方法があります。以下はよく使われる方法の一部です：

1. **Lambda 式**：Lambda 式は匿名関数を表現するのに使え、必要な箇所で遅延計算を行うことができます。

```cpp
auto delayedCalculation = []() {
    std::cout << "延迟计算" << std::endl;
    return 42;
};
```

2. **std::function**：`std::function` は関数をカプセル化するのに使え、関数の実行を後の任意の時点まで遅らせることができます。

```cpp
std::function<int()> delayedCalculation = []() {
    std::cout << "延迟计算" << std::endl;
    return 42;
};
```

3. **std::bind**：`std::bind` は関数と引数をバインドして呼び出し可能オブジェクトを生成し、関数呼び出しの実行を遅らせることができます。

```cpp
auto delayedCall = std::bind(delayedCalculation, 42);
```

4. **関数ポインタ**：関数を指すポインタを通じて、必要なときに対応する関数を呼び出し、遅延計算を実現できます。

```cpp
void delayedCalculation() {
    std::cout << "延迟计算" << std::endl;
}

void (*funcPtr)() = &delayedCalculation;
(*funcPtr)();
```

5. **遅延評価（lazy evaluation）**：遅延評価は遅延計算のパラダイムであり、式の評価を本当に必要になるときまで遅らせます。

```cpp
auto it = std::begin(vec);
std::cout << "第一个元素：" << *it << std::endl;
```

6. **ジェネレータ**：ジェネレータは列の生成を遅らせる技術であり、すべての要素を一度に生成するのではなく、必要に応じて列中の要素を生成することを許します。

```cpp
std::vector<int> generateSequence(int n) {
    std::vector<int> result;
    for (int i = 0; i < n; ++i) {
        result.push_back(i);
    }
    return result;
}
```

このほかにもどのような実装があるでしょうか。ぜひ私と一緒に議論してみてください。
