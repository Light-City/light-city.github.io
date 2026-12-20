# Call C++ from Python with pybind11 and CMake

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-projects/pybind11-python-cpp/) · 2026-12-20

Python can call a C++ function as an ordinary module function. This example builds `sort_module` in a local directory. You can import it without copying a library into `site-packages`.

## Build a working extension in two files

Use an empty directory with Python 3, its development headers, CMake 3.18+ and a C++17 compiler. The commands use a macOS or Linux shell and a single-configuration generator.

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

Create both files in the same directory. Pass the active Python interpreter and its pybind11 package path to [CMake](https://light-city.github.io/stories_things/cpp-tools/cmake-essentials/index.md). Run all commands from that directory.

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

Expected output is `[3, 1, 3, 2] [1, 2, 3, 3]`. The conversions in `pybind11/stl.h` copy elements between Python lists and C++ vectors. Sorting the vector leaves the input list intact. Measure the complete call against `sorted(x)` before claiming a speedup.

### Is pybind11 faster than `sorted`?

It depends on the input. For 10,000 integers in ascending order, `sorted` won. After shuffling the same values, the extension won. This measures a complete call from Python, including both conversions and creation of the result list. It does not isolate the cost of `std::sort`.

Apple M3 · CPython 3.13.2 · Apple Clang 16 · C++17 · pybind11 3.1.0 · Release

| 10,000 × `int` | `sorted` (µs) | `sort_vector` (µs) |
| --- | ---: | ---: |
| `ordered` | 34.0 | 202.4 |
| `shuffled` | 651.8 | 367.8 |

Save this as `bench.py` next to the two files above. Each cell shows the median time per call in microseconds across seven batches of 50 calls. The input is prepared outside the timed loop. Rerun with your own data before choosing an implementation.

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

### If the module fails to load

- `Could not find a package configuration file provided by "pybind11"` — Run `python -m pybind11 --cmakedir` in the active environment and reconfigure with that directory.
- `ModuleNotFoundError` — Check that the extension is in `build/` and use the same Python for the build and the import.
- `ImportError: dynamic module does not define module export function` — Match `sort_module` in the CMake target, `PYBIND11_MODULE` and the import. Python expects `PyInit_sort_module`.

The expanded macro below illustrates an older pybind11 implementation. Generated internals vary by version. The later FetchContent snippet is an alternative to finding an installed pybind11 package, so choose one approach.

[pybind11 · CMake](https://pybind11.readthedocs.io/en/stable/compiling.html) · [pybind11 · STL](https://pybind11.readthedocs.io/en/stable/advanced/cast/stl.html)

## 1. Macro Expansion

Suppose we take a rather time-consuming sort as the example. If we want to write a sort in C++ and then use it in Python, how do we write it?

The C++ program is fairly simple: expose an interface that does the sorting, for example:

```cpp
std::vector<int> sort_vector(const std::vector<int>& input) {
  std::vector<int> result = input;
  std::sort(result.begin(), result.end());
  return result;
}
```

So here comes the question: how does pybind11 use this interface?

Just use a pybind11 macro to define a module, for example:

```cpp
PYBIND11_MODULE(sort_module, m) {
    m.doc() = "pybind11 example plugin"; // Optional module docstring

    m.def("sort_vector", &sort_vector, "A function that sorts a list of integers");
}
```

After the macro expands, it is PyInit_sort_module.

When we import an xxx library in Python, the Python interpreter automatically calls the entry function for loading an extension module written in C/C++, and that entry function is the PyInit_sort_module below:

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

So if we don't use this macro, importing the library will raise an error:

```python
>>> import sort_module
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
ImportError: dynamic module does not define module export function (PyInit_sort_module)
```

## 2. CMake + pybind11

pybind11 is used in C++ as follows:

- Headers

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

So how do you download and link pybind11 in CMake?

Just use the FetchContent module, for example:

```cmake
include(FetchContent)
FetchContent_Declare(
    pybind11
    GIT_REPOSITORY https://github.com/pybind/pybind11.git
    GIT_TAG v3.1.0
)
FetchContent_MakeAvailable(pybind11)
```

Then add your module in CMakeLists:

```cmake
pybind11_add_module(sort_module sort_module.cc)
```

CMake will download pybind11 for you and build it at the same time.

## 3. Usage

The above generates an so file. Install it into Python's site-packages directory, and it will be recognized on import. Below is a demo of our custom module:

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

Run:

```
(base) ➜  build python ../test.py
Original list: [5, 2, 3, 1, 4]
Sorted list: [1, 2, 3, 4, 5]
```
