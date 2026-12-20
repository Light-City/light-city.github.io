# O que muda entre `struct` em C e em C++?

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/cpp-things/struct/) · 2026-12-20

Se você definir apenas `struct Point { int x, y; };`, em C a declaração é `struct Point p;`. Em C++ também vale `Point p;`. Uma estrutura em C++ pode ter métodos, construtores e classes base.

| Sem typedef | C11 | C++17 |
| --- | --- | --- |
| Declaração | `struct Point p;` | `Point p;` |
| Soma das coordenadas | `sum(&p)` | `p.sum()` |
| Acesso padrão | Sem especificadores de acesso | `public` |
| Herança | Indisponível | `struct Pixel : Point {};` |

## C11 com tag, typedef e ponteiro de função

Salve como `point.c`. Em C, as tags das estruturas e os identificadores comuns ocupam espaços de nomes distintos. O typedef cria um apelido para o mesmo tipo e permite omitir `struct`.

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

A saída é `7`. O ponteiro `operation` também poderia ser um campo da estrutura. Ele aponta para uma função independente que recebe `&p` explicitamente. O próprio campo não pode ter tipo de função.

## Inicialização de agregados e herança em C++17

Salve como `point.cpp`. O `const` no fim de `sum()` permite chamar o método em um objeto constante. As chaves internas inicializam a parte da classe base e `255` inicializa `color`.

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

A saída também é `7`. Em `axis{3}`, `y` usa seu inicializador padrão. Ambos os tipos são agregados em C++17. Adicionar um membro de dados privado a `Point` mudaria isso. Veja [inicialização e atribuição](https://light-city.github.io/stories_things/pt/cpp-things/cpp-iv-initialization/index.md).

## Quando C++ ainda exige `struct`?

Salve como `lookup.cpp`. A função oculta o tipo na busca comum. `struct Record` procura um tipo e `Record()` no inicializador chama a função.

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

O programa imprime `9`. Troque `struct Record row` por `Record row` e a compilação falhará. Em C, uma tag e uma função podem ter o mesmo nome, mas um typedef com esse nome entraria em conflito com a função.

### Como escolher uma interface

Em um cabeçalho compartilhado com C, mantenha a estrutura compatível e passe um ponteiro a uma função separada. Em C++ compare [struct e class](https://light-city.github.io/stories_things/pt/cpp-things/struct-vs-class/index.md) e verifique [sizeof e o alinhamento](https://light-city.github.io/stories_things/pt/cpp-things/sizeof/index.md) antes de estimar o tamanho.

- [C · struct](https://en.cppreference.com/w/c/language/struct) · [C++ · elaborated type specifiers](https://en.cppreference.com/w/cpp/language/elaborated_type_specifier) · [C++ · aggregate initialization](https://en.cppreference.com/w/cpp/language/aggregate_initialization)
- CPlusPlusThings · [struct_func.c](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.c) · [struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.cpp) · [ext_struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/ext_struct_func.cpp) · [struct_func_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func_func.cpp)

## Sobre o autor

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
