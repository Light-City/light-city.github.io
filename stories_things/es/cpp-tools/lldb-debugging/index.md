# Depurar programas C++ con LLDB

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-tools/lldb-debugging/) · 2026-10-12

Este artículo explicará cómo usar el depurador LLDB para depurar un programa C++ sencillo. Nuestro código de ejemplo se llama `test.cpp`.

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

## Compilación

En primer lugar, debemos compilar el código con el flag `-g` para habilitar la información de depuración adicional.

```sh
clang++ -g test.cpp -o test
```

## Iniciar la depuración

A continuación, adjuntamos el depurador.

```sh
lldb test
```

## Breakpoints

Fijamos el breakpoint en la función `main()`.

```sh
(lldb) b main
```

Salida:

Breakpoint 1: where = test`main + 19 at test.cpp:10:14, address = 0x0000000100003be3

## Ejecución

Después, iniciamos el proceso.

```sh
(lldb) run
```

Salida:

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

## Ver los breakpoints

Ahora ya nos hemos detenido al principio de la función `main()`. Podemos fijar breakpoints en líneas concretas.

```sh
(lldb) b 16
```

Salida: Breakpoint 2: where = test`main + 76 at test.cpp:16:16, address = 0x0000000100003c1c

Para listar los breakpoints configurados actualmente, usa el siguiente comando.

```sh
(lldb) breakpoint list
```

Salida:

```
(lldb) breakpoint list
Current breakpoints:
1: name = 'main', locations = 1, resolved = 1, hit count = 1
  1.1: where = test`main + 19 at test.cpp:10:14, address = 0x0000000100003be3, resolved, hit count = 1 

2: file = '/Users/zhangxing/test.cpp', line = 16, exact_match = 0, locations = 1, resolved = 1, hit count = 0
  2.1: where = test`main + 76 at test.cpp:16:16, address = 0x0000000100003c1c, resolved, hit count = 0 
```

## Continuar la ejecución del programa

Podemos continuar la ejecución del programa hasta el siguiente breakpoint.

```sh
(lldb) c
```

Salida:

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

## Imprimir variables

Para obtener el valor de las variables locales actuales, puedes usar el siguiente comando:

```sh
(lldb) p myStruct
```

Salida:

```
(MyStruct) $0 = (myInt = 42, myString = "Hello, world!")
```

## Watchpoints

Para vigilar los cambios de valor de una variable concreta, podemos usar watchpoints.

```sh
(lldb) watch set variable sum
```

Salida:

```cpp
Watchpoint created: Watchpoint 1: addr = 0x7ffeefbff1e8 size = 4 state = enabled type = w
    declare @ '/Users/zhangxing/test.cpp:14'
    watchpoint spec = 'sum'
    new value: 0
```

Tras ejecutar next, verás el cambio del watchpoint.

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

Si quieres detener la ejecución según una condición, puedes fijar una condición de parada.

```sh
(lldb) watch modify -c '(sum > 5)'
```

Salida:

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

Al terminar la depuración, puedes continuar la ejecución del programa.

```sh
(lldb) c
```

Para más información, consulta la documentación de LLDB:

- [Guía comparativa de LLDB y GDB](https://lldb.llvm.org/lldb-gdb.html)
- [Tutorial de LLDB](https://lldb.llvm.org/tutorial.html)

---

Con estos pasos podrás depurar tus programas C++ con LLDB con soltura, localizar errores y resolver problemas.
