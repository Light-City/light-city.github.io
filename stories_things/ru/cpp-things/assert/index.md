# C++ утверждения assert

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-things/assert/) · 2026-10-12

## Об авторе:

Личный официальный аккаунт:

![](https://raw.githubusercontent.com/Light-City/CPlusPlusThings/master/img/wechat.jpg)



## 1.Первый пример с утверждением

Утверждение (assertion) — **это макрос, а не функция**.

Прототип макроса assert определён в <assert.h> (C) и <cassert> (C++). Его роль такова: если его условие возвращает ошибку, выполнение программы прекращается.

Отключить assert можно, определив `NDEBUG`, **но это нужно сделать в начале исходного кода, до include <assert.h>.**

```c
void assert(int expression);
```

> Пример кода: [assert.c](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/assert/assert.c)
```c
#include <stdio.h> 
#include <assert.h> 

int main() 
{ 
    int x = 7; 

    /*  Some big code in between and let's say x  
    is accidentally changed to 9  */
    x = 9; 

    // Programmer assumes x to be 7 in rest of the code 
    assert(x==7); 

    /* Rest of the code */

    return 0; 
} 
```
Вывод:
```c
assert: assert.c:13: main: Assertion 'x==7' failed.
```
Как видно, в выводе указываются файл исходного кода, номер строки и место ошибки!

## 2.Утверждения и обычная обработка ошибок

+ Утверждения в основном используются для проверки логически невозможных ситуаций.

>Например, их можно применять для проверки состояния, которое код ожидает до начала выполнения, или для проверки состояния после завершения работы. В отличие от обычной обработки ошибок, утверждения обычно отключаются в релизной сборке.

+ Чтобы игнорировать утверждения, добавьте в начало кода:
```c++
#define NDEBUG          // 加上这行，则 assert 不可用
```

> Пример кода: [ignore_assert.c](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/assert/ignore_assert.c)
