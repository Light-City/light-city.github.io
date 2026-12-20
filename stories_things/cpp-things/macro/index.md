# C++ macros and conditional compilation

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/macro/) · 2026-12-20

Why does `RAW_STR(VERSION)` print the word `VERSION` when you defined it as `7`? An argument next to `#` or `##` keeps its original tokens at that step. To use its expanded value, pass it through a second macro. You can see the difference without a debugger.

| Syntax | What it does | Example |
| --- | --- | --- |
| `#x` | Turns argument tokens into a string literal | `RAW_STR(VERSION)` → `"VERSION"` |
| `a ## b` | Joins two tokens into one | `CAT(api_, VERSION)` → `api_7` |
| `\` | Continues a directive across lines | `do { … } while (0)` |

## Inspect macro expansion with `-E`

Save this as `expand.cpp`. The first command asks GCC or Clang to stop after preprocessing and hide line markers. The second builds the result and checks that the two variables have distinct names.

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

The first five declarations in the preprocessed file look like this. The executable exits with status 0 and prints nothing.

```cpp
const char* raw = "VERSION";
const char* value = "7";
const char* spaces = "a + b";
int api_VERSION = 1;
int api_7 = 2;
```

### Stringification with `#`

`RAW_STR(VERSION)` quotes the spelling it receives. With `STR(VERSION)`, the outer macro first expands `VERSION` to `7` and passes `RAW_STR(7)` to the next step. Stringification removes surrounding whitespace and collapses whitespace between tokens. Spaces inside a quoted string are preserved.

### Token pasting with `##`

`RAW_CAT(api_, VERSION)` forms `api_VERSION`. The extra level in `CAT` produces `RAW_CAT(api_, 7)`, then `api_7`. A pasted identifier can introduce a new variable, as both declarations do here. It can also be a macro name that is expanded on rescan. The two tokens must form one valid preprocessing token. Pasting `x` and `+` fails that test.

### Continue a directive with a backslash

Put `\` at the end of each continued line. Keep it immediately before the newline for portability. Leave whitespace where tokens must stay separate. The preprocessor removes the backslash and newline before it reads the directive.

## Why wrap a multi-statement macro in `do { … } while (0)`?

The caller expects `TRACE(++count);` to behave like one statement, including when it sits between `if` and `else`. Save this as `trace.cpp` and run `c++ -std=c++17 trace.cpp -o trace && ./trace`.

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

The output is `++count = 5`. The first occurrence is stringified, so only the expression passed to the second `printf` increments the counter. This example accepts an `int` to match `%d`.

### What breaks with plain braces?

A bare pair of statements lets the second escape the `if`. Braces group them, but the caller’s semicolon then leaves an empty statement before `else`. The `do` loop runs once and consumes that semicolon. Leave the final semicolon out of the definition.

### Control flow and cleanup

A `break` inside the macro exits the synthetic loop. A `continue` jumps to its false condition. Neither controls an enclosing loop as the caller might expect. For ordinary resource cleanup, prefer [RAII](https://light-city.github.io/stories_things/cpp-idioms/raii/index.md).

### What happens when tracing is off?

A disabled `#define TRACE(x) do {} while (0)` never evaluates `x`. With it, the same call leaves `count` at 4. Move `++count;` outside the macro if the program depends on it.

### Repeated evaluation and local names

Parentheses fix operator precedence but cannot make `#define SQUARE(x) ((x) * (x))` evaluate `x` once. Passing `i++` causes unsequenced modifications. Prefer an [inline function](https://light-city.github.io/stories_things/cpp-things/inline/index.md) for arithmetic. A block scopes local names, but a macro can still shadow an identifier in its argument.

## `#if` vs `#ifdef` when a flag is zero

Save this as `flag.cpp`. Run the same program with no definition, then with the numeric values 0 and 1. `#ifdef` checks only whether the name is defined. The second test also checks its value.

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

| Compiler option | `#ifdef FEATURE` | `#if defined(FEATURE) && FEATURE` | Lines printed |
| --- | --- | --- | --- |
| No flag | ✗ | ✗ | No output |
| `-DFEATURE=0` | ✓ | ✗ | `defined` |
| `-DFEATURE=1` | ✓ | ✓ | `defined` → `enabled` |

Use a numeric contract for feature flags. An empty definition such as `#define FEATURE` supplies no operand for the second test. See [GCC compiler options](https://light-city.github.io/stories_things/cpp-tools/gcc-flags-guide/index.md) for more build flags and [assert and NDEBUG](https://light-city.github.io/stories_things/cpp-things/assert/index.md) for another presence-based switch.

## Source and further reading

- [GCC · Stringizing](https://gcc.gnu.org/onlinedocs/cpp/Stringizing.html) · [Concatenation](https://gcc.gnu.org/onlinedocs/cpp/Concatenation.html) · [Swallowing the Semicolon](https://gcc.gnu.org/onlinedocs/cpp/Swallowing-the-Semicolon.html)
- CPlusPlusThings · [sig_examp.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/sig_examp.cpp) · [do_while.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/do_while.cpp)
- [do … while (0) · cnblogs](https://www.cnblogs.com/lizhenghn/p/3674430.html)

## About the author

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
