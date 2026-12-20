# C++ मैक्रो और सशर्त संकलन

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/hi/cpp-things/macro/) · 2026-12-20

`VERSION` का मान `7` है, फिर भी `RAW_STR(VERSION)` से `"VERSION"` मिलता है। इस चरण में `#` या `##` के पास वाले आर्ग्युमेंट के मूल टोकन बने रहते हैं। पहले मान निकालने के लिए एक बाहरी मैक्रो जोड़ें।

| लिखावट | काम | उदाहरण |
| --- | --- | --- |
| `#x` | टोकन को स्ट्रिंग लिटरल में बदलना | `RAW_STR(VERSION)` → `"VERSION"` |
| `a ## b` | दो टोकन को एक में जोड़ना | `CAT(api_, VERSION)` → `api_7` |
| `\` | निर्देश अगली पंक्ति में जारी रखना | `do { … } while (0)` |

## `-E` से विस्तार देखें

इसे `expand.cpp` में सहेजें। पहला कमांड GCC या Clang का प्रीप्रोसेसर चलाता है और `-P` से लाइन मार्कर हटा देता है। दूसरा जाँचता है कि दोनों वेरिएबल अलग हैं।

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

प्रीप्रोसेसिंग के बाद पहली पाँच घोषणाएँ ऐसी दिखती हैं। प्रोग्राम बिना कुछ छापे कोड 0 के साथ समाप्त होता है।

```cpp
const char* raw = "VERSION";
const char* value = "7";
const char* spaces = "a + b";
int api_VERSION = 1;
int api_7 = 2;
```

### `#` से स्ट्रिंग बनाना

`RAW_STR` को आर्ग्युमेंट जैसे लिखा गया था वैसे ही मिलता है। `STR(VERSION)` में पहले बाहरी मैक्रो `VERSION` को `7` बनाता है, फिर `RAW_STR(7)` चलता है। किनारों की खाली जगह हट जाती है और टोकनों के बीच एक स्पेस रहता है। स्ट्रिंग लिटरल के भीतर के स्पेस बने रहते हैं।

### `##` से टोकन जोड़ना

`RAW_CAT(api_, VERSION)` का नतीजा `api_VERSION` है। `CAT` से पहले `RAW_CAT(api_, 7)` और फिर `api_7` मिलता है। नए नाम से वेरिएबल घोषित कर सकते हैं। अगर वह मैक्रो है तो दोबारा पढ़ने पर उसका विस्तार होता है। नतीजा एक वैध प्रीप्रोसेसिंग टोकन होना चाहिए। `x` और `+` को ऐसे नहीं जोड़ सकते।

### अगली पंक्ति में जारी रखना

पंक्ति के अंत में नई लाइन से ठीक पहले `\` लिखें। निर्देश पढ़ने से पहले दोनों अक्षर हट जाते हैं। टोकन अलग रखने के लिए जहाँ ज़रूरत हो वहाँ स्पेस छोड़ें।

## `do { … } while (0)` क्यों लिखें?

`if` और `else` के बीच `TRACE(++count);` को एक स्टेटमेंट की तरह काम करना चाहिए। `trace.cpp` में सहेजें और `c++ -std=c++17 trace.cpp -o trace && ./trace` चलाएँ।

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

आउटपुट `++count = 5` है। पहली बार केवल स्ट्रिंग बनती है। दूसरे `printf` में काउंटर बढ़ता है। `%d` के लिए `int` लिया गया है।

### सिर्फ़ ब्रेसेज़ क्यों पर्याप्त नहीं हैं?

दो अलग स्टेटमेंट में दूसरा `if` के बाहर रह जाता है। ब्रेसेज़ लगाने पर कॉल का सेमीकोलन `else` के पहले खाली स्टेटमेंट बनाता है। लूप एक बार चलता है और उसी सेमीकोलन पर पूरा होता है। परिभाषा के अंत में सेमीकोलन न लगाएँ।

### कंट्रोल फ़्लो और सफ़ाई

`break` मैक्रो के लूप से बाहर जाता है और `continue` उसकी असत्य शर्त पर जाता है। दोनों बाहरी लूप को सीधे नियंत्रित नहीं करते। संसाधन छोड़ने के लिए [RAII](https://light-city.github.io/stories_things/hi/cpp-idioms/raii/index.md) देखें।

### लॉग बंद करने पर क्या होगा?

`#define TRACE(x) do {} while (0)` में आर्ग्युमेंट का मूल्यांकन नहीं होता और `count` का मान 4 रहता है। अगर बढ़ाना ज़रूरी है तो `++count;` मैक्रो के बाहर लिखें।

### बार-बार मूल्यांकन और स्कोप

`#define SQUARE(x) ((x) * (x))` में कोष्ठक प्राथमिकता ठीक करते हैं, लेकिन `i++` देने पर एक ही मान में बिना क्रम तय हुए दो बदलाव होते हैं। गणना के लिए [inline फ़ंक्शन](https://light-city.github.io/stories_things/hi/cpp-things/inline/index.md) चुनें। ब्लॉक के स्थानीय नाम आर्ग्युमेंट के किसी नाम को छिपा सकते हैं।

## मान 0 होने पर `#if` और `#ifdef`

इसे `flag.cpp` में सहेजें। पहले बिना परिभाषा के, फिर 0 और 1 के साथ चलाएँ। `#ifdef` केवल परिभाषा देखता है। दूसरी शर्त मान भी जाँचती है।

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

| विकल्प | `#ifdef FEATURE` | `#if defined(FEATURE) && FEATURE` | आउटपुट की पंक्तियाँ |
| --- | --- | --- | --- |
| कोई विकल्प नहीं | ✗ | ✗ | कोई आउटपुट नहीं |
| `-DFEATURE=0` | ✓ | ✗ | `defined` |
| `-DFEATURE=1` | ✓ | ✓ | `defined` → `enabled` |

फ़्लैग का मान संख्या रखें। केवल `#define FEATURE` लिखने पर दूसरी शर्त में एक ऑपरेंड कम रह जाता है। [GCC विकल्प](https://light-city.github.io/stories_things/hi/cpp-tools/gcc-flags-guide/index.md) और [assert तथा NDEBUG](https://light-city.github.io/stories_things/hi/cpp-things/assert/index.md) भी देखें।

## संदर्भ और सोर्स कोड

- [GCC · Stringizing](https://gcc.gnu.org/onlinedocs/cpp/Stringizing.html) · [Concatenation](https://gcc.gnu.org/onlinedocs/cpp/Concatenation.html) · [Swallowing the Semicolon](https://gcc.gnu.org/onlinedocs/cpp/Swallowing-the-Semicolon.html)
- CPlusPlusThings · [sig_examp.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/sig_examp.cpp) · [do_while.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/macro/do_while.cpp)
- [do … while (0) · cnblogs](https://www.cnblogs.com/lizhenghn/p/3674430.html)

## लेखक के बारे में

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
