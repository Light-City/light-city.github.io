# ¿Qué cambia al usar `struct` en C y C++?

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-things/struct/) · 2026-12-20

Si solo defines `struct Point { int x, y; };`, en C declaras `struct Point p;` y en C++ también puedes escribir `Point p;`. Una estructura de C++ admite métodos, constructores y clases base.

| Sin typedef | C11 | C++17 |
| --- | --- | --- |
| Declaración | `struct Point p;` | `Point p;` |
| Suma de coordenadas | `sum(&p)` | `p.sum()` |
| Acceso predeterminado | Sin especificadores de acceso | `public` |
| Herencia | No disponible | `struct Pixel : Point {};` |

## C11 con una etiqueta, typedef y un puntero a función

Guarda el ejemplo en `point.c`. En C las etiquetas de estructura y los identificadores ordinarios tienen espacios de nombres distintos. El typedef añade un alias para el mismo tipo y permite omitir `struct`.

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

Imprime `7`. El puntero `operation` también podría ser un campo de la estructura. Apunta a una función independiente que recibe `&p` explícitamente. Un campo no puede tener tipo función.

## Inicialización de agregados y herencia en C++17

Guarda el código en `point.cpp`. El `const` al final de `sum()` permite llamar al método en un objeto constante. Las llaves interiores inicializan la parte base y `255` inicializa `color`.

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

También imprime `7`. En `axis{3}`, `y` usa su inicializador predeterminado. Ambos tipos son agregados en C++17. Añadir un dato privado a `Point` impediría que fuese un agregado. Consulta [inicialización y asignación](https://light-city.github.io/stories_things/es/cpp-things/cpp-iv-initialization/index.md).

## ¿Cuándo necesita C++ la palabra `struct`?

Guarda el ejemplo en `lookup.cpp`. La función oculta el tipo en la búsqueda ordinaria. `struct Record` busca un tipo y `Record()` en el inicializador llama a la función.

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

Imprime `9`. Cambia `struct Record row` por `Record row` y fallará la compilación. En C una etiqueta y una función pueden compartir nombre, pero un typedef con ese nombre entraría en conflicto con la función.

### Cómo diseñar la interfaz

En una cabecera compartida con C, usa una estructura compatible y pasa un puntero a una función. En C++ compara [struct y class](https://light-city.github.io/stories_things/es/cpp-things/struct-vs-class/index.md) y comprueba [sizeof y el relleno](https://light-city.github.io/stories_things/es/cpp-things/sizeof/index.md) antes de estimar el tamaño.

- [C · struct](https://en.cppreference.com/w/c/language/struct) · [C++ · elaborated type specifiers](https://en.cppreference.com/w/cpp/language/elaborated_type_specifier) · [C++ · aggregate initialization](https://en.cppreference.com/w/cpp/language/aggregate_initialization)
- CPlusPlusThings · [struct_func.c](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.c) · [struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.cpp) · [ext_struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/ext_struct_func.cpp) · [struct_func_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func_func.cpp)

## Sobre el autor

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
