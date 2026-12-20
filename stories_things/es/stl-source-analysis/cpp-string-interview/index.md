# Preguntas de entrevista sobre STL string, explicadas

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/stl-source-analysis/cpp-string-interview/) · 2026-10-12

Hoy comparto una pregunta de entrevista relacionada con cadenas: hay 4 casos en total; puedes comentar en la zona de mensajes y decir qué ocurre en estos cuatro puntos.

std::string debería resultar muy familiar; std::string_view es una vista introducida a partir de C++17 — si no la conoces, puedes consultarla. Abajo hay dos literales: uno de tipo string y otro de tipo string_view, representados con `s` y `sv`.

Las dos primeras preguntas son funciones que devuelven un std::string_view, pero con una diferencia: una se basa en una cadena de estilo C y la otra en un string.

Las dos últimas preguntas construyen a partir de un literal de string y de un literal de string_view.

Bien, el problema queda planteado; nos vemos en la zona de comentarios~
```cpp
std::string_view getBar() {
  std::string b{"it is bar."};
  return b;
}

std::string_view getFoo() {
  return "It is foo.";
}

using namespace std::string_literals;
using namespace std::string_view_literals;
std::cout << getFoo() << std::endl;   // 1
std::cout << getBar() << std::endl;	  // 2
std::string_view svf{"Hello foo"s};  
std::cout << svf << std::endl;  			// 3
std::string_view svff{"Hello foo"sv}; 
std::cout << svff << std::endl; 			// 4
```
