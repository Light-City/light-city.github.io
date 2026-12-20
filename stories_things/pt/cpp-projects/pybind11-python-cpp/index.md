# Como chamar C++ em Python com pybind11 e CMake

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/pt/cpp-projects/pybind11-python-cpp/) · 2026-12-20

Use `import sort_module` para chamar C++ em Python. Compile o módulo no diretório local sem copiá-lo para `site-packages`.

## Crie uma extensão com dois arquivos

Use um diretório vazio, Python 3 com cabeçalhos de desenvolvimento, CMake 3.18 ou posterior e um compilador C++17. Os comandos usam um terminal do macOS ou Linux e um gerador de configuração única.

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

Salve os dois arquivos juntos. Nesse diretório, passe ao [CMake](https://light-city.github.io/stories_things/pt/cpp-tools/cmake-essentials/index.md) o interpretador ativo e o caminho do pacote pybind11.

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

A saída é `[3, 1, 3, 2] [1, 2, 3, 3]`. As conversões de `pybind11/stl.h` copiam os elementos entre a lista e o vetor, mantendo a entrada intacta. Compare a chamada completa, incluindo as conversões, com `sorted(x)`.

### O pybind11 é mais rápido que `sorted`?

Depende da entrada. Para 10.000 inteiros em ordem crescente, `sorted` foi mais rápido. Após embaralhar os mesmos valores, a extensão venceu. O tempo inclui a chamada completa a partir do Python, as duas conversões e a criação da lista de saída. A medição não isola o custo de `std::sort`.

Apple M3 · CPython 3.13.2 · Apple Clang 16 · C++17 · pybind11 3.1.0 · Release

| 10,000 × `int` | `sorted` (µs) | `sort_vector` (µs) |
| --- | ---: | ---: |
| `ordered` | 34.0 | 202.4 |
| `shuffled` | 651.8 | 367.8 |

Salve o código em `bench.py` junto aos dois arquivos anteriores. Cada célula mostra a mediana das médias por chamada em sete séries de 50 chamadas, em microssegundos. A entrada é criada antes da medição. Repita o teste com seus dados.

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

### Se a importação falhar

- `Could not find a package configuration file provided by "pybind11"` — Configure novamente usando o diretório que `python -m pybind11 --cmakedir` informa.
- `ModuleNotFoundError` — Confira se o módulo está em `build/` e se o Python é o mesmo usado na compilação.
- `ImportError: dynamic module does not define module export function` — Use `sort_module` no alvo do CMake, em `PYBIND11_MODULE` e na importação. O Python procura `PyInit_sort_module`.

A expansão abaixo ilustra uma versão antiga. Os detalhes internos mudam entre versões. Escolha entre FetchContent e a busca do pacote instalado.

[pybind11 · CMake](https://pybind11.readthedocs.io/en/stable/compiling.html) · [pybind11 · STL](https://pybind11.readthedocs.io/en/stable/advanced/cast/stl.html)

## 1.Expansão da macro

Suponha: tomando como exemplo uma ordenação demorada, se quisermos escrever uma ordenação em C++ e depois usá-la em Python, como escrevê-la?

O programa C++ é bem simples: basta expor uma interface que faça a ordenação, por exemplo:

```cpp
std::vector<int> sort_vector(const std::vector<int>& input) {
  std::vector<int> result = input;
  std::sort(result.begin(), result.end());
  return result;
}
```
Então surge a questão: para o Pybind11, como usar essa interface?

Basta usar a macro do pybind11 para definir um módulo, por exemplo:

```cpp
PYBIND11_MODULE(sort_module, m) {
    m.doc() = "pybind11 example plugin"; // Optional module docstring

    m.def("sort_vector", &sort_vector, "A function that sorts a list of integers");
}
```
Após a expansão da macro, obtém-se: PyInit_sort_module

Quando fazemos import de uma biblioteca xxx em python, o interpretador Python, ao carregar um módulo de extensão escrito em C/C++, chama automaticamente uma função de entrada — e essa função de entrada é a PyInit_sort_module abaixo:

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
Portanto, se não usarmos essa macro, ao fazer import da biblioteca ocorrerá um erro:

```python
>>> import sort_module
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
ImportError: dynamic module does not define module export function (PyInit_sort_module)
```
## 2.CMake + pybind11

O uso do pybind11 em C++ é o seguinte:

- Arquivos de cabeçalho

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
Então, como baixar e vincular o pybind11 no cmake?

Basta usar o módulo FetchContent, por exemplo:

```cmake
include(FetchContent)
FetchContent_Declare(
    pybind11
    GIT_REPOSITORY https://github.com/pybind/pybind11.git
    GIT_TAG v3.1.0
)
FetchContent_MakeAvailable(pybind11)
```
Em seguida, adicione o seu módulo no CMakeLists:

```cmake
pybind11_add_module(sort_module sort_module.cc)
```
O cmake baixará o pybind11 para você e o compilará ao mesmo tempo.

## 3.Uso

O acima gera um so, que é instalado no diretório site-packages do python e, assim, reconhecido no import; a seguir, demonstramos o nosso módulo personalizado:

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
Execução:

```
(base) ➜  build python ../test.py
Original list: [5, 2, 3, 1, 4]
Sorted list: [1, 2, 3, 4, 5]
```
