# Чем отличается `struct` в C и C++?

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-things/struct/) · 2026-12-20

Если определено только `struct Point { int x, y; };`, в C объект объявляют как `struct Point p;`. В C++ также допустимо `Point p;`. У структуры C++ могут быть методы, конструкторы и базовые классы.

| Без typedef | C11 | C++17 |
| --- | --- | --- |
| Объявление | `struct Point p;` | `Point p;` |
| Сумма координат | `sum(&p)` | `p.sum()` |
| Доступ по умолчанию | Нет спецификаторов доступа | `public` |
| Наследование | Нет | `struct Pixel : Point {};` |

## Тег структуры, typedef и указатель на функцию в C11

Сохраните код в `point.c`. В C теги структур и обычные идентификаторы принадлежат разным пространствам имён. Через typedef можно дать тому же типу псевдоним и дальше опускать `struct`.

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

Вывод — `7`. Указатель `operation` можно хранить в поле структуры. Он указывает на отдельную функцию, которой явно передаётся `&p`. Само поле не может иметь тип функции.

## Инициализация агрегатов и наследование в C++17

Сохраните код в `point.cpp`. Благодаря `const` после `sum()` метод можно вызвать у константного объекта. Внутренние фигурные скобки инициализируют базовый подобъект, а `255` задаёт `color`.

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

Результат тоже `7`. В `axis{3}` используется инициализатор поля `y` по умолчанию. Оба типа являются агрегатами в C++17. Если добавить в `Point` закрытое поле, он перестанет быть агрегатом. См. [инициализацию и присваивание](https://light-city.github.io/stories_things/ru/cpp-things/cpp-iv-initialization/index.md).

## Когда в C++ нужно указывать `struct`?

Сохраните код в `lookup.cpp`. При обычном поиске функция скрывает имя типа. Запись `struct Record` ищет тип, а `Record()` в инициализаторе вызывает функцию.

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

Программа выводит `9`. Замените `struct Record row` на `Record row` и получите ошибку компиляции. В C тег и функция могут называться одинаково, но псевдоним typedef с тем же именем вызовет конфликт с функцией.

### Как выбрать интерфейс

Для общего с C заголовка сохраните совместимость структуры и передавайте указатель отдельной функции. В C++ сравните [struct и class](https://light-city.github.io/stories_things/ru/cpp-things/struct-vs-class/index.md) и проверьте [sizeof и выравнивание](https://light-city.github.io/stories_things/ru/cpp-things/sizeof/index.md).

- [C · struct](https://en.cppreference.com/w/c/language/struct) · [C++ · elaborated type specifiers](https://en.cppreference.com/w/cpp/language/elaborated_type_specifier) · [C++ · aggregate initialization](https://en.cppreference.com/w/cpp/language/aggregate_initialization)
- CPlusPlusThings · [struct_func.c](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.c) · [struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.cpp) · [ext_struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/ext_struct_func.cpp) · [struct_func_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func_func.cpp)

## Об авторе

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
