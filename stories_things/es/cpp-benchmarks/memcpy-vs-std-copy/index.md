# Comparación de rendimiento: memcpy frente a std::copy

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-benchmarks/memcpy-vs-std-copy/) · 2026-10-12

Últimamente, al hacer optimización de rendimiento, he visto que algo de código usa std::copy y otro tanto usa memcpy; en lo funcional los dos son de hecho parecidos, ¿cuál es su impacto en el rendimiento?

Por eso, este artículo explorará algunos escenarios de uso de ambos.

## memcpy: en teoría, cierta ventaja de rendimiento

En teoría, `memcpy` puede tener una ligera ventaja de rendimiento, debido a unos requisitos distintos de los de `std::copy`. `memcpy` puede ignorar la posibilidad de que los datos se solapen al copiarlos, mientras que `std::copy` debe tratar algunos casos diferentes (memmove subyacente). Sin embargo, esta diferencia de rendimiento suele ser imperceptible en la práctica, sobre todo para operaciones de copia de datos de pequeño tamaño.

Conviene notar que `memcpy` solo puede usarse con estructuras POD de estilo C, de modo que no es una opción viable con tipos no POD.

Aquí he hecho una evaluación con quick-bench; puede verse que no hay gran diferencia de rendimiento.

> https://quick-bench.com/q/QER6YyI5f33kmqNqV7_Zdw8P5AE

![](https://light-city.github.io/stories_things/assets/images/2024/bench/img/copy_memcpy.png)

## ¿Cómo elegir?

En proyectos reales, la elección entre `memcpy` y `std::copy` depende de las necesidades concretas. Si se procesan tipos POD y se quiere mantener la flexibilidad, `std::copy` es la opción más sensata. Para la mayoría de los escenarios de aplicación, `std::copy` ofrece una forma de copia de datos más genérica y segura.

Sin embargo, cuando se persigue el máximo rendimiento, puede considerarse `memcpy`, sobre todo al procesar grandes volúmenes de datos. Pero al decidir, asegúrate de tener en cuenta el escenario de aplicación real y de apoyarte en herramientas de análisis de rendimiento para hacer pruebas y optimización detalladas.

En conjunto, `memcpy` y `std::copy` tienen cada uno sus ventajas e inconvenientes, y debemos sopesar rendimiento y flexibilidad según los requisitos del proyecto. En la práctica, elegir el más seguro y genérico `std::copy` suele ser la opción más fiable.
