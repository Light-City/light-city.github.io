# C++ Insights: observación en tiempo de compilación

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-tools/cpp-insights/) · 2026-10-12

Los lectores me preguntan a menudo: ¿en qué se compila realmente un range-for? ¿Las capturas de una lambda son simplemente variables miembro? ¿Qué hago si no me aprendo las reglas de deducción de auto? Las respuestas están todas escritas en los ojos del compilador, pero normalmente no las vemos. Hoy presento una herramienta que traduce directamente ese código «desde el punto de vista del compilador»: [C++ Insights](https://cppinsights.io/).

## 1. Qué es

C++ Insights es una herramienta de código abierto de Andreas Fertig ([GitHub](https://github.com/andreasfertig/cppinsights)); en esencia es un Clang modificado: tras el análisis semántico de tu código C++, lo «descompila» de nuevo en un C++ equivalente pero totalmente explícito. No optimiza ni genera ensamblador; existe únicamente para responder a «qué escribió el compilador por mí».

## 2. Qué se puede ver

Tomemos unos cuantos de los escenarios más preguntados; recomiendo abrir la web y pegar el código de abajo para comparar.

(1) la verdadera cara del range-for:

```cpp
std::vector<int> v{1, 2, 3};
for (auto x : v) {
  std::cout << x;
}
```

Insights te dirá que en realidad es:

```cpp
{
  auto&& __range = v;
  for (auto __begin = __range.begin(), __end = __range.end();
       __begin != __end; ++__begin) {
    auto x = *__begin;
    std::cout << x;
  }
}
```

Esto explica también por qué el comportamiento del bucle queda indefinido cuando `__range` queda colgando.

(2) una lambda es simplemente el operator() de una clase anónima:

```cpp
int base = 10;
auto add = [base](int x) { return base + x; };
```

Tras la expansión se ven el tipo de clausura generado por el compilador y los miembros capturados; la diferencia entre `mutable`, captura por referencia y captura por valor se ve de un vistazo.

(3) auto/decltype, bindings estructurados y los tipos reales tras la instanciación de plantillas, todo queda explícito.

## 3. Cómo usarlo

Versión en línea: [cppinsights.io](https://cppinsights.io/), pegas el código a la izquierda y sale el resultado a la derecha, con elección del estándar de C++ (11/14/17/20/23).

La versión de línea de comandos se puede instalar en local:

```
git clone https://github.com/andreasfertig/cppinsights
cd cppinsights && mkdir build && cd build
cmake .. -DCMAKE_BUILD_TYPE=Release
make -j8
```

El binario `insights` resultante de la compilación se usa directamente con archivos: `insights hello.cpp -- -std=c++20`.

## 4. Resumen

Al escribir artículos, preparar charlas o preparar entrevistas, Insights es la vía más rápida para verificar «qué hizo realmente el compilador», mucho más fiable que memorizar reglas. ¿Dudas? Nos vemos en los comentarios~
