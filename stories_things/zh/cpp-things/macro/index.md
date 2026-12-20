# C++ 宏定义与条件编译

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/macro/) · 2026-12-20

明明定义了 `VERSION` 为 `7`，为什么 `RAW_STR(VERSION)` 得到的却是 `"VERSION"`？参数紧挨着 `#` 或 `##` 时，这一步保留参数原有的标记。想先得到数值，再转成字符串或拼出变量名，可以在外面再包一层宏。

| 写法 | 作用 | 示例 |
| --- | --- | --- |
| `#x` | 把参数的标记序列转为字符串字面量 | `RAW_STR(VERSION)` → `"VERSION"` |
| `a ## b` | 把两个标记拼成一个 | `CAT(api_, VERSION)` → `api_7` |
| `\` | 将一条指令续写到下一行 | `do { … } while (0)` |

## 用 `-E` 直接查看宏展开

把代码保存为 `expand.cpp`。第一条命令让 GCC 或 Clang 在预处理后停止，`-P` 去掉行号标记。第二条命令编译并运行，验证两种写法确实声明了两个不同的变量。

```cpp
#define VERSION 7
#define RAW_STR(x) #x
#define STR(x) RAW_STR(x)
#define RAW_CAT(a, b) a ## b
#define CAT(a, b) RAW_CAT(a, b)

const char* raw = RAW_STR(VERSION);
const char* value = STR(VERSION);
const char* spaces = RAW_STR(  a   +    b  );
int RAW_CAT(api_, VERSION) = 1;
int CAT(api_, VERSION) = 2;

int main() {
    return api_VERSION + api_7 == 3 ? 0 : 1;
}
```

```sh
c++ -std=c++17 -E -P expand.cpp
c++ -std=c++17 expand.cpp -o expand && ./expand
```

预处理结果的前五条声明如下。程序运行后没有输出，退出码为 0。

```cpp
const char* raw = "VERSION";
const char* value = "7";
const char* spaces = "a + b";
int api_VERSION = 1;
int api_7 = 2;
```

### `#` 字符串化，什么时候需要两层宏？

`RAW_STR(VERSION)` 直接把收到的拼写放进引号。`STR(VERSION)` 则先在外层把 `VERSION` 展开成 `7`，再调用 `RAW_STR(7)`。字符串化会去掉参数两端的空白，把标记之间连续的空白折叠成一个空格。字符串字面量内部的空格会保留。

### `##` 标记拼接，变量必须提前定义吗？

`RAW_CAT(api_, VERSION)` 得到 `api_VERSION`。多包一层的 `CAT` 先得到 `RAW_CAT(api_, 7)`，再拼成 `api_7`。上例就用拼接结果声明了两个新变量。若拼出的名字本身是宏，重新扫描时还可以继续展开。拼接结果必须是单个合法的预处理标记，例如 `x` 和 `+` 就无法拼成一个标记。

### 反斜杠续行

需要续行时把 `\` 放在行尾。为兼容不同编译器，让它紧挨换行符。预处理器会先删除这对字符，再解析指令。只有需要隔开标记的位置才要保留空白。

## 多语句宏为什么要用 `do { … } while (0)`？

调用方希望 `TRACE(++count);` 像一条普通语句，放在 `if` 和 `else` 之间也成立。保存为 `trace.cpp`，运行 `c++ -std=c++17 trace.cpp -o trace && ./trace`。

```cpp
#include <cstdio>

#define TRACE(x) do {                   \
    std::printf("%s = ", #x);           \
    std::printf("%d\n", (x));           \
} while (0)

int main() {
    int count = 4;
    if (count > 0)
        TRACE(++count);
    else
        std::puts("empty");
    return count == 5 ? 0 : 1;
}
```

输出为 `++count = 5`。第一个参数只做字符串化，只有第二次 `printf` 的实参执行了递增。示例使用 `int`，与 `%d` 匹配。

### 只加一对大括号会怎样？

直接展开两条语句，只有第一条受 `if` 控制。加上大括号后，调用处的分号又会在 `else` 前插入一条空语句。`do` 循环执行一次，调用处的分号正好补全循环语法。宏定义末尾不要再带分号。

### 控制流与清理

宏里的 `break` 退出的是这个临时循环，`continue` 则跳到恒假的循环条件。两者都无法直接控制调用处的外层循环。资源清理可以交给 [RAII 对象](https://light-city.github.io/stories_things/zh/cpp-idioms/raii/index.md)。

### 关闭日志后，递增还会发生吗？

如果把日志改为 `#define TRACE(x) do {} while (0)`，宏不会求值 `x`，同样的调用会让 `count` 停在 4。业务依赖这次递增时，请把 `++count;` 移到日志之外。

### 重复求值与变量遮蔽

`#define SQUARE(x) ((x) * (x))` 用括号保证了优先级，参数仍会出现两次。传入 `i++` 会造成未定序的多次修改。普通算术运算优先写成[内联函数](https://light-city.github.io/stories_things/zh/cpp-things/inline/index.md)。大括号能限制局部变量的作用域，宏内部的同名变量仍可能遮蔽传入的名字。

## 宏定义为 0 时，`#if` 和 `#ifdef` 有什么区别？

把程序保存为 `flag.cpp`，分别测试未定义、定义为 0、定义为 1。`#ifdef` 只检查名字是否存在，第二个条件还会检查它的值。

```cpp
#include <cstdio>

int main() {
#ifdef FEATURE
    std::puts("defined");
#endif
#if defined(FEATURE) && FEATURE
    std::puts("enabled");
#endif
}
```

```sh
c++ -std=c++17 flag.cpp -o flag && ./flag
c++ -std=c++17 -DFEATURE=0 flag.cpp -o flag && ./flag
c++ -std=c++17 -DFEATURE=1 flag.cpp -o flag && ./flag
```

| 编译选项 | `#ifdef FEATURE` | `#if defined(FEATURE) && FEATURE` | 逐行输出 |
| --- | --- | --- | --- |
| 不传参数 | ✗ | ✗ | 无输出 |
| `-DFEATURE=0` | ✓ | ✗ | `defined` |
| `-DFEATURE=1` | ✓ | ✓ | `defined` → `enabled` |

这类开关应约定为数值。只写 `#define FEATURE` 会让第二个条件缺少操作数。更多构建选项见 [GCC 编译参数](https://light-city.github.io/stories_things/zh/cpp-tools/gcc-flags-guide/index.md)，另一个只检查宏是否存在的例子见 [assert 与 NDEBUG](https://light-city.github.io/stories_things/zh/cpp-things/assert/index.md)。

## 参考资料与仓库示例

- [GCC · Stringizing](https://gcc.gnu.org/onlinedocs/cpp/Stringizing.html) · [Concatenation](https://gcc.gnu.org/onlinedocs/cpp/Concatenation.html) · [Swallowing the Semicolon](https://gcc.gnu.org/onlinedocs/cpp/Swallowing-the-Semicolon.html)
- CPlusPlusThings · [sig_examp.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/sig_examp.cpp) · [do_while.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/do_while.cpp)
- [do … while (0) · cnblogs](https://www.cnblogs.com/lizhenghn/p/3674430.html)

## 关于作者

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
