# Llamar a C++ desde Python con pybind11 y CMake

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-projects/pybind11-python-cpp/) · 2026-12-20

Con `import sort_module` puedes llamar a C++ desde Python. Compila el módulo en el directorio local sin copiarlo a `site-packages`.

## Crea una extensión con dos archivos

Usa un directorio vacío, Python 3 con cabeceras de desarrollo, CMake 3.18 o posterior y un compilador de C++17. Los comandos usan una terminal de macOS o Linux y un generador de configuración única.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install "pybind11>=3.0,<4"
```

**`sort_module.cc`**

```cpp
#include <algorithm>
#include <vector>
#include <pybind11/pybind11.h>
#include <pybind11/stl.h>

std::vector<int> sort_vector(std::vector<int> values) {
    std::sort(values.begin(), values.end());
    return values;
}

PYBIND11_MODULE(sort_module, m) {
    m.def("sort_vector", &sort_vector);
}
```

**`CMakeLists.txt`**

```cmake
cmake_minimum_required(VERSION 3.18)
project(sort_example LANGUAGES CXX)
find_package(Python REQUIRED COMPONENTS Interpreter Development.Module)
find_package(pybind11 CONFIG REQUIRED)
pybind11_add_module(sort_module sort_module.cc)
target_compile_features(sort_module PRIVATE cxx_std_17)
```

Guarda los dos archivos juntos. Desde ese directorio, pasa a [CMake](https://light-city.github.io/stories_things/es/cpp-tools/cmake-essentials/index.md) el intérprete activo y la ruta del paquete pybind11.

```sh
cmake -S . -B build -DPython_EXECUTABLE="$(python -c 'import sys; print(sys.executable)')" \
  -Dpybind11_DIR="$(python -m pybind11 --cmakedir)"
cmake --build build
PYTHONPATH=build python - <<'PYTHON'
import sort_module as s
x = [3, 1, 3, 2]
y = s.sort_vector(x)
assert x == [3, 1, 3, 2] and y == [1, 2, 3, 3]
print(x, y)
PYTHON
```

La salida es `[3, 1, 3, 2] [1, 2, 3, 3]`. Las conversiones de `pybind11/stl.h` copian los elementos entre la lista y el vector, por lo que la entrada permanece intacta. Compara la llamada completa, incluidas las conversiones, con `sorted(x)`.

### ¿Es pybind11 más rápido que `sorted`?

Depende de la entrada. Con 10 000 enteros en orden ascendente ganó `sorted`. Al mezclar los mismos valores ganó la extensión. La medición cubre toda la llamada desde Python, las dos conversiones y la creación de la lista de salida. No aísla el coste de `std::sort`.

Apple M3 · CPython 3.13.2 · Apple Clang 16 · C++17 · pybind11 3.1.0 · Release

| 10,000 × `int` | `sorted` (µs) | `sort_vector` (µs) |
| --- | ---: | ---: |
| `ordered` | 34.0 | 202.4 |
| `shuffled` | 651.8 | 367.8 |

Guarda el código como `bench.py` junto a los dos archivos anteriores. Cada celda muestra la mediana de los tiempos medios por llamada de siete series de 50 llamadas, en microsegundos. La entrada se prepara antes de medir. Repite la prueba con tus datos.

```python
from random import Random
from statistics import median
from timeit import repeat
import sort_module as s

ordered = list(range(10_000))
mixed = ordered.copy()
Random(42).shuffle(mixed)
for label, data in [("ordered", ordered), ("shuffled", mixed)]:
    for fn in (sorted, s.sort_vector):
        before = data.copy()
        assert fn(data) == ordered and data == before
        times = repeat(lambda: fn(data), number=50, repeat=7)
        print(label, fn.__name__, round(median(times) * 1e6 / 50, 1), "us")
```

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build
PYTHONPATH=build python bench.py
```

### Si falla la importación

- `Could not find a package configuration file provided by "pybind11"` — Configura de nuevo con la ruta obtenida al ejecutar `python -m pybind11 --cmakedir`.
- `ModuleNotFoundError` — Comprueba que el módulo está en `build/` y que usas el mismo Python que al compilar.
- `ImportError: dynamic module does not define module export function` — Usa `sort_module` en el objetivo de CMake, en `PYBIND11_MODULE` y en la importación. Python busca `PyInit_sort_module`.

La expansión siguiente ilustra una versión anterior y los detalles internos pueden cambiar. Elige entre FetchContent y la búsqueda del paquete instalado.

