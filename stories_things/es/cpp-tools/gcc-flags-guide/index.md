# Explicación detallada de las opciones de compilación de GCC

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-tools/gcc-flags-guide/) · 2026-10-12

Al compilar código solemos usar con frecuencia algunos gcc flags; en el artículo de hoy vamos a repasar algunos de los gcc flag más importantes.

## 1. Flag de optimización

Los flags de optimización sirven para mejorar el rendimiento del código compilado. Estos flags pueden acelerar el proceso de compilación y generar programas más eficientes.

Algunos flags de optimización habituales son:

`-O1`, `-O2`, `-O3`, `-Os`: estos flags controlan el nivel de optimización aplicado.

`-O1` aplica optimizaciones básicas, mientras que `-O2` y `-O3` ofrecen optimizaciones más avanzadas. `-Os` optimiza el tamaño del código.

 `-finline-functions`, `-funroll-loops`: estos flags controlan respectivamente las optimizaciones de inlining de funciones y de desenrollado de bucles, dirigidas a eliminar la sobrecarga de las llamadas a función y a reducir las iteraciones de los bucles.

## 2. Flag de depuración

Los flags de depuración ayudan a aportar información adicional para que las herramientas de depuración puedan rastrear y analizar el código.

Algunos flags de depuración habituales son:

`-g`: este flag incluye símbolos de depuración en el ejecutable compilado.

 `-ggdb`: este flag hace que GCC genere la información de depuración en un formato adecuado para el depurador de GNU (GDB).

## 3. Flag de advertencia

Los flags de advertencia ayudan a identificar problemas potenciales, errores de codificación o prácticas problemáticas en el código. Al activarlos, el compilador emite avisos sobre estas situaciones, lo que permite a los desarrolladores mejorar la calidad del código.

Algunos flags de advertencia habituales son:

 `-Wall`: este flag activa un conjunto amplio de advertencias que cubre todo tipo de problemas potenciales.

 `-Werror`: este flag trata las advertencias como errores, de modo que el compilador detiene el proceso de compilación al encontrar una advertencia.

## 4. Flag del preprocesador

Los flags del preprocesador se encargan de procesar las directivas del código fuente que empiezan por #. Estos flags definen macros y controlan la compilación.

Algunos flags del preprocesador habituales son:

 `-D`: este flag se usa para definir macros durante la compilación. Por ejemplo, `-DDEBUG` puede usarse para definir la macro DEBUG y activar una compilación condicional según su presencia.

 `-I`: este flag se usa para indicar directorios adicionales donde se encuentran los archivos de cabecera. Ayuda al preprocesador a encontrar las cabeceras necesarias al compilar el código.

## 5. Flag del enlazador

Los flags del enlazador controlan el proceso de enlazado, que se realiza después de la compilación y combina los archivos objeto y las bibliotecas para generar el ejecutable final.

Algunos flags del enlazador habituales son:

 `-l`: este flag se usa para enlazar bibliotecas externas. Por ejemplo: `-lpthread` enlaza la biblioteca de hilos POSIX.

 `-L`: este flag se usa para indicar directorios adicionales donde se encuentran las bibliotecas. Ayuda al enlazador a localizar las bibliotecas necesarias durante el enlazado.

## 6. Flag específico de plataforma

 GCC ofrece flags específicos para cada plataforma, que permiten a los desarrolladores apuntar a una arquitectura concreta o activar funciones propias de una plataforma. Estos flags resultan muy útiles al desarrollar código para un hardware o sistema operativo concreto.

Los flags específicos de plataforma incluyen:

 `-march`: este flag especifica la arquitectura de destino. Por ejemplo, `-march=native` indica a GCC que optimice para la arquitectura de la máquina anfitriona.

 `-m32` y `-m64`: estos flags especifican si se compila para un destino de 32 o de 64 bits.

## 7. Otros flags

 Además de las categorías mencionadas anteriormente, existen algunos flags adicionales.

Algunos flags misceláneos habituales son:

 `-std`: este flag especifica la versión del estándar del lenguaje C que se va a usar. Por ejemplo, `-std=c99` selecciona el estándar C99. `-pedantic`: este flag activa el cumplimiento estricto del estándar del lenguaje C elegido y proporciona advertencias adicionales sobre construcciones de código no estándar o dudosas. `-Wextra`: este flag activa advertencias extra más allá de las que activa -Wall, ofreciendo un análisis del código más completo.

Cabe señalar que la disponibilidad y el funcionamiento de los flags pueden variar según la versión de GCC y la plataforma. Por ello, se recomienda consultar la documentación de GCC y los recursos relacionados para obtener información detallada sobre flags concretos y su uso.

Dirección de la documentación completa:

> https://gcc.gnu.org/onlinedocs/gcc/
