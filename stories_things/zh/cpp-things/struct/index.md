# C 和 C++ 中的 `struct` 有什么区别？

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/struct/) · 2026-12-20

只写了 `struct Point { int x, y; };` 时，C 需要用 `struct Point p;` 声明对象，C++ 还可以直接写 `Point p;`。C++ 结构体也可以有成员函数、构造函数和基类。用同一个坐标求和问题，可以看清两种语言的调用方式。

| 定义类型后，未使用 typedef | C11 | C++17 |
| --- | --- | --- |
| 声明对象 | `struct Point p;` | `Point p;` |
| 求和示例 | `sum(&p)` | `p.sum()` |
| 成员默认访问权限 | 没有访问说明符 | `public` |
| 继承 | 不支持 | `struct Pixel : Point {};` |

## C11 中的结构体标签、typedef 和函数指针

保存为 `point.c`。C 将结构体标签和普通标识符放在不同的名字空间中。下面的 typedef 给同一个类型起了一个普通标识符作为别名，之后就可以省去 `struct`。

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

输出为 `7`。也可以把函数指针 `operation` 存入 C 结构体的字段。它仍然指向独立函数，调用时要显式传入 `&p`。字段本身不能是函数类型。

## C++17 的聚合初始化、成员函数与公有继承

保存为 `point.cpp`。对象通过 `sum()` 读取自己的坐标。函数末尾的 `const` 允许常量对象调用它。初始化 `Pixel` 时，内层花括号初始化基类子对象，`255` 初始化 `color`。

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

输出同样是 `7`。`axis{3}` 没有写出 `y`，它采用成员默认初始值。这里的两个类型在 C++17 中都是聚合类型，普通的非虚成员函数不影响这一点。给 `Point` 加一个私有数据成员就会改变这一结论。参见[初始化与赋值](https://light-city.github.io/stories_things/zh/cpp-things/cpp-iv-initialization/index.md)。

## 什么时候 C++ 也不能省略 `struct`？

保存为 `lookup.cpp`。同名函数在普通名称查找中隐藏了类型名。写出 `struct Record` 可以明确查找类型，初始化表达式中的 `Record()` 则调用函数。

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

程序输出 `9`。试着把 `struct Record row` 改成 `Record row`，再次编译就会报错。C 也允许标签名与函数同名，但若再用该名字声明 typedef 别名，就会在普通标识符的名字空间中发生冲突。

### 写接口时怎么选？

需要供 C 代码使用的头文件，可以保留兼容 C 的数据结构，把指针传给独立函数。设计 C++ 接口时，可对照 [struct 和 class 的默认访问权限](https://light-city.github.io/stories_things/zh/cpp-things/struct-vs-class/index.md)决定公开哪些成员。估算内存占用之前先看 [sizeof 与对齐填充](https://light-city.github.io/stories_things/zh/cpp-things/sizeof/index.md)。

- [C · struct](https://en.cppreference.com/w/c/language/struct) · [C++ · elaborated type specifiers](https://en.cppreference.com/w/cpp/language/elaborated_type_specifier) · [C++ · aggregate initialization](https://en.cppreference.com/w/cpp/language/aggregate_initialization)
- CPlusPlusThings · [struct_func.c](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.c) · [struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.cpp) · [ext_struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/ext_struct_func.cpp) · [struct_func_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func_func.cpp)

## 关于作者

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
