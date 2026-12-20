# 用 pybind11 和 CMake 从 Python 调用 C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-projects/pybind11-python-cpp/) · 2026-12-20

在 Python 中用 `import sort_module` 就能调用 C++ 函数。这里把扩展构建在项目目录里，不用手动复制到 `site-packages`。

## 两个文件跑通第一个扩展

准备一个空目录、Python 3 及开发头文件、CMake 3.18 以上版本和支持 C++17 的编译器。以下命令适用于 macOS 或 Linux，使用单配置生成器。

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

将两个文件保存在同一目录。把当前虚拟环境的 Python 解释器和 pybind11 包路径传给 [CMake](https://light-city.github.io/stories_things/zh/cpp-tools/cmake-essentials/index.md)，在此目录下执行以下命令。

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

预期输出为 `[3, 1, 3, 2] [1, 2, 3, 3]`。`pybind11/stl.h` 在 Python 列表和 C++ 向量之间转换时会复制元素，所以排序后输入列表保持原样。要判断是否加速，应把转换和调用耗时一起算进去，与 `sorted(x)` 对照。

### 用 pybind11 排序一定比 `sorted` 快吗？

取决于输入。同样的 10,000 个整数，升序排列时 Python 的 `sorted` 更快，打乱后则是 C++ 扩展更快。计时覆盖一次完整的 Python 调用，包括列表与向量的双向转换和返回列表的创建，不能用来单独判断 `std::sort` 的性能。

Apple M3 · CPython 3.13.2 · Apple Clang 16 · C++17 · pybind11 3.1.0 · Release

| 10,000 × `int` | `sorted` (µs) | `sort_vector` (µs) |
| --- | ---: | ---: |
| `ordered` | 34.0 | 202.4 |
| `shuffled` | 651.8 | 367.8 |

把下面的代码保存为前两个文件同目录下的 `bench.py`。输入在计时前生成，每组调用 50 次，共测 7 组。表中为各组单次平均耗时的中位数，单位是微秒。选型前请用自己的数据复测。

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

### 导入失败时从哪里查起？

- `Could not find a package configuration file provided by "pybind11"` — 在当前环境运行 `python -m pybind11 --cmakedir`，把输出的目录传给 CMake 重新配置。
- `ModuleNotFoundError` — 检查扩展文件是否位于 `build/`，并确认构建和导入使用同一个 Python。
- `ImportError: dynamic module does not define module export function` — 核对 CMake 目标、`PYBIND11_MODULE` 和 import 中的 `sort_module` 是否一致。Python 会查找 `PyInit_sort_module`。

下文的宏展开来自较早的 pybind11 版本，具体实现随版本变化。后面的 FetchContent 方案与上面的本地包查找方式二选一即可。

[pybind11 · CMake](https://pybind11.readthedocs.io/en/stable/compiling.html) · [pybind11 · STL](https://pybind11.readthedocs.io/en/stable/advanced/cast/stl.html)

## 1.宏展开

假设：我们以比较耗时的排序为例，如果我们想在C++中写一个排序，然后在Python中去使用它，怎么去写呢？

C++程序是比较简单的，对外暴露一个接口里面做排序即可，例如：

```cpp
std::vector<int> sort_vector(const std::vector<int>& input) {
  std::vector<int> result = input;
  std::sort(result.begin(), result.end());
  return result;
}
```

那么问题来了，对于Pybind11来说，如何使用这个接口呢？

使用pybind11的宏即可定义一个模块，例如：

```cpp
PYBIND11_MODULE(sort_module, m) {
    m.doc() = "pybind11 example plugin"; // Optional module docstring

    m.def("sort_vector", &sort_vector, "A function that sorts a list of integers");
}
```

宏展开之后是：PyInit_sort_module

当我们在python当中import xxx库的时候，Python 解释器会去加载一个 C/C++ 编写的扩展模块时自动调用的入口函数，而这个入口函数就是下面的PyInit_sort_module：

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

所以，如果我们不去使用这个宏，在import库的时候会报错：

```python
>>> import sort_module
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
ImportError: dynamic module does not define module export function (PyInit_sort_module)
```

## 2.CMake + pybind11

pybind11在C++中的使用如下：

- 头文件

```cpp
#include <pybind11/pybind11.h>
#include <pybind11/stl.h>
```

- 宏

```
PYBIND11_MODULE(sort_module, m) {
	// 你的实现
}
```

那么如何在cmake中下载并链接pybind11呢？

只需要使用FetchContent模块即可，例如：

```cmake
include(FetchContent)
FetchContent_Declare(
    pybind11
    GIT_REPOSITORY https://github.com/pybind/pybind11.git
    GIT_TAG v3.1.0
)
FetchContent_MakeAvailable(pybind11)
```

然后在CMakeLists中加入你的模块即可：

```cmake
pybind11_add_module(sort_module sort_module.cc)
```

cmake将会帮你下载pybingd11，同时编译好。

## 3.使用

上面会生成一个so，install到python的site-packages目录，然后import的时候便会识别，如下演示我们自定义的模块：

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

运行：

```
(base) ➜  build python ../test.py
Original list: [5, 2, 3, 1, 4]
Sorted list: [1, 2, 3, 4, 5]
```
