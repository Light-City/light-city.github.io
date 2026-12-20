# Macros e compilação condicional em C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/cpp-things/macro/) · 2026-12-20

Mesmo com `VERSION` definido como `7`, `RAW_STR(VERSION)` resulta em `"VERSION"`. Nessa etapa, o pré-processador mantém os tokens originais dos argumentos junto a `#` ou `##`. Uma macro externa permite expandir o valor primeiro.

| Sintaxe | Efeito | Exemplo |
| --- | --- | --- |
| `#x` | Converte os tokens em um literal de string | `RAW_STR(VERSION)` → `"VERSION"` |
| `a ## b` | Junta dois tokens em um | `CAT(api_, VERSION)` → `api_7` |
| `\` | Continua uma diretiva na linha seguinte | `do { … } while (0)` |

## Ver a expansão com `-E`

Salve como `expand.cpp`. O primeiro comando executa apenas o pré-processador do GCC ou Clang e omite os marcadores de linha com `-P`. O segundo verifica a existência de duas variáveis distintas.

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

Estas são as primeiras declarações após o pré-processamento. O executável termina com código 0 sem imprimir nada.

```cpp
const char* raw = "VERSION";
const char* value = "7";
const char* spaces = "a + b";
int api_VERSION = 1;
int api_7 = 2;
```

### Conversão em string com `#`

`RAW_STR` usa a grafia do argumento. Em `STR(VERSION)`, a macro externa expande `VERSION` para `7` e produz `RAW_STR(7)`. A conversão elimina espaços nas extremidades e reduz a um os espaços entre tokens. Os espaços dentro de um literal de string são preservados.

### Concatenação com `##`

`RAW_CAT(api_, VERSION)` produz `api_VERSION`. Com `CAT`, temos `RAW_CAT(api_, 7)` e depois `api_7`. O nome pode declarar uma variável nova ou identificar uma macro que será expandida na próxima leitura. O resultado precisa ser um único token de pré-processamento válido. Não é possível unir `x` e `+` dessa forma.

### Continuação de linha

Coloque `\` imediatamente antes da quebra de linha. O pré-processador remove os dois caracteres antes de ler a diretiva. Mantenha um espaço onde for necessário separar tokens.

## Por que usar `do { … } while (0)`?

Queremos que `TRACE(++count);` seja uma única instrução entre `if` e `else`. Salve em `trace.cpp` e execute `c++ -std=c++17 trace.cpp -o trace && ./trace`.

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

A saída é `++count = 5`. A primeira ocorrência vira texto e apenas a segunda chamada de `printf` incrementa o contador. O argumento é um `int` para corresponder a `%d`.

### Por que as chaves não bastam?

Com duas instruções soltas, a segunda fica fora do `if`. Com chaves, o ponto e vírgula da chamada introduz uma instrução vazia antes de `else`. O laço executa uma vez e usa esse ponto e vírgula. Não o inclua na definição.

### Fluxo de controle e liberação de recursos

`break` sai do laço da macro e `continue` avança até a condição falsa. Nenhum dos dois controla diretamente o laço externo. Para liberar recursos, prefira [RAII](https://light-city.github.io/stories_things/pt/cpp-idioms/raii/index.md).

### Ao desativar o registro

Com `#define TRACE(x) do {} while (0)`, o argumento não é avaliado e `count` continua valendo 4. Se o incremento for necessário, escreva `++count;` fora da macro.

### Avaliação repetida e escopo

Os parênteses em `#define SQUARE(x) ((x) * (x))` resolvem a precedência, mas passar `i++` causa modificações não sequenciadas. Para cálculos, prefira uma [função inline](https://light-city.github.io/stories_things/pt/cpp-things/inline/index.md). Uma variável local do bloco ainda pode ocultar um nome do argumento.

## `#if` e `#ifdef` quando a opção vale zero

Salve como `flag.cpp`. Teste sem definição, com 0 e com 1. `#ifdef` verifica apenas se o nome foi definido. A segunda condição também verifica seu valor.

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

| Opção | `#ifdef FEATURE` | `#if defined(FEATURE) && FEATURE` | Linhas impressas |
| --- | --- | --- | --- |
| Sem opção | ✗ | ✗ | Sem saída |
| `-DFEATURE=0` | ✓ | ✗ | `defined` |
| `-DFEATURE=1` | ✓ | ✓ | `defined` → `enabled` |

Defina a opção com um número. Com apenas `#define FEATURE`, falta um operando na segunda condição. Veja as [opções do GCC](https://light-city.github.io/stories_things/pt/cpp-tools/gcc-flags-guide/index.md) e o caso de [assert e NDEBUG](https://light-city.github.io/stories_things/pt/cpp-things/assert/index.md).

## Referências e código

- [GCC · Stringizing](https://gcc.gnu.org/onlinedocs/cpp/Stringizing.html) · [Concatenation](https://gcc.gnu.org/onlinedocs/cpp/Concatenation.html) · [Swallowing the Semicolon](https://gcc.gnu.org/onlinedocs/cpp/Swallowing-the-Semicolon.html)
- CPlusPlusThings · [sig_examp.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/sig_examp.cpp) · [do_while.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/do_while.cpp)
- [do … while (0) · cnblogs](https://www.cnblogs.com/lizhenghn/p/3674430.html)

## Sobre o autor

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
