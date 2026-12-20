# Макросы и условная компиляция в C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-things/macro/) · 2026-12-20

Даже если `VERSION` определён как `7`, вызов `RAW_STR(VERSION)` даёт `"VERSION"`. На этом шаге аргумент рядом с `#` или `##` сохраняет исходные токены. Чтобы сначала раскрыть его значение, добавьте внешний макрос.

| Синтаксис | Действие | Пример |
| --- | --- | --- |
| `#x` | Превращает токены в строковый литерал | `RAW_STR(VERSION)` → `"VERSION"` |
| `a ## b` | Склеивает два токена в один | `CAT(api_, VERSION)` → `api_7` |
| `\` | Продолжает директиву на следующей строке | `do { … } while (0)` |

## Как увидеть раскрытие с помощью `-E`

Сохраните код в `expand.cpp`. Первая команда запускает только препроцессор GCC или Clang. Ключ `-P` убирает маркеры строк. Вторая команда проверяет, что объявлены две разные переменные.

```cpp
#define VERSION 7
#define RAW_STR(x) #x
#define STR(x) RAW_STR(x)
#define RAW_CAT(a, b) a ## b
#define CAT(a, b) RAW_CAT(a, b)

const char* raw = RAW_STR(VERSION);
const char* value = STR(VERSION);
const char* spaces = RAW_STR(  a   +    b  );
int RAW_CAT(api_, VERSION) = 1;
int CAT(api_, VERSION) = 2;

int main() {
    return api_VERSION + api_7 == 3 ? 0 : 1;
}
```

```sh
c++ -std=c++17 -E -P expand.cpp
c++ -std=c++17 expand.cpp -o expand && ./expand
```

После обработки первые пять объявлений выглядят так. Программа ничего не печатает и завершается с кодом 0.

```cpp
const char* raw = "VERSION";
const char* value = "7";
const char* spaces = "a + b";
int api_VERSION = 1;
int api_7 = 2;
```

### Преобразование в строку с помощью `#`

`RAW_STR` сохраняет написание аргумента. В `STR(VERSION)` внешний макрос раскрывает `VERSION` в `7`, затем обрабатывается `RAW_STR(7)`. Пробелы по краям исчезают, а между токенами остаётся по одному пробелу. Пробелы внутри строкового литерала сохраняются.

### Склейка токенов с помощью `##`

`RAW_CAT(api_, VERSION)` даёт `api_VERSION`. Вариант с `CAT` сначала даёт `RAW_CAT(api_, 7)`, затем `api_7`. Полученное имя может объявлять новую переменную или обозначать макрос, который раскроется при повторном просмотре. Результат должен быть одним допустимым токеном препроцессора. Склеить `x` и `+` не получится.

### Перенос директивы

Поставьте `\` непосредственно перед переводом строки. Препроцессор удалит оба символа до разбора директивы. Оставьте пробел там, где требуется разделить токены.

## Зачем нужна обёртка `do { … } while (0)`?

Вызов `TRACE(++count);` должен работать как один оператор между `if` и `else`. Сохраните пример в `trace.cpp` и выполните `c++ -std=c++17 trace.cpp -o trace && ./trace`.

```cpp
#include <cstdio>

#define TRACE(x) do {                   \
    std::printf("%s = ", #x);           \
    std::printf("%d\n", (x));           \
} while (0)

int main() {
    int count = 4;
    if (count > 0)
        TRACE(++count);
    else
        std::puts("empty");
    return count == 5 ? 0 : 1;
}
```

Вывод — `++count = 5`. Первое вхождение становится строкой, и только второй вызов `printf` увеличивает счётчик. Формату `%d` соответствует аргумент типа `int`.

### Почему фигурных скобок недостаточно?

Если раскрыть два отдельных оператора, второй окажется вне `if`. Если обернуть их в скобки, точка с запятой после вызова создаст пустой оператор перед `else`. Цикл выполняется один раз и завершается этой точкой с запятой. В определении её не ставят.

### Управление потоком и освобождение ресурсов

`break` завершит цикл макроса, а `continue` перейдёт к его ложному условию. Управлять внешним циклом так нельзя. Для освобождения ресурсов используйте [RAII](https://light-city.github.io/stories_things/ru/cpp-idioms/raii/index.md).

### Если отключить журналирование

При `#define TRACE(x) do {} while (0)` аргумент не вычисляется и `count` остаётся равным 4. Если увеличение необходимо, вынесите `++count;` за пределы макроса.

### Повторное вычисление и область видимости

Скобки в `#define SQUARE(x) ((x) * (x))` исправляют приоритет операций, но аргумент `i++` приводит к неупорядоченным изменениям. Для вычислений лучше подходит [inline-функция](https://light-city.github.io/stories_things/ru/cpp-things/inline/index.md). Локальная переменная в блоке всё ещё может скрыть имя из аргумента.

## `#if` и `#ifdef` при нулевом значении

Сохраните код в `flag.cpp` и попробуйте три варианта: без определения, с 0 и с 1. `#ifdef` проверяет наличие определения, а второе условие учитывает и значение.

```cpp
#include <cstdio>

int main() {
#ifdef FEATURE
    std::puts("defined");
#endif
#if defined(FEATURE) && FEATURE
    std::puts("enabled");
#endif
}
```

```sh
c++ -std=c++17 flag.cpp -o flag && ./flag
c++ -std=c++17 -DFEATURE=0 flag.cpp -o flag && ./flag
c++ -std=c++17 -DFEATURE=1 flag.cpp -o flag && ./flag
```

| Ключ | `#ifdef FEATURE` | `#if defined(FEATURE) && FEATURE` | Строки вывода |
| --- | --- | --- | --- |
| Без ключа | ✗ | ✗ | Нет вывода |
| `-DFEATURE=0` | ✓ | ✗ | `defined` |
| `-DFEATURE=1` | ✓ | ✓ | `defined` → `enabled` |

Используйте числовые флаги. При пустом определении `#define FEATURE` во втором условии не хватает операнда. См. также [ключи GCC](https://light-city.github.io/stories_things/ru/cpp-tools/gcc-flags-guide/index.md) и [assert и NDEBUG](https://light-city.github.io/stories_things/ru/cpp-things/assert/index.md).

## Ссылки и исходный код

- [GCC · Stringizing](https://gcc.gnu.org/onlinedocs/cpp/Stringizing.html) · [Concatenation](https://gcc.gnu.org/onlinedocs/cpp/Concatenation.html) · [Swallowing the Semicolon](https://gcc.gnu.org/onlinedocs/cpp/Swallowing-the-Semicolon.html)
- CPlusPlusThings · [sig_examp.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/sig_examp.cpp) · [do_while.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/do_while.cpp)
- [do … while (0) · cnblogs](https://www.cnblogs.com/lizhenghn/p/3674430.html)

## Об авторе

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
