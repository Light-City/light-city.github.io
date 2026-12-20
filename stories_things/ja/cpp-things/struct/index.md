# C と C++ で `struct` はどう違う？

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ja/cpp-things/struct/) · 2026-12-20

`struct Point { int x, y; };` だけを定義した場合、C では `struct Point p;` と宣言します。C++ では `Point p;` も使えます。C++ の構造体にはメンバ関数やコンストラクタ、基底クラスも持たせられます。

| typedef を使わない場合 | C11 | C++17 |
| --- | --- | --- |
| オブジェクトの宣言 | `struct Point p;` | `Point p;` |
| 座標の加算例 | `sum(&p)` | `p.sum()` |
| 既定のアクセス | アクセス指定子なし | `public` |
| 継承 | 不可 | `struct Pixel : Point {};` |

## C11 のタグ、typedef、関数ポインタ

`point.c` に保存します。C の構造体タグと通常の識別子は別の名前空間に属します。typedef で同じ型に別名を付けると、以降は `struct` を省略できます。

```c
#include <stdio.h>

struct Point { int x, y; };
typedef struct Point Point;

static int sum(const Point *p) {
    return p->x + p->y;
}

int main(void) {
    Point p = {.x = 3, .y = 4};
    int (*operation)(const Point *) = sum;
    printf("%d\n", operation(&p));
    return 0;
}
```

```sh
cc -std=c11 -Wall -Wextra point.c -o point_c && ./point_c
```

出力は `7` です。関数ポインタ `operation` を構造体のフィールドに格納することもできます。呼び出す関数は独立しているので `&p` を明示的に渡します。関数型そのものはフィールドにできません。

## C++17 の集成体初期化と継承

`point.cpp` に保存します。`sum()` の末尾にある `const` により定数オブジェクトから呼び出せます。内側の波括弧は基底部分を、`255` は `color` を初期化します。

```cpp
#include <iostream>

struct Point {
    int x = 0;
    int y = 0;
    constexpr int sum() const { return x + y; }
};

struct Pixel : Point {
    int color = 0;
};

int main() {
    constexpr Point origin{};
    constexpr Point axis{3};
    static_assert(origin.sum() == 0 && axis.y == 0);
    Pixel p{{3, 4}, 255};
    std::cout << p.sum() << '\n';
}
```

```sh
c++ -std=c++17 -Wall -Wextra point.cpp -o point_cpp && ./point_cpp
```

こちらも `7` を出力します。`axis{3}` の `y` は既定のメンバ初期化子を使います。両方とも C++17 の集成体です。`Point` に非公開データメンバを加えると集成体ではなくなります。[初期化と代入](https://light-city.github.io/stories_things/ja/cpp-things/cpp-iv-initialization/index.md)も参照してください。

## C++ でも `struct` が必要になる場合

`lookup.cpp` に保存します。同名の関数が型名を隠しています。`struct Record` は型を検索し、初期化式の `Record()` は関数を呼び出します。

```cpp
#include <iostream>

struct Record { int id; };
int Record() { return 9; }

int main() {
    struct Record row{Record()};
    std::cout << row.id << '\n';
}
```

```sh
c++ -std=c++17 -Wall -Wextra lookup.cpp -o lookup && ./lookup
```

結果は `9` です。`struct Record row` を `Record row` に変えるとコンパイルできません。C ではタグと関数は同名にできますが、typedef の名前は関数名と衝突します。

### インターフェースの選択

C と共有するヘッダでは互換性を保ち、関数にポインタを渡します。C++ では [struct と class の違い](https://light-city.github.io/stories_things/ja/cpp-things/struct-vs-class/index.md)と [sizeof とアラインメント](https://light-city.github.io/stories_things/ja/cpp-things/sizeof/index.md)も確認してください。

- [C · struct](https://en.cppreference.com/w/c/language/struct) · [C++ · elaborated type specifiers](https://en.cppreference.com/w/cpp/language/elaborated_type_specifier) · [C++ · aggregate initialization](https://en.cppreference.com/w/cpp/language/aggregate_initialization)
- CPlusPlusThings · [struct_func.c](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.c) · [struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.cpp) · [ext_struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/ext_struct_func.cpp) · [struct_func_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func_func.cpp)

## 著者について

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
