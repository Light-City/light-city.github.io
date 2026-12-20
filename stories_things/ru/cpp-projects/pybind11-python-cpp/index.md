# Как вызвать C++ из Python с помощью pybind11 и CMake

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-projects/pybind11-python-cpp/) · 2026-12-20

После `import sort_module` можно вызвать функцию C++ из Python. Расширение собирается в локальном каталоге, копировать его в `site-packages` не нужно.

## Сборка расширения из двух файлов

Понадобятся пустой каталог, Python 3 с заголовочными файлами, CMake 3.18 или новее и компилятор C++17. Команды используют оболочку macOS или Linux и одноконфигурационный генератор.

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

Сохраните оба файла в одном каталоге. Из него передайте [CMake](https://light-city.github.io/stories_things/ru/cpp-tools/cmake-essentials/index.md) путь к активному интерпретатору и каталогу пакета pybind11.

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

Результат — `[3, 1, 3, 2] [1, 2, 3, 3]`. Преобразования в `pybind11/stl.h` копируют элементы между списком и вектором. Входной список остаётся без изменений. Сравните полное время вызова вместе с преобразованиями с `sorted(x)`.

### Всегда ли pybind11 быстрее `sorted`?

Результат зависит от входных данных. На 10 000 целых чисел в порядке возрастания быстрее оказался `sorted`, а после перемешивания тех же значений — расширение. Измеряется весь вызов из Python, включая оба преобразования и создание списка результата. Это не замер отдельного вызова `std::sort`.

Apple M3 · CPython 3.13.2 · Apple Clang 16 · C++17 · pybind11 3.1.0 · Release

| 10,000 × `int` | `sorted` (µs) | `sort_vector` (µs) |
| --- | ---: | ---: |
| `ordered` | 34.0 | 202.4 |
| `shuffled` | 651.8 | 367.8 |

Сохраните код в `bench.py` рядом с двумя предыдущими файлами. В таблице приведена медиана среднего времени одного вызова по семи сериям из 50 вызовов в микросекундах. Данные готовятся до начала замера. Повторите тест на своих данных.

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

### Если импорт не удался

- `Could not find a package configuration file provided by "pybind11"` — Повторите настройку с каталогом, который выводит `python -m pybind11 --cmakedir`.
- `ModuleNotFoundError` — Убедитесь, что модуль находится в `build/` и используется тот же Python, что при сборке.
- `ImportError: dynamic module does not define module export function` — Имя `sort_module` должно совпадать в цели CMake, в `PYBIND11_MODULE` и при импорте. Python ищет `PyInit_sort_module`.

Пример раскрытия макроса ниже относится к старой версии. Реализация может меняться. Выберите один способ подключения зависимости, FetchContent или поиск установленного пакета.

[pybind11 · CMake](https://pybind11.readthedocs.io/en/stable/compiling.html) · [pybind11 · STL](https://pybind11.readthedocs.io/en/stable/advanced/cast/stl.html)

## 1. Раскрытие макроса

Предположим: возьмём в качестве примера довольно трудоёмкую сортировку — если мы хотим написать сортировку на C++, а затем использовать её из Python, как это сделать?

C++-программа довольно проста: наружу выставляем интерфейс, внутри которого делается сортировка, например:

```cpp
std::vector<int> sort_vector(const std::vector<int>& input) {
  std::vector<int> result = input;
  std::sort(result.begin(), result.end());
  return result;
}
```
Но вот вопрос: как использовать этот интерфейс с Pybind11?

Достаточно определить модуль с помощью макроса pybind11, например:

```cpp
PYBIND11_MODULE(sort_module, m) {
    m.doc() = "pybind11 example plugin"; // Optional module docstring

    m.def("sort_vector", &sort_vector, "A function that sorts a list of integers");
}
```
После раскрытия макроса получается: PyInit_sort_module

Когда мы в python делаем import xxx-библиотеки, интерпретатор Python автоматически вызывает функцию-вход при загрузке расширения, написанного на C/C++, и этой функцией-входом является приведённый ниже PyInit_sort_module:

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
Поэтому, если не использовать этот макрос, при import библиотеки будет ошибка:

```python
>>> import sort_module
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
ImportError: dynamic module does not define module export function (PyInit_sort_module)
```
## 2. CMake + pybind11

Использование pybind11 в C++ выглядит так:

- Заголовочные файлы

```cpp
#include <pybind11/pybind11.h>
#include <pybind11/stl.h>
```
- Макрос

```
PYBIND11_MODULE(sort_module, m) {
	// 你的实现
}
```
Как же скачать и слинковать pybind11 в cmake?

Достаточно использовать модуль FetchContent, например:

```cmake
include(FetchContent)
FetchContent_Declare(
    pybind11
    GIT_REPOSITORY https://github.com/pybind/pybind11.git
    GIT_TAG v3.1.0
)
FetchContent_MakeAvailable(pybind11)
```
Затем добавьте ваш модуль в CMakeLists:

```cmake
pybind11_add_module(sort_module sort_module.cc)
```
cmake сам скачает pybingd11 и заодно соберёт его.

## 3. Использование

Выше будет сгенерирован so, установленный в каталог site-packages python'а, и при import он будет распознан; ниже демонстрация нашего собственного модуля:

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
Запуск:

```
(base) ➜  build python ../test.py
Original list: [5, 2, 3, 1, 4]
Sorted list: [1, 2, 3, 4, 5]
```
