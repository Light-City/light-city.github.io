# Questões de entrevista sobre STL string explicadas

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/stl-source-analysis/cpp-string-interview/) · 2026-10-12

Hoje trago para compartilhar uma questão de entrevista relacionada a strings, com um total de 4 casos; você pode comentar na área de comentários dizendo o que acontece nesses quatro pontos.

Todo mundo deve conhecer bem a std::string; a std::string_view é uma visão introduzida a partir do C++17 — quem não a conhece pode pesquisar. Abaixo há dois literais, respectivamente um literal de string e um literal de string_view, representados por `s` e `sv`.

As duas primeiras questões são funções que retornam uma std::string_view, mas com algumas diferenças: uma é baseada em uma c-style string, e a outra, em uma string.

As duas últimas questões são construídas a partir de um literal de string e de um literal de string_view.

Bem, o problema está descrito; nos vemos na área de comentários~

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
