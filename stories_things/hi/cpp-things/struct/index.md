# C और C++ में `struct` कैसे अलग है?

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/hi/cpp-things/struct/) · 2026-12-20

अगर केवल `struct Point { int x, y; };` लिखा है तो C में ऑब्जेक्ट की घोषणा `struct Point p;` से होती है। C++ में `Point p;` भी लिख सकते हैं। C++ के स्ट्रक्चर में मेंबर फ़ंक्शन, कंस्ट्रक्टर और बेस क्लास हो सकते हैं।

| typedef के बिना | C11 | C++17 |
| --- | --- | --- |
| घोषणा | `struct Point p;` | `Point p;` |
| निर्देशांकों का जोड़ | `sum(&p)` | `p.sum()` |
| डिफ़ॉल्ट ऐक्सेस | ऐक्सेस स्पेसिफ़ायर नहीं | `public` |
| इनहेरिटेंस | उपलब्ध नहीं | `struct Pixel : Point {};` |

## C11 में टैग, typedef और फ़ंक्शन पॉइंटर

कोड को `point.c` में सहेजें। C में स्ट्रक्चर टैग और सामान्य नाम अलग-अलग नामस्थानों में होते हैं। typedef उसी टाइप का दूसरा नाम देता है। इसके बाद `struct` छोड़ सकते हैं।

```c
#include <stdio.h>

struct Point { int x, y; };
typedef struct Point Point;

static int sum(const Point *p) {
    return p->x + p->y;
}

int main(void) {
    Point p = {.x = 3, .y = 4};
    int (*operation)(const Point *) = sum;
    printf("%d\n", operation(&p));
    return 0;
}
```

```sh
cc -std=c11 -Wall -Wextra point.c -o point_c && ./point_c
```

आउटपुट `7` है। फ़ंक्शन पॉइंटर `operation` स्ट्रक्चर का फ़ील्ड भी हो सकता है। वह अलग फ़ंक्शन को इंगित करता है, इसलिए `&p` देना पड़ता है। फ़ील्ड खुद फ़ंक्शन टाइप का नहीं हो सकता।

## C++17 में एग्रीगेट इनिशियलाइज़ेशन और इनहेरिटेंस

`point.cpp` में सहेजें। `sum()` के बाद `const` होने से इसे स्थिर ऑब्जेक्ट पर भी बुला सकते हैं। अंदर वाले ब्रेसेज़ बेस भाग को और `255` फ़ील्ड `color` को शुरुआती मान देते हैं।

```cpp
#include <iostream>

struct Point {
    int x = 0;
    int y = 0;
    constexpr int sum() const { return x + y; }
};

struct Pixel : Point {
    int color = 0;
};

int main() {
    constexpr Point origin{};
    constexpr Point axis{3};
    static_assert(origin.sum() == 0 && axis.y == 0);
    Pixel p{{3, 4}, 255};
    std::cout << p.sum() << '\n';
}
```

```sh
c++ -std=c++17 -Wall -Wextra point.cpp -o point_cpp && ./point_cpp
```

यह भी `7` छापता है। `axis{3}` में `y` अपना डिफ़ॉल्ट मान लेता है। C++17 में दोनों टाइप एग्रीगेट हैं। `Point` में निजी डेटा मेंबर जोड़ने पर यह एग्रीगेट नहीं रहेगा। [इनिशियलाइज़ेशन और असाइनमेंट](https://light-city.github.io/stories_things/hi/cpp-things/cpp-iv-initialization/index.md) देखें।

## C++ में भी `struct` कब ज़रूरी है?

`lookup.cpp` में सहेजें। सामान्य खोज में फ़ंक्शन टाइप के नाम को छिपाता है। `struct Record` टाइप खोजता है, जबकि शुरुआती मान में `Record()` फ़ंक्शन को बुलाता है।

```cpp
#include <iostream>

struct Record { int id; };
int Record() { return 9; }

int main() {
    struct Record row{Record()};
    std::cout << row.id << '\n';
}
```

```sh
c++ -std=c++17 -Wall -Wextra lookup.cpp -o lookup && ./lookup
```

प्रोग्राम `9` छापता है। `struct Record row` की जगह `Record row` लिखकर देखें। अब संकलन विफल होगा। C में टैग और फ़ंक्शन का नाम एक हो सकता है, पर उसी नाम का typedef फ़ंक्शन से टकराएगा।

### इंटरफ़ेस कैसे चुनें?

C के साथ साझा हेडर में संगत स्ट्रक्चर रखें और अलग फ़ंक्शन को पॉइंटर दें। C++ में [struct और class](https://light-city.github.io/stories_things/hi/cpp-things/struct-vs-class/index.md) की तुलना करें और [sizeof तथा अलाइनमेंट](https://light-city.github.io/stories_things/hi/cpp-things/sizeof/index.md) समझें।

- [C · struct](https://en.cppreference.com/w/c/language/struct) · [C++ · elaborated type specifiers](https://en.cppreference.com/w/cpp/language/elaborated_type_specifier) · [C++ · aggregate initialization](https://en.cppreference.com/w/cpp/language/aggregate_initialization)
- CPlusPlusThings · [struct_func.c](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.c) · [struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func.cpp) · [ext_struct_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/ext_struct_func.cpp) · [struct_func_func.cpp](https://github.com/Light-City/CPlusPlusThings/blob/master/basic_content/struct/struct_func_func.cpp)

## लेखक के बारे में

![WeChat · Light City](https://light-city.github.io/stories_things/assets/images/wechat.jpg)