[pybind11 · CMake](https://pybind11.readthedocs.io/en/stable/compiling.html) · [pybind11 · STL](https://pybind11.readthedocs.io/en/stable/advanced/cast/stl.html)

## 1. Expansión de la macro

Supongamos: tomamos como ejemplo una ordenación relativamente costosa; si queremos escribir una ordenación en C++ y luego usarla en Python, ¿cómo escribirla?

El programa C++ es bastante sencillo: basta con exponer una interfaz que haga la ordenación, por ejemplo:

```cpp
std::vector<int> sort_vector(const std::vector<int>& input) {
  std::vector<int> result = input;
  std::sort(result.begin(), result.end());
  return result;
}
```

Entonces surge la pregunta: para Pybind11, ¿cómo usar esta interfaz?

Basta usar la macro de pybind11 para definir un módulo; por ejemplo:

```cpp
PYBIND11_MODULE(sort_module, m) {
    m.doc() = "pybind11 example plugin"; // Optional module docstring

    m.def("sort_vector", &sort_vector, "A function that sorts a list of integers");
}
```

Tras la expansión de la macro queda: PyInit_sort_module

Cuando en python hacemos import de la biblioteca xxx, el intérprete de Python carga un módulo de extensión escrito en C/C++ e invoca automáticamente la función de entrada, y esa función de entrada es justamente la PyInit_sort_module siguiente:

```cpp
static ::pybind11::module_::module_def pybind11_module_def_sort_module [[maybe_unused]];

[[maybe_unused]] static void pybind11_init_sort_module(::pybind11::module_ &);

extern "C" [[maybe_unused]] __attribute__((visibility("default"))) PyObject *PyInit_sort_module();

extern "C" __attribute__((visibility("default"))) PyObject *PyInit_sort_module() {
    {
        const char *compiled_ver = "3" "." "11";
        const char *runtime_ver = Py_GetVersion();
        size_t len = std::strlen(compiled_ver);

        if (std::strncmp(runtime_ver, compiled_ver, len) != 0 || (runtime_ver[len] >= '0' && runtime_ver[len] <= '9')) {
            PyErr_Format(PyExc_ImportError,
                         "Python version mismatch: module was compiled for Python %s, "
                         "but the interpreter version is incompatible: %s.",
                         compiled_ver, runtime_ver);
            return nullptr;
        }
    }

    pybind11::detail::get_internals();
    auto m = ::pybind11::module_::create_extension_module("sort_module", nullptr, &pybind11_module_def_sort_module);

    try {
        pybind11_init_sort_module(m);
        return m.ptr();
    } catch (pybind11::error_already_set & e) {
        pybind11::raise_from(e, PyExc_ImportError, "initialization failed");
        return nullptr;
    } catch (const std::exception &e) {
        ::pybind11::set_error(PyExc_ImportError, e.what());
        return nullptr;
    }
}

void pybind11_init_sort_module(::pybind11::module_ & m) {
    m.doc() = "pybind11 example plugin";

    m.def("sort_vector", &sort_vector, "A function that sorts a list of integers");
}

```

Por eso, si no usamos esta macro, al hacer import de la biblioteca obtendremos un error:

```python
>>> import sort_module
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
ImportError: dynamic module does not define module export function (PyInit_sort_module)
```

## 2. CMake + pybind11

El uso de pybind11 en C++ es el siguiente:

- Archivos de cabecera

```cpp
#include <pybind11/pybind11.h>
#include <pybind11/stl.h>
```

- Macro

```
PYBIND11_MODULE(sort_module, m) {
	// 你的实现
}
```

¿Y cómo descargar y enlazar pybind11 en cmake?

Basta con usar el módulo FetchContent; por ejemplo:

```cmake
include(FetchContent)
FetchContent_Declare(
    pybind11
    GIT_REPOSITORY https://github.com/pybind/pybind11.git
    GIT_TAG v3.1.0
)
FetchContent_MakeAvailable(pybind11)
```

Después añade tu módulo en el CMakeLists:

```cmake
pybind11_add_module(sort_module sort_module.cc)
```

cmake descargará pybingd11 por ti y además lo dejará compilado.

## 3. Uso

Lo anterior genera un so; instálalo en el directorio site-packages de python y, al hacer import, se reconocerá. A continuación se demuestra nuestro módulo personalizado:

```python
import sort_module

def test_sort():
    input_list = [5, 2, 3, 1, 4]
    sorted_list = sort_module.sort_vector(input_list)
    print(f"Original list: {input_list}")
    print(f"Sorted list: {sorted_list}")

if __name__ == "__main__":
    test_sort()

```

Ejecución:

```
(base) ➜  build python ../test.py
Original list: [5, 2, 3, 1, 4]
Sorted list: [1, 2, 3, 4, 5]
```
