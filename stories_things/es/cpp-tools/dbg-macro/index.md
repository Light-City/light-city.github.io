# dbg-macro, macro de depuración para C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-tools/dbg-macro/) · 2026-10-12

Escribir logs es una forma indispensable de depurar en el desarrollo con C++. dbg-macro, inspirado en el `dbg` del lenguaje Rust, ofrece funciones macro mejores que `printf` y `std::cout`. Sus principales características son:

- Salida coloreada y atractiva (cuando la salida no es un terminal interactivo, los colores se deshabilitan automáticamente)
- Compatible con C++11 y header-only
- Admite la salida de tipos básicos y de tipos de contenedores STL
- Puede imprimir el nombre del archivo, el número de línea, el nombre de la función y la expresión original

Por ejemplo, el siguiente código:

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

El efecto es el siguiente:

![](https://camo.githubusercontent.com/3cde47c8db560b3ed42763f2ef306d78d4b19087/68747470733a2f2f692e696d6775722e636f6d2f4e4845596b39412e706e67)

## Instalación

```bash
git clone https://github.com/sharkdp/dbg-macro
sudo ln -s $(readlink -f dbg-macro/dbg.h) /usr/include/dbg.h
```

De este modo, ya podrás usar `dbg.h` en cualquier parte.

### En Arch Linux

```bash
yay -S dbg-macro
```

### Usando vcpkg

```bash
vcpkg install dbg-macro
```

Para más contenido, consulta la [documentación oficial](https://github.com/sharkdp/dbg-macro).
