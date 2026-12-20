# Macros y compilación condicional en C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-things/macro/) · 2026-12-20

Aunque `VERSION` valga `7`, `RAW_STR(VERSION)` produce `"VERSION"`. El preprocesador conserva los tokens originales de los argumentos junto a `#` o `##` en ese paso. Una macro exterior permite expandir el argumento primero.

| Sintaxis | Efecto | Ejemplo |
| --- | --- | --- |
| `#x` | Convierte los tokens en un literal de cadena | `RAW_STR(VERSION)` → `"VERSION"` |
| `a ## b` | Une dos tokens en uno | `CAT(api_, VERSION)` → `api_7` |
| `\` | Continúa una directiva en otra línea | `do { … } while (0)` |

## Ver la expansión con `-E`

Guarda el código como `expand.cpp`. El primer comando ejecuta solo el preprocesador de GCC o Clang y oculta los marcadores de línea con `-P`. El segundo comprueba que existen dos variables distintas.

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

Estas son las primeras declaraciones tras el preprocesamiento. El programa termina con código 0 sin imprimir nada.

```cpp
const char* raw = "VERSION";
const char* value = "7";
const char* spaces = "a + b";
int api_VERSION = 1;
int api_7 = 2;
```

### Conversión a cadena con `#`

`RAW_STR` conserva la escritura del argumento. En `STR(VERSION)`, el nivel exterior expande `VERSION` a `7` y pasa `RAW_STR(7)` al siguiente paso. Se eliminan los espacios de los extremos y se reducen a uno los espacios entre tokens. Se conservan los que hay dentro de un literal de cadena.

### Concatenación con `##`

`RAW_CAT(api_, VERSION)` forma `api_VERSION`. Con `CAT` se obtiene `RAW_CAT(api_, 7)` y luego `api_7`. El resultado puede declarar una variable nueva o identificar una macro que se expandirá al volver a examinar los tokens. Debe ser un único token de preprocesamiento válido. `x` y `+` no se pueden unir así.

### Continuar una línea

Pon `\` justo antes del salto de línea. El preprocesador elimina ambos caracteres antes de leer la directiva. Conserva un espacio donde necesites separar tokens.

## ¿Por qué usar `do { … } while (0)`?

Queremos que `TRACE(++count);` funcione como una sola sentencia entre `if` y `else`. Guarda el ejemplo como `trace.cpp` y ejecuta `c++ -std=c++17 trace.cpp -o trace && ./trace`.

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

Se imprime `++count = 5`. La primera aparición se convierte en texto y solo la segunda llamada a `printf` incrementa el contador. El argumento es de tipo `int` para coincidir con `%d`.

### ¿Bastan las llaves?

Si se expanden dos sentencias sueltas, la segunda queda fuera del `if`. Con llaves, el punto y coma de la llamada introduce una sentencia vacía antes de `else`. El bucle se ejecuta una vez y usa ese punto y coma. Omítelo al final de la definición.

### Control de flujo y limpieza

`break` sale del bucle de la macro y `continue` pasa a su condición falsa. Ninguno controla directamente un bucle exterior. Para liberar recursos, usa [RAII](https://light-city.github.io/stories_things/es/cpp-idioms/raii/index.md).

### Al desactivar el registro

Con `#define TRACE(x) do {} while (0)` el argumento nunca se evalúa y `count` permanece en 4. Si necesitas el incremento, escribe `++count;` fuera de la macro.

### Evaluación múltiple y ámbito

Los paréntesis de `#define SQUARE(x) ((x) * (x))` resuelven la precedencia, pero pasar `i++` produce modificaciones sin secuenciar. Para cálculos, usa una [función inline](https://light-city.github.io/stories_things/es/cpp-things/inline/index.md). Una variable local del bloque aún puede ocultar un nombre del argumento.

## `#if` frente a `#ifdef` con valor cero

Guarda `flag.cpp` y prueba sin definición, con 0 y con 1. `#ifdef` comprueba la existencia del nombre. La segunda condición comprueba también el valor.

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

| Opción | `#ifdef FEATURE` | `#if defined(FEATURE) && FEATURE` | Líneas impresas |
| --- | --- | --- | --- |
| Sin opción | ✗ | ✗ | Sin salida |
| `-DFEATURE=0` | ✓ | ✗ | `defined` |
| `-DFEATURE=1` | ✓ | ✓ | `defined` → `enabled` |

Define la opción con un número. Si usas solo `#define FEATURE`, falta un operando en la segunda condición. Consulta las [opciones de GCC](https://light-city.github.io/stories_things/es/cpp-tools/gcc-flags-guide/index.md) y el caso de [assert y NDEBUG](https://light-city.github.io/stories_things/es/cpp-things/assert/index.md).

## Referencias y código

- [GCC · Stringizing](https://gcc.gnu.org/onlinedocs/cpp/Stringizing.html) · [Concatenation](https://gcc.gnu.org/onlinedocs/cpp/Concatenation.html) · [Swallowing the Semicolon](https://gcc.gnu.org/onlinedocs/cpp/Swallowing-the-Semicolon.html)
- CPlusPlusThings · [sig_examp.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/sig_examp.cpp) · [do_while.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/do_while.cpp)
- [do … while (0) · cnblogs](https://www.cnblogs.com/lizhenghn/p/3674430.html)

## Sobre el autor

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
