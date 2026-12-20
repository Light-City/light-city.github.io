# Comparação de desempenho: memcpy vs std::copy

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/cpp-benchmarks/memcpy-vs-std-copy/) · 2026-10-12

Recentemente, ao fazer otimização de desempenho, percebi que alguns códigos usavam std::copy e outros usavam memcpy; funcionalmente os dois são parecidos, mas qual é o impacto de cada um no desempenho?

Por isso, este artigo vai explorar alguns cenários de uso desses dois.

## memcpy: alguma vantagem de desempenho em teoria

Em teoria, `memcpy` pode ter uma leve vantagem de desempenho, devido aos seus requisitos diferirem dos de `std::copy`. O `memcpy` pode ignorar a possibilidade de sobreposição de dados ao copiá-los, enquanto `std::copy` precisa tratar alguns casos diferentes (memmove na camada inferior). Na prática, porém, essa diferença de desempenho costuma ser imperceptível, especialmente em operações de cópia de pequeno volume de dados.

Vale notar que `memcpy` só pode ser usado com estruturas POD estilo C; portanto, não é uma opção viável para tipos não POD.

Aqui fiz uma avaliação com o quick-bench, e vê-se que não há grande diferença de desempenho.

> https://quick-bench.com/q/QER6YyI5f33kmqNqV7_Zdw8P5AE

![](https://light-city.github.io/stories_things/assets/images/2024/bench/img/copy_memcpy.png)

## Como escolher?

Em projetos reais, a escolha entre `memcpy` e `std::copy` depende dos requisitos específicos. Se o que está sendo tratado são tipos POD e você deseja manter flexibilidade, escolher `std::copy` é a opção mais sensata. Para a maioria dos cenários de aplicação, `std::copy` oferece uma forma de cópia de dados mais genérica e mais segura.

Contudo, na busca pelo desempenho extremo, pode-se considerar o uso de `memcpy`, especialmente ao tratar grandes volumes de dados. Mas, ao decidir, certifique-se de levar em conta o cenário real de aplicação e apoie-se em ferramentas de análise de desempenho para testes e otimizações detalhados.

De modo geral, `memcpy` e `std::copy` têm cada um suas vantagens e desvantagens; cabe a nós fazer a ponderação entre desempenho e flexibilidade conforme os requisitos específicos do projeto. Na prática, escolher o `std::copy`, mais seguro e genérico, costuma ser a opção mais confiável.
