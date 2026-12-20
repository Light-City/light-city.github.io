# Отладка программ на C++ с помощью LLDB

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-tools/lldb-debugging/) · 2026-10-12

В этой статье рассказывается, как отладить простую программу на C++ с помощью отладчика LLDB. Наш пример кода называется `test.cpp`.

```cpp
#include <iostream>
#include <string>

struct MyStruct {
    int myInt;
    std::string myString;
};

int main() {
    MyStruct myStruct;
    myStruct.myInt = 42;
    myStruct.myString = "Hello, world!";

    int sum = 0;
    for (int i = 1; i <= 5; ++i) {
        sum += i;
    }

    return 0;
}
```
## Компиляция

Прежде всего скомпилируем код с флагом `-g`, чтобы включить дополнительную отладочную информацию.

```sh
clang++ -g test.cpp -o test
```
## Начало отладки

Затем подключаем отладчик.

```sh
lldb test
```
## Точка останова

Поставим точку останова на функции `main()`.

```sh
(lldb) b main
```
Вывод:

Breakpoint 1: where = test`main + 19 at test.cpp:10:14, address = 0x0000000100003be3

## Запуск

Затем запускаем процесс.

```sh
(lldb) run
```
Вывод:

```cpp
Process 11333 launched: '/Users/light/test' (x86_64)
Process 11333 stopped
* thread #1, queue = 'com.apple.main-thread', stop reason = breakpoint 1.1
    frame #0: 0x0000000100003be3 test`main at test.cpp:10:14
   7   	};
   8   	
   9   	int main() {
-> 10  	    MyStruct myStruct;
   11  	    myStruct.myInt = 42;
   12  	    myStruct.myString = "Hello, world!";
   13  
```
## Просмотр точек останова

Теперь мы остановились в начале функции `main()`. Можно поставить точку останова на конкретной строке.

```sh
(lldb) b 16
```
Вывод: Breakpoint 2: where = test`main + 76 at test.cpp:16:16, address = 0x0000000100003c1c

Чтобы вывести список текущих точек останова, используйте следующую команду.

```sh
(lldb) breakpoint list
```
Вывод:

```
(lldb) breakpoint list
Current breakpoints:
1: name = 'main', locations = 1, resolved = 1, hit count = 1
  1.1: where = test`main + 19 at test.cpp:10:14, address = 0x0000000100003be3, resolved, hit count = 1 

2: file = '/Users/zhangxing/test.cpp', line = 16, exact_match = 0, locations = 1, resolved = 1, hit count = 0
  2.1: where = test`main + 76 at test.cpp:16:16, address = 0x0000000100003c1c, resolved, hit count = 0 
```
## Продолжение выполнения программы

Мы можем продолжить выполнение программы до следующей точки останова.

```sh
(lldb) c
```
Вывод:

```
Process 11823 resuming
Process 11823 stopped
* thread #1, queue = 'com.apple.main-thread', stop reason = breakpoint 2.1
    frame #0: 0x0000000100003c1c test`main at test.cpp:16:16
   13  	
   14  	    int sum = 0;
   15  	    for (int i = 1; i <= 5; ++i) {
-> 16  	        sum += i;
   17  	    }
   18  	
   19  	    return 0;
```
## Печать переменных

Чтобы получить значения текущих локальных переменных, можно использовать следующую команду:

```sh
(lldb) p myStruct
```
Вывод:

```
(MyStruct) $0 = (myInt = 42, myString = "Hello, world!")
```
## Точки наблюдения

Чтобы отслеживать изменение значения конкретной переменной, можно использовать точки наблюдения.

```sh
(lldb) watch set variable sum
```
Вывод:

```cpp
Watchpoint created: Watchpoint 1: addr = 0x7ffeefbff1e8 size = 4 state = enabled type = w
    declare @ '/Users/zhangxing/test.cpp:14'
    watchpoint spec = 'sum'
    new value: 0
```
После next вы увидите изменение Watchpoint.

```cpp
(lldb) n

Watchpoint 1 hit:
old value: 3
new value: 6
Process 11823 stopped
* thread #1, queue = 'com.apple.main-thread', stop reason = watchpoint 1
    frame #0: 0x0000000100003c25 test`main at test.cpp:15:29
   12  	    myStruct.myString = "Hello, world!";
   13  	
   14  	    int sum = 0;
-> 15  	    for (int i = 1; i <= 5; ++i) {
   16  	        sum += i;
   17  	    }
   18  	

```
Если хочется останавливать выполнение по условию, можно задать условие остановки.

```sh
(lldb) watch modify -c '(sum > 5)'
```
Вывод:

```cpp
Watchpoint 1 hit:
new value: 6
Process 12848 stopped
* thread #1, queue = 'com.apple.main-thread', stop reason = watchpoint 1
    frame #0: 0x0000000100003c25 test`main at test.cpp:15:29
   12  	    myStruct.myString = "Hello, world!";
   13  	
   14  	    int sum = 0;
-> 15  	    for (int i = 1; i <= 5; ++i) {
   16  	        sum += i;
   17  	    }
   18  	
```
Завершив отладку, можно продолжить выполнение программы.

```sh
(lldb) c
```
Для дополнительной информации обратитесь к документации LLDB:

- [Руководство по соответствию команд LLDB и GDB](https://lldb.llvm.org/lldb-gdb.html)
- [Учебник по LLDB](https://lldb.llvm.org/tutorial.html)

---

С помощью этих шагов вы легко сможете отлаживать свои программы на C++ с помощью LLDB, находить ошибки и решать проблемы.
