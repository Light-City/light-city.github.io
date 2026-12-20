# C++ マクロと条件付きコンパイル

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ja/cpp-things/macro/) · 2026-12-20

`VERSION` を `7` と定義しても、`RAW_STR(VERSION)` の結果は `"VERSION"` です。`#` や `##` に接する引数は、その段階では展開されません。先に値を展開するには、外側にもう一つマクロを置きます。

| 記法 | 働き | 例 |
| --- | --- | --- |
| `#x` | 引数を文字列リテラルにする | `RAW_STR(VERSION)` → `"VERSION"` |
| `a ## b` | 二つのトークンを一つにする | `CAT(api_, VERSION)` → `api_7` |
| `\` | 指令を次の行に続ける | `do { … } while (0)` |

## `-E` で展開結果を見る

`expand.cpp` として保存します。最初のコマンドは GCC または Clang の前処理だけを実行し、`-P` で行番号の情報を省きます。次のコマンドで別々の変数が作られたことを確かめます。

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

前処理後の冒頭の宣言は次のようになります。実行時の出力はなく、終了コードは 0 です。

```cpp
const char* raw = "VERSION";
const char* value = "7";
const char* spaces = "a + b";
int api_VERSION = 1;
int api_7 = 2;
```

### `#` による文字列化

`RAW_STR` は引数の表記をそのまま使います。`STR(VERSION)` では外側で `7` に展開してから `RAW_STR(7)` を処理します。前後の空白は除かれ、トークン間の連続した空白は一つになります。文字列リテラル内の空白は残ります。

### `##` によるトークン連結

`RAW_CAT(api_, VERSION)` なら `api_VERSION`、`CAT(api_, VERSION)` なら `RAW_CAT(api_, 7)` を経て `api_7` になります。作った識別子で変数を新しく宣言できます。結果がマクロ名なら再走査時に展開されます。`x` と `+` のように一つの有効な前処理トークンにならない組は連結できません。

### バックスラッシュで改行を継続する

継続する行の末尾に `\` を置き、直後で改行します。前処理で両方の文字が除かれるので、トークンを区切る空白は必要に応じて残します。

## 複数の文を `do { … } while (0)` で囲む理由

`if` と `else` の間に `TRACE(++count);` を一文として置きます。`trace.cpp` に保存して `c++ -std=c++17 trace.cpp -o trace && ./trace` を実行します。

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

出力は `++count = 5` です。最初の引数は文字列化され、二つ目の `printf` だけが値を増やします。`%d` に合わせて `int` を使っています。

### 波括弧だけでは何が起きるか

二文をそのまま展開すると二文目は `if` の外です。波括弧で囲むだけだと呼び出し側のセミコロンが `else` の前に空文を作ります。`do` は一度実行され、呼び出し側のセミコロンで完結します。定義の末尾には付けません。

### 制御の移動と後処理

`break` はこのループを抜け、`continue` は偽の条件に進みます。外側のループは直接制御できません。リソースの解放には [RAII](https://light-city.github.io/stories_things/ja/cpp-idioms/raii/index.md) が適しています。

### ログを無効にするとどうなるか

`#define TRACE(x) do {} while (0)` にすると引数は評価されず、`count` は 4 のままです。必須の `++count;` はマクロの外に出します。

### 多重評価と名前の隠蔽

`#define SQUARE(x) ((x) * (x))` は括弧があっても引数を二度使います。`i++` では順序付けられない変更が起きます。計算には [inline 関数](https://light-city.github.io/stories_things/ja/cpp-things/inline/index.md) が便利です。ブロック内の局所変数でも引数に含まれる名前を隠し得ます。

## 値が 0 のときの `#if` と `#ifdef`

`flag.cpp` として保存し、未定義、0、1 の順に試します。`#ifdef` は定義の有無だけを調べ、二番目の条件は値も調べます。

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

| オプション | `#ifdef FEATURE` | `#if defined(FEATURE) && FEATURE` | 出力順 |
| --- | --- | --- | --- |
| 指定なし | ✗ | ✗ | 出力なし |
| `-DFEATURE=0` | ✓ | ✗ | `defined` |
| `-DFEATURE=1` | ✓ | ✓ | `defined` → `enabled` |

値を判定するなら数値を指定します。`#define FEATURE` だけでは演算の右辺が空になります。[GCC のオプション](https://light-city.github.io/stories_things/ja/cpp-tools/gcc-flags-guide/index.md)と [assert と NDEBUG](https://light-city.github.io/stories_things/ja/cpp-things/assert/index.md) も参照してください。

## 資料とコード

- [GCC · Stringizing](https://gcc.gnu.org/onlinedocs/cpp/Stringizing.html) · [Concatenation](https://gcc.gnu.org/onlinedocs/cpp/Concatenation.html) · [Swallowing the Semicolon](https://gcc.gnu.org/onlinedocs/cpp/Swallowing-the-Semicolon.html)
- CPlusPlusThings · [sig_examp.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/sig_examp.cpp) · [do_while.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/do_while.cpp)
- [do … while (0) · cnblogs](https://www.cnblogs.com/lizhenghn/p/3674430.html)

## 著者について

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
