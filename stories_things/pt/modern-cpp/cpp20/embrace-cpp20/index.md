# Guia dos novos recursos do C++20

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/modern-cpp/cpp20/embrace-cpp20/) · 2026-10-12

Em artigos anteriores, escrevi de forma dispersa sobre alguns recursos importantes do C++20, por exemplo:



Em seguida, este artigo listará de forma simples alguns recursos relativamente importantes para referência de todos, expondo por que todos precisam aprender C++20 e que benefícios ele pode trazer ao seu código.

**C++20** é o nome da revisão do padrão ISO/IEC da linguagem de programação C++ posterior ao C++17. C++ é uma linguagem de programação de uso geral e alto desempenho, amplamente utilizada em várias áreas de aplicação, incluindo sistemas operacionais, navegadores e muitos outros tipos de software.

O C++20 introduziu muitos novos recursos e melhorias, com o objetivo de tornar o C++ mais expressivo, eficiente e fácil de usar. Alguns dos recursos mais importantes do C++20 incluem:

- **Concepts (conceitos)**: tornam a programação com templates mais intuitiva, confiável e fácil de usar. Com conceitos, podemos escrever código mais expressivo e legível, ao mesmo tempo que obtemos, em tempo de compilação, melhor verificação de erros e dedução automática mais precisa.
- **Corrotinas (Coroutines)**: uma forma de escrever código assíncrono em estilo síncrono, facilitando a escrita de código que pode ser pausado e retomado sem bloquear todo o programa.
- **Módulos (Modules)**: uma nova forma de organizar e reutilizar código, simplificando o processo de construção e distribuição de grandes projetos de software.
- **Ranges (intervalos)**: introdução da biblioteca de ranges (extensão e generalização das bibliotecas de algoritmos e iteradores), oferecendo uma forma mais intuitiva, concisa e rica de recursos para processar e manipular dados de coleções.
- **Operador spaceship (Spaceship operator)**: um novo operador para comparação de ordenação de três vias entre objetos, facilitando a escrita de código que compara e ordena estruturas de dados complexas.
- **constexpr lambdas**: a capacidade de usar lambdas como funções constexpr, permitindo o uso de expressões lambda em mais contextos, inclusive em expressões constantes e em parâmetros de template.
- **Inicializadores designados (Designated initializers)**: uma sintaxe mais expressiva para inicializar structs e arrays, facilitando a especificação dos valores de cada membro de uma struct ou de um array.

O C++20 também inclui muitas outras melhorias e mudanças, como facilidades adicionais de biblioteca, ganhos de desempenho e melhor suporte a hardware e plataformas modernas. No geral, o C++20 representa um grande passo à frente da linguagem C++ e deve exercer influência importante sobre o uso e o desenvolvimento futuro do C++.

## Benefícios do C++20

O C++20 introduziu muitos novos recursos e melhorias com o objetivo de aumentar a produtividade e a expressividade do código C++. Alguns benefícios do C++20 incluem:

- **Ganho de desempenho:** o C++20 inclui muitas mudanças e melhorias destinadas a aumentar o desempenho do código C++. Por exemplo, o C++20 introduziu a biblioteca `std::format`, que oferece uma alternativa de alto desempenho para `printf` e `sprintf` na formatação de strings. O C++20 também inclui melhorias nos tipos `std::variant` e `std::optional`, que podem ajudar a reduzir o overhead do uso desses tipos em certas situações. Além disso, o C++20 introduziu a função `std::bit_cast`, que fornece uma forma segura e eficaz de realizar conversões de tipos.
- **Melhor suporte a hardware e plataformas modernas:** o C++20 inclui muitas mudanças e melhorias que facilitam a escrita de código otimizado para hardware e plataformas modernas. Por exemplo, o C++20 introduziu o tipo `std::atomic_ref`, que oferece uma forma de executar operações atômicas sobre objetos não atômicos. O C++20 também inclui suporte ao tipo `std::endian`, permitindo escrever código portátil entre arquiteturas com ordens de bytes diferentes. Além disso, o C++20 introduziu o tipo `std::span`, que fornece uma forma de representar sequências contíguas de objetos na memória e pode ser usado para escrever código otimizado para padrões de acesso amigáveis ao cache.
- **Programação modular:** o C++20 introduziu suporte à programação modular, uma nova forma de organizar o código que permite aos desenvolvedores dividi-lo em módulos logicamente independentes..
- etc.

## Resumo

Em suma, o C++20 é uma nova versão importante da linguagem de programação C++, que introduziu muitos recursos e melhorias voltados a aumentar a produtividade e a expressividade do código C++. Alguns dos recursos-chave do C++20 incluem conceitos, corrotinas, módulos, ranges, operador spaceship, constexpr lambdas, inicializadores designados e inicializadores padrão de membros de classes. Esses recursos podem ajudar a melhorar o desempenho, a flexibilidade e a modularidade do código C++, além de facilitar a escrita de código otimizado para hardware e plataformas modernas.

Se você é um programador C++, encorajamos você a saber mais sobre o C++20 e a começar a usar seus novos recursos no seu próprio código. O C++20 é uma linguagem poderosa e versátil que pode ajudá-lo a escrever código eficiente, expressivo e fácil de manter. Aproveitando os novos recursos e melhorias introduzidos pelo C++20, você pode aumentar sua produtividade e escrever código mais adequado às necessidades do seu projeto.
