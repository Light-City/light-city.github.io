# C++ Evitar el constructor por defecto

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-idioms/avoid-default-constructor/) · 2026-10-12

En C++, algunos contenedores invocan el constructor por defecto cuando se ajusta su tamaño mediante `resize()`, lo cual puede no ser el comportamiento que deseamos. Este artículo explica cómo controlar ese proceso con un asignador (allocator) personalizado para evitar la llamada a la construcción por defecto.

Ejemplo 1:

```cpp
// [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
vec.resize(5);
vec.resize(10);
```

¿Sabes qué se imprime en este momento?

La respuesta es:

```
[0, 1, 2, 3, 4]
[0, 1, 2, 3, 4, 0, 0, 0, 0, 0]
```

Aquí hay varios puntos que conviene entender:

**Primero: ¿por qué los datos volvieron a ser 0 tras el resize? ¿Qué ha ocurrido?**

**Segundo: ¿qué hacer si quiero conservar los datos originales? Es decir, quiero que el resultado sea:**

```cpp
[0, 1, 2, 3, 4]
[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
```

**Tercero: ¿qué ocurre si los miembros del vector no tienen constructor por defecto?**

**Cuarto: ¿qué limitaciones tiene resize?**

En esta sección estudiaremos esta potente funcionalidad: cómo conseguir que resize evite llamar al constructor por defecto.

Nota: el espacio es limitado; todo el código de la versión abreviada de esta sección se actualiza en el Planeta de Conocimiento.

## 1.Análisis de resize

Para que este artículo fluya mejor, utilicé el siguiente ejemplo: se prohíbe la construcción de Foo y después se aplica resize sobre él en un vector.

```cpp
class Foo {
 public:
  Foo() = delete;

 private:
  int a;
};

std::vector<Foo> f;
f.resize(10);
```

Esto da un error de compilación y podemos ver un montón de mensajes de error.

Primer problema: se observa que la pila de llamadas llega a `__uninitialized_default_n`, donde se comprueba si el tipo actual es un tipo trivial; ¡esta es la primera limitación de resize!

```cpp
required from '_ForwardIterator std::__uninitialized_default_n(_ForwardIterator, _Size) [with _ForwardIterator = Foo*; _Size = long unsigned int]'
  710 |       return __uninitialized_default_n_1<__is_trivial(_ValueType)
      |              ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  711 |                                          && __can_fill>::
```

Segundo problema: como hemos prohibido la construcción por defecto, el asignador falla al hacer placement new de un objeto por defecto en la dirección original, y ahí se produce el error; ¡esta es la segunda limitación!

```cpp
gcc/14.1.0_1/include/c++/14/bits/stl_construct.h:119:7: error: use of deleted function 'Foo::Foo()'
  119 |       ::new((void*)__p) _Tp(std::forward<_Args>(__args)...);
      |       ^~~~~~~~~~~~~~~~~~~
```

Dicho esto, ya podemos entrar en materia: se ve que resize usa el asignador para reservar memoria y, cuando el tamaño pasado es mayor que size (asumiendo que estamos dentro de capacity, es decir, que la dirección es válida), emplea el asignador para hacer placement new de un objeto construido por defecto.

Os dejo aquí la implementación en el código fuente de gcc para que la veáis; sencillo, ¿verdad? Solo llama a construct.

```cpp
__try
{
  typedef __gnu_cxx::__alloc_traits<_Allocator> __traits;
  for (; __n > 0; --__n, (void)++__cur)
    __traits::construct(__alloc, std::__addressof(*__cur));
  return __cur;
}
__catch(...)
{
  std::_Destroy(__first, __cur, __alloc);
  __throw_exception_again;
}
```

Bien, ya explicado el principio de resize, pasemos a la pregunta del principio.

## 2.Evitar la llamada al constructor por defecto

¿Cómo evitar la llamada al constructor por defecto?

En realidad es muy sencillo: basta con bloquear el construct que gcc aplica por defecto. ¿Y cómo se bloquea?

Aquí entra en juego el segundo parámetro de vector: ¡el asignador!

## 3.Asignador

Para resolver este problema podemos usar un asignador personalizado. Un asignador personalizado permite controlar el comportamiento de construcción de los objetos, dándonos a elegir si se usa o no la construcción por defecto al llamar a `resize`. A continuación, una implementación sencilla de un asignador personalizado; solo se incluye el código esencial.

```cpp
template <class T>
class no_init_alloc {
 public:
  using value_type = T;
  // Override construct method to do nothing
  template <class U>
  void construct(U* p) {
    // Do nothing, memory is not initialized
  }
};
```

Basta con que construct no haga nada; entonces ya podemos usarlo, es decir:

```cpp
std::vector<Foo, no_init_alloc<Foo>> std_vec;
```

Con esto se obtiene:

```cpp
[0, 1, 2, 3, 4]
[0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
```

en lugar de:

```
[0, 1, 2, 3, 4]
[0, 1, 2, 3, 4, 0, 0, 0, 0, 0]
```

Bien, ¿lo has aprendido?

> Fin de esta sección
