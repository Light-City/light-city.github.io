# C++ sizeof：型のサイズと空クラスの 1 バイト

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ja/cpp-things/sizeof/) · 2026-12-16

まずまとめを示し、その後で実際の例を挙げて実践してみましょう！

- 空のクラスのサイズは1バイト
- クラスにおいて、仮想関数自体、メンバ関数（静的・非静的の両方）、静的データメンバは、クラスオブジェクトの記憶領域を消費しません。
- 仮想関数を含むクラスでは、仮想関数が何個あっても、仮想ポインタは1つだけで、その大きさはvptrのサイズです。
- 通常の継承では、派生クラスは基底クラスのすべての関数とメンバを継承し、サイズはバイトアライメントに従って計算します
- 仮想関数の継承では、単一継承でも多重継承でも、基底クラスのvptrを継承します（32ビットOSでは4バイト、64ビットOSでは8バイト）！
- 仮想継承では、基底クラスのvptrを継承します。結果はコンパイラに依存することに注意してください：GCCは仮想基底ポインタと仮想関数テーブルポインタを統合します（例：8/8/16）が、MSVC/Windowsでは別々に格納します（例：8/8/32）。[issue #246](https://github.com/Light-City/CPlusPlusThings/issues/246) を参照。

## 1.原則1

```c++
/**
 * @file blackclass.cpp
 * @brief 空类的大小为1字节
 * @author 光城
 * @version v1
 * @date 2019-07-21
 */
#include<iostream>
using namespace std;
class A{};
int main()
{
    cout<<sizeof(A)<<endl;
    return 0;
}
```

## 2.原則2

```c++
/**
 * @file static.cpp
 * @brief 静态数据成员
 * 静态数据成员被编译器放在程序的一个global data members中，它是类的一个数据成员，但不影响类的大小。不管这个类产生了多少个实例，还是派生了多少新的类，静态数据成员只有一个实例。静态数据成员，一旦被声明，就已经存在。 
 * @author 光城
 * @version v1
 * @date 2019-07-21
 */
#include<iostream>
using namespace std;
class A
{
    public:
        char b;
        virtual void fun() {};
        static int c;
        static int d;
        static int f;
};

int main()
{
    /**
     * @brief 16  字节对齐、静态变量不影响类的大小、vptr指针=8
     */
    cout<<sizeof(A)<<endl; 
    return 0;
}
```

## 3.原則3

```c++
/**
 * @file morevir.cpp
 * @brief 对于包含虚函数的类，不管有多少个虚函数，只有一个虚指针,vptr的大小。
 * @author 光城
 * @version v1
 * @date 2019-07-21
 */
#include<iostream>
using namespace std;
class A{
    virtual void fun();
    virtual void fun1();
    virtual void fun2();
    virtual void fun3();
};
int main()
{
    cout<<sizeof(A)<<endl; // 8
    return 0;
}
```

## 4.原則4と5

```c++
/**
 * @file geninhe.cpp
 * @brief 1.普通单继承,继承就是基类+派生类自身的大小(注意字节对齐)
 * 注意：类的数据成员按其声明顺序加入内存，无访问权限无关，只看声明顺序。
 * 2.虚单继承，派生类继承基类vptr
 * @author 光城
 * @version v1
 * @date 2019-07-21
 */

#include<iostream>

using namespace std;

class A
{
    public:
        char a;
        int b;
};

/**
 * @brief 此时B按照顺序：
 * char a
 * int b
 * short a
 * long b
 * 根据字节对齐4+4+8+8=24
 * 
 * 或编译器优化
 * char a
 * short a
 * int b
 * long b
 * 根据字节对齐2+2+4+8=16
 */
class B:A
{
    public:
        short a;
        long b;
};
/**
* 把A的成员拆开看，char为1，int为4，所以是1+（3）+4+1+（3）=12，（）为字节补齐
*/
class C
{
    A a;
    char c;
};

class A1
{
    virtual void fun(){}
};
class C1:public A1
{
};


int main()
{
    cout<<sizeof(A)<<endl; // 8
    cout<<sizeof(B)<<endl; // 16 或 24
    cout<<sizeof(C)<<endl; // 12

    /**
     * @brief 对于虚单函数继承，派生类也继承了基类的vptr，所以是8字节
     */
    cout<<sizeof(C1)<<endl; // 8 
    return 0;
}
```

## 5.原則6

```c++
/**
 * @file virnhe.cpp
 * @brief 虚继承
 * @author 光城
 * @version v1
 * @date 2019-07-21
 */

#include<iostream>
using namespace std;
class A
{
    virtual void fun() {}
};
class B
{
    virtual void fun2() {}
};
class C : virtual public  A, virtual public B
{
    public:
        virtual void fun3() {}
};

int main()
{
    /**
     * @brief 8 8 16  派生类虚继承多个虚函数，会继承所有虚函数的vptr
     */
    cout<<sizeof(A)<<" "<<sizeof(B)<<" "<<sizeof(C);

    return 0;
}
```

## よくある質問

### 空クラスの sizeof が 1 なのはなぜ？

C++ は異なるオブジェクトが異なるアドレスを持つことを要求します。サイズ 0 だと配列要素のアドレスが重なるため、最低 1 バイトを占有します。

### 仮想関数があると sizeof はいくつ増える？

vptr 1 つ分。64 ビット環境では 8 バイトです。多重継承では vptr が複数になりさらに増えます。

### sizeof はコンパイル時と実行時のどちらで評価される？

C++ では常にコンパイル時で、結果は定数式のため配列のサイズやテンプレート引数に使えます。
