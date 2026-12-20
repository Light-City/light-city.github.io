# pybind11 と CMake で Python から C++ を呼び出す

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ja/cpp-projects/pybind11-python-cpp/) · 2026-12-20

Python から `import sort_module` で C++ 関数を呼べます。拡張はローカルでビルドし、`site-packages` へのコピーは不要です。

## 二つのファイルで拡張を作る

空のディレクトリに Python 3 と開発用ヘッダ、CMake 3.18 以上、C++17 対応コンパイラを用意します。macOS または Linux のシェルと単一構成ジェネレータを使います。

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

両方のファイルを同じディレクトリに置き、その場所で実行します。仮想環境の Python と pybind11 のパスを [CMake](https://light-city.github.io/stories_things/ja/cpp-tools/cmake-essentials/index.md) に渡します。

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

出力は `[3, 1, 3, 2] [1, 2, 3, 3]` です。`pybind11/stl.h` がリストとベクタの間で要素をコピーするので、元のリストは変わりません。変換を含む呼び出し全体を `sorted(x)` と比較してください。

### pybind11 は `sorted` より速いのか？

入力によって結果が変わります。整数 10,000 個を昇順で渡すと `sorted` が速く、同じ値をシャッフルすると拡張モジュールが速くなりました。双方向の変換と結果リストの生成を含む Python からの呼び出し全体を測定しており、`std::sort` 単体の測定ではありません。

Apple M3 · CPython 3.13.2 · Apple Clang 16 · C++17 · pybind11 3.1.0 · Release

| 10,000 × `int` | `sorted` (µs) | `sort_vector` (µs) |
| --- | ---: | ---: |
| `ordered` | 34.0 | 202.4 |
| `shuffled` | 651.8 | 367.8 |

先ほどの 2 ファイルと同じディレクトリに `bench.py` として保存します。入力を計測前に用意し、50 回の呼び出しを 7 セット実行します。表は各セットで計算した 1 回あたりの平均時間の中央値で、単位はマイクロ秒です。実際のデータでも試してください。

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

### インポートできないとき

- `Could not find a package configuration file provided by "pybind11"` — `python -m pybind11 --cmakedir` で得たディレクトリを指定して再構成します。
- `ModuleNotFoundError` — 拡張が `build/` 内にあり、ビルド時と同じ Python で実行しているか確認します。
- `ImportError: dynamic module does not define module export function` — CMake のターゲット、`PYBIND11_MODULE`、import で `sort_module` に統一します。Python は `PyInit_sort_module` を探します。

下の展開例は旧版の内部実装です。詳細は版によって変わります。後述の FetchContent とインストール済みパッケージの検索はどちらか一方を使います。

[pybind11 · CMake](https://pybind11.readthedocs.io/en/stable/compiling.html) · [pybind11 · STL](https://pybind11.readthedocs.io/en/stable/advanced/cast/stl.html)

## 1.マクロ展開

仮定として、比較的時間のかかるソートを例にします。C++ でソートを書き、それを Python で使いたい場合、どう書けばよいでしょうか？

C++ のプログラムは非常にシンプルで、外部に 1 つのインターフェースを公開し、その中でソートを行えばよいのです。例えば：

```cpp
std::vector<int> sort_vector(const std::vector<int>& input) {
  std::vector<int> result = input;
  std::sort(result.begin(), result.end());
  return result;
}
```

そこで問題です。Pybind11 では、このインターフェースをどのように使うのでしょうか？

pybind11 のマクロを使えばモジュールを 1 つ定義できます。例えば：

```cpp
PYBIND11_MODULE(sort_module, m) {
    m.doc() = "pybind11 example plugin"; // Optional module docstring

    m.def("sort_vector", &sort_vector, "A function that sorts a list of integers");
}
```

マクロ展開の結果は：PyInit_sort_module です。

python で xxx ライブラリを import するとき、Python インタプリタは C/C++ で書かれた拡張モジュールをロードする際に自動的に呼び出される入口関数があり、その入口関数が次の PyInit_sort_module です：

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

そのため、このマクロを使わないと、ライブラリを import するときにエラーになります：

```python
>>> import sort_module
Traceback (most recent call last):
  File "<stdin>", line 1, in <module>
ImportError: dynamic module does not define module export function (PyInit_sort_module)
```

## 2.CMake + pybind11

C++ での pybind11 の使用は次のとおりです：

- ヘッダファイル

```cpp
#include <pybind11/pybind11.h>
#include <pybind11/stl.h>
```

- マクロ

```
PYBIND11_MODULE(sort_module, m) {
	// 你的实现
}
```

では、cmake で pybind11 をダウンロードしてリンクするにはどうすればよいでしょうか？

FetchContent モジュールを使うだけです。例えば：

```cmake
include(FetchContent)
FetchContent_Declare(
    pybind11
    GIT_REPOSITORY https://github.com/pybind/pybind11.git
    GIT_TAG v3.1.0
)
FetchContent_MakeAvailable(pybind11)
```

次に CMakeLists に自分のモジュールを追加するだけです：

```cmake
pybind11_add_module(sort_module sort_module.cc)
```

cmake が pybingd11 のダウンロードとコンパイルまで行ってくれます。

## 3.使用

上の手順で so が 1 つ生成されるので、python の site-packages ディレクトリに install すると、import の際に認識されます。以下は自作モジュールのデモです：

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

実行：

```
(base) ➜  build python ../test.py
Original list: [5, 2, 3, 1, 4]
Sorted list: [1, 2, 3, 4, 5]
```
