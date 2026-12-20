# Отладочный макрос dbg-macro для C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-tools/dbg-macro/) · 2026-10-12

Логирование — неотъемлемый способ отладки в разработке на C++; dbg-macro вдохновлён `dbg` из языка Rust и предоставляет макро-функции лучше, чем `printf` и `std::cout`. Основные особенности:

- красивый цветной вывод (если вывод идёт не в интерактивный терминал, цвета автоматически отключаются)
- совместимость с C++11 и header-only
- поддержка вывода базовых типов и типов контейнеров STL
- может выводить имя файла, номер строки, имя функции и исходное выражение

Например, следующий код:

```cpp
#include <vector>
#include <dbg.h>

// You can use "dbg(..)" in expressions:
int factorial(int n) {
  if (dbg(n <= 1)) {
    return dbg(1);
  } else {
    return dbg(n * factorial(n - 1));
  }
}

int main() {
  std::string message = "hello";
  dbg(message);  // [example.cpp:15 (main)] message = "hello" (std::string)

  const int a = 2;
  const int b = dbg(3 * a) + 1;  // [example.cpp:18 (main)] 3 * a = 6 (int)

  std::vector<int> numbers{b, 13, 42};
  dbg(numbers);  // [example.cpp:21 (main)] numbers = {7, 13, 42} (size: 3) (std::vector<int>)

  dbg("this line is executed");  // [example.cpp:23 (main)] this line is executed

  factorial(4);

  return 0;
}
```
Эффект такой:

![](https://camo.githubusercontent.com/3cde47c8db560b3ed42763f2ef306d78d4b19087/68747470733a2f2f692e696d6775722e636f6d2f4e4845596b39412e706e67)

## Установка

```bash
git clone https://github.com/sharkdp/dbg-macro
sudo ln -s $(readlink -f dbg-macro/dbg.h) /usr/include/dbg.h
```
Теперь вы можете использовать `dbg.h` где угодно.

### На Arch Linux

```bash
yay -S dbg-macro
```
### Использование vcpkg

```bash
vcpkg install dbg-macro
```
Подробнее см. в [официальной документации](https://github.com/sharkdp/dbg-macro).
