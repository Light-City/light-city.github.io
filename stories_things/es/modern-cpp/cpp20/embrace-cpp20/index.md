# Guía de las novedades de C++20

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/modern-cpp/cpp20/embrace-cpp20/) · 2026-10-12

En artículos anteriores he ido escribiendo, de forma dispersa, sobre algunas características importantes de C++20, por ejemplo:



En esta entrega voy a listar brevemente algunas características bastante importantes como referencia, y a explicar por qué conviene aprender C++20 y qué beneficios puede aportar a tu código.

**C++20** es el nombre de la revisión del estándar ISO/IEC del lenguaje de programación C++ posterior a C++17. C++ es un lenguaje de propósito general y alto rendimiento, ampliamente usado en todo tipo de dominios de aplicación, incluidos sistemas operativos, navegadores y muchos otros tipos de software.

C++20 introduce numerosas características y mejoras nuevas, pensadas para hacer C++ más expresivo, eficiente y fácil de usar. Algunas de las características más importantes de C++20 incluyen:

- **Conceptos (Concepts)**: hacen que la programación con plantillas sea más intuitiva, fiable y fácil de usar. Gracias a los conceptos podemos escribir código más expresivo y legible, con mejor comprobación de errores en tiempo de compilación y una deducción automática más precisa.
- **Corrutinas (Coroutines)**: una forma de escribir código asíncrono con estilo síncrono, que facilita la escritura de código capaz de suspenderse y reanudarse sin bloquear todo el programa.
- **Módulos (Modules)**: una nueva forma de organizar y reutilizar código, que simplifica la construcción y distribución de proyectos de software grandes.
- **Ranges (rangos)**: introduce la biblioteca de rangos (una extensión y generalización de las bibliotecas de algoritmos e iteradores), que ofrece una forma más intuitiva, concisa y rica de procesar y manipular colecciones de datos.
- **Operador nave espacial (Spaceship operator)**: un nuevo operador para la comparación de tres vías de objetos, que facilita escribir código de comparación y ordenación de estructuras de datos complejas.
- **constexpr lambdas**: la capacidad de usar lambdas como funciones constexpr, lo que permite emplear expresiones lambda en más contextos, incluidas las expresiones constantes y los parámetros de plantilla.
- **Inicializadores designados (Designated initializers)**: una sintaxis más expresiva para inicializar structs y arrays, que facilita especificar los valores de cada uno de los miembros de un struct o de un array.

C++20 también incluye muchas otras mejoras y cambios, como facilidades de biblioteca adicionales, mejoras de rendimiento y un mejor soporte del hardware y las plataformas modernas. En conjunto, C++20 representa un gran paso adelante para el lenguaje C++ y se espera que tenga un impacto importante en el uso y el desarrollo futuros de C++.

## Ventajas de C++20

C++20 introduce numerosas características y mejoras nuevas, pensadas para aumentar la productividad y la expresividad del código C++. Algunas ventajas de C++20 incluyen:

- **Mejoras de rendimiento:** C++20 incluye muchos cambios y mejoras orientados a aumentar el rendimiento del código C++. Por ejemplo, C++20 introduce la biblioteca `std::format`, que proporciona una alternativa de alto rendimiento a `printf` y `sprintf` para el formateo de cadenas. C++20 también incluye mejoras en los tipos `std::variant` y `std::optional`, que pueden ayudar a reducir la sobrecarga de usar estos tipos en ciertos casos. Además, C++20 introduce la función `std::bit_cast`, que ofrece una forma segura y eficaz de realizar conversiones de tipos.
- **Mejor soporte del hardware y las plataformas modernas:** C++20 incluye muchos cambios y mejoras que facilitan escribir código optimizado para el hardware y las plataformas modernas. Por ejemplo, C++20 introduce el tipo `std::atomic_ref`, que proporciona una forma de ejecutar operaciones atómicas sobre objetos no atómicos. C++20 también incluye soporte del tipo `std::endian`, que permite escribir código portable entre arquitecturas con distinto orden de bytes. Además, C++20 introduce el tipo `std::span`, que ofrece una forma de representar en memoria secuencias contiguas de objetos y puede usarse para escribir código optimizado para patrones de acceso amigables con la caché.
- **Programación modular:** C++20 introduce soporte para la programación modular, una nueva forma de organizar el código que permite a quien desarrolla dividirlo en módulos lógicamente independientes..
- Etcétera

## Resumen

En resumen, C++20 es una nueva versión importante del lenguaje de programación C++ que introduce numerosas características y mejoras orientadas a aumentar la productividad y la expresividad del código C++. Algunas características clave de C++20 incluyen conceptos, corrutinas, módulos, rangos, el operador nave espacial, constexpr lambdas, inicializadores designados e inicializadores de miembro por defecto de las clases. Estas características pueden ayudar a mejorar el rendimiento, la flexibilidad y la modularidad del código C++, y facilitan escribir código optimizado para el hardware y las plataformas modernas.

Si eres programador de C++, te animamos a informarte más sobre C++20 y a empezar a usar sus nuevas características en tu propio código. C++20 es un lenguaje potente y versátil que puede ayudarte a escribir código eficiente, expresivo y fácil de mantener. Aprovechando las nuevas características y mejoras introducidas en C++20, puedes aumentar tu productividad y escribir código más adecuado a las necesidades de tus proyectos.
