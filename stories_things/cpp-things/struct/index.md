# How does `struct` differ in C and C++?

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/struct/) · 2026-12-20

With just `struct Point { int x, y; };`, C needs `struct Point p;` to declare an object. C++ also accepts `Point p;`. A C++ struct can have methods, constructors and base classes. Try adding two coordinates in both languages to see how the calling convention at the source level changes.

| After defining the type, without a typedef | C11 | C++17 |
| --- | --- | --- |
| Declaration | `struct Point p;` | `Point p;` |
| One way to sum the fields | `sum(&p)` | `p.sum()` |
| Default member access | No access specifiers | `public` |
| Inheritance | Unavailable | `struct Pixel : Point {};` |

## C11: a tag, a typedef and a function pointer

Save as `point.c`. C keeps struct tags and ordinary identifiers in separate name spaces. The typedef adds an ordinary name for the same type, so we can drop `struct` in later declarations.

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

This prints `7`. The pointer `operation` can also be stored as a field in a C struct. It still points to a separate function, so the caller supplies `&p` explicitly. A field cannot itself have function type.

## C++17: initialization, methods and public inheritance

Save as `point.cpp`. Each object can call `sum()` on its own coordinates. The trailing `const` lets us call it on the constant origin. The first pair of inner braces initializes the base subobject and `255` initializes `color`.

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

This also prints `7`. The missing `y` in `axis{3}` uses its default member initializer. In C++17 these two types are aggregates, even with a non-virtual member function. Adding a private data member to `Point` would make `Point` cease to be an aggregate. See [initialization and assignment](https://light-city.github.io/stories_things/cpp-things/cpp-iv-initialization/index.md).

## When does C++ still need the `struct` keyword?

Save as `lookup.cpp`. The function hides the type in ordinary name lookup. The elaborated type specifier `struct Record` asks for a type, while `Record()` in the initializer calls the function.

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

The program prints `9`. Replace `struct Record row` with `Record row` and compile again. The declaration now fails. In C, a tag and a function can also share a spelling, but adding a typedef with the function’s name would collide in the ordinary identifier name space.

### Which declaration belongs in your interface?

For a shared C header, keep the record compatible with C and pass a pointer to a separate function. For a C++ interface, compare [struct and class](https://light-city.github.io/stories_things/cpp-things/struct-vs-class/index.md) when deciding which members to expose. Check [sizeof and padding](https://light-city.github.io/stories_things/cpp-things/sizeof/index.md) before making assumptions about memory layout.

- [C · struct](https://en.cppreference.com/w/c/language/struct) · [C++ · elaborated type specifiers](https://en.cppreference.com/w/cpp/language/elaborated_type_specifier) · [C++ · aggregate initialization](https://en.cppreference.com/w/cpp/language/aggregate_initialization)
- CPlusPlusThings · [struct_func.c](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.c) · [struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.cpp) · [ext_struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/ext_struct_func.cpp) · [struct_func_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func_func.cpp)

## About the author

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
