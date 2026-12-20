# Opções de compilação do GCC em detalhes

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/cpp-tools/gcc-flags-guide/) · 2026-10-12

Ao compilar código, geralmente usamos algumas flags do gcc; neste artigo de hoje, vamos organizar algumas das flags do gcc mais importantes.

## 1. Flags de otimização

As flags de otimização servem para melhorar o desempenho do código compilado. Elas podem acelerar o processo de compilação e gerar programas mais eficientes.

Algumas flags de otimização comumente usadas incluem:

`-O1`, `-O2`, `-O3`, `-Os`: essas flags controlam o nível de otimização aplicado.

O `-O1` aplica otimizações básicas, enquanto `-O2` e `-O3` oferecem otimizações mais avançadas. O `-Os` otimiza o tamanho do código.

 `-finline-functions`, `-funroll-loops`: essas flags controlam, respectivamente, as otimizações de inlining de funções e de desenrolamento de laços, com o objetivo de eliminar a sobrecarga de chamadas de função e reduzir as iterações dos laços.

## 2. Flags de depuração

As flags de depuração ajudam a fornecer informações extras, permitindo que as ferramentas de depuração rastreiem e analisem o código.

Algumas flags de depuração comumente usadas incluem:

`-g`: essa flag inclui símbolos de depuração no executável compilado.

 `-ggdb`: essa flag faz com que o GCC gere informações de depuração em um formato adequado ao depurador GNU (GDB).

## 3. Flags de aviso

As flags de aviso ajudam a identificar problemas potenciais, erros de codificação ou práticas problemáticas no código. Ao ativar flags de aviso, o compilador emite alertas sobre essas situações, permitindo que os desenvolvedores melhorem a qualidade do código.

Algumas flags de aviso comumente usadas incluem:

 `-Wall`: essa flag ativa um conjunto abrangente de avisos, cobrindo diversos problemas potenciais.

 `-Werror`: essa flag trata os avisos como erros, fazendo o compilador interromper o processo de compilação ao encontrar um aviso.

## 4. Flags do pré-processador

As flags do pré-processador cuidam das diretivas que começam com # no código-fonte. Elas definem macros e controlam a compilação.

Algumas flags do pré-processador comumente usadas incluem:

 `-D`: essa flag é usada para definir macros durante o processo de compilação. Por exemplo, `-DDEBUG` pode ser usado para definir a macro DEBUG, ativando a compilação condicional conforme a sua existência.

 `-I`: essa flag é usada para especificar diretórios adicionais onde se encontram os arquivos de cabeçalho. Ela ajuda o pré-processador a encontrar os cabeçalhos necessários ao compilar o código.

## 5. Flags do vinculador

As flags do vinculador controlam o processo de vinculação, que ocorre após a compilação e combina os arquivos-objeto e as bibliotecas para gerar o executável final.

Algumas flags do vinculador comumente usadas incluem:

 `-l`: essa flag é usada para vincular bibliotecas externas. Por exemplo: `-lpthread` vincula a biblioteca de threads POSIX.

 `-L`: essa flag é usada para especificar diretórios adicionais onde se encontram as bibliotecas. Ela ajuda o vinculador a encontrar as bibliotecas necessárias durante o processo de vinculação.

## 6. Flags específicas de plataforma

 O GCC oferece flags voltadas para plataformas específicas, permitindo que os desenvolvedores direcionem uma arquitetura específica ou ativem funcionalidades próprias de uma plataforma. Essas flags são muito úteis ao desenvolver código para um hardware ou sistema operacional específico.

As flags específicas de plataforma incluem:

 `-march`: essa flag especifica a arquitetura de destino. Por exemplo, `-march=native` instrui o GCC a otimizar para a arquitetura da máquina hospedeira.

 `-m32` e `-m64`: essas flags especificam se a compilação é para um alvo de 32 ou 64 bits.

## 7. Outras flags

 Além das categorias mencionadas anteriormente, existem algumas outras flags.

Algumas flags diversas comumente usadas incluem:

 `-std`: essa flag especifica a versão do padrão da linguagem C a ser usada. Por exemplo, `-std=c99` seleciona o padrão C99. `-pedantic`: essa flag ativa a estrita aderência ao padrão da linguagem C escolhido, emitindo avisos extras para construções de código não padrão ou suspeitas. `-Wextra`: essa flag ativa avisos adicionais além dos habilitados pelo -Wall, proporcionando uma análise de código mais abrangente.

Vale observar que a disponibilidade e o comportamento das flags podem variar conforme a versão do GCC e a plataforma. Portanto, recomenda-se consultar a documentação do GCC e recursos relacionados para obter informações detalhadas sobre flags específicas e seu uso.

Endereço da documentação completa:

> https://gcc.gnu.org/onlinedocs/gcc/
