# C++ Idioma de evaluación perezosa

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-idioms/lazy-evaluation-cpp/) · 2026-10-12

---

En el desarrollo de software, la evaluación perezosa (**lazy evaluation or call-by-need**) es una técnica potente que nos permite aplazar el cálculo de una expresión hasta el momento en que realmente se necesita.

Esta técnica es especialmente útil con conjuntos de datos grandes o cuando se necesitan cálculos dinámicos.

### 1.¿Qué es la evaluación perezosa?

La evaluación perezosa consiste en aplazar el cálculo de las expresiones hasta que realmente se necesitan. La ventaja de esta técnica es que puede mejorar la eficiencia y el rendimiento del programa, sobre todo al procesar conjuntos de datos grandes o cuando se requieren cálculos dinámicos.

La implementación de la evaluación perezosa suele hacerse mediante llamadas a funciones diferidas o evaluación diferida de expresiones. Esto significa que el cálculo de las expresiones se pospone hasta el momento en que se usan, en lugar de ejecutarse inmediatamente al definirlas.

### 2.Varios métodos de implementación

En C++ disponemos de varios métodos para implementar la evaluación perezosa. Estos son algunos de los más habituales:

1. **Expresiones Lambda**: las expresiones Lambda pueden representar una función anónima y permitir un cálculo diferido justo donde se necesita.

```cpp
auto delayedCalculation = []() {
    std::cout << "延迟计算" << std::endl;
    return 42;
};
```

2. **std::function**: `std::function` sirve para envolver funciones, de modo que su ejecución pueda aplazarse a un momento posterior.

```cpp
std::function<int()> delayedCalculation = []() {
    std::cout << "延迟计算" << std::endl;
    return 42;
};
```

3. **std::bind**: `std::bind` permite ligar una función con sus argumentos y generar un objeto invocable, aplazando la llamada a la función.

```cpp
auto delayedCall = std::bind(delayedCalculation, 42);
```

4. **Punteros a función**: mediante un puntero a función se puede llamar a la función correspondiente cuando se necesite, logrando una evaluación perezosa.

```cpp
void delayedCalculation() {
    std::cout << "延迟计算" << std::endl;
}

void (*funcPtr)() = &delayedCalculation;
(*funcPtr)();
```

5. **Evaluación perezosa (lazy evaluation)**: la evaluación perezosa es un paradigma de la evaluación diferida que retrasa la evaluación de expresiones hasta que de verdad se necesitan.

```cpp
auto it = std::begin(vec);
std::cout << "第一个元素：" << *it << std::endl;
```

6. **Generadores**: los generadores son una técnica para generar secuencias de forma diferida, permitiendo producir los elementos de la secuencia bajo demanda en lugar de generarlos todos de golpe.

```cpp
std::vector<int> generateSequence(int n) {
    std::vector<int> result;
    for (int i = 0; i < n; ++i) {
        result.push_back(i);
    }
    return result;
}
```

Aparte de estas, ¿qué otras implementaciones se te ocurren? Estaré encantado de comentarlas contigo.
