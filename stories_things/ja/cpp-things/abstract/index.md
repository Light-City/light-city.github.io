# C++ 純粋仮想関数と抽象クラス

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ja/cpp-things/abstract/) · 2026-10-12

## 著者について：

個人公式アカウント：

![](https://raw.githubusercontent.com/Light-City/CPlusPlusThings/master/img/wechat.jpg)

## 1.純粋仮想関数と抽象クラス

C++における純粋仮想関数（抽象関数）とは、実装を持たない仮想関数です！宣言だけでよく、宣言の中で0を代入することで純粋仮想関数を宣言します！
```cpp
// 抽象类
Class A {
public: 
    virtual void show() = 0; // 纯虚函数
    /* Other members */
}; 
```

 * 純粋仮想関数：関数本体を持たない仮想関数
 * 抽象クラス：純粋仮想関数を含むクラス

抽象クラスは新しいクラスを派生させるための基底クラスとしてのみ使用でき、抽象クラスのオブジェクトを生成することはできません。抽象クラスのポインタと参照が指すのは、抽象クラスから派生したクラスのオブジェクトです！

> コード例：[abstract_base.h](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/abstract_base.h)、[pure_virtual.cpp](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/pure_virtual.cpp)

## 2.抽象クラスの実装

抽象クラスでは、メンバ関数内で純粋仮想関数を呼び出すことはできますが、コンストラクタ／デストラクタの内部で純粋仮想関数を使用することはできません。

抽象クラスから派生したクラスは、基底クラスのすべての純粋仮想関数を実装してはじめて、非抽象クラスになることができます。
```cpp
// A为抽象类
class A {
public:
    virtual void f() = 0;  // 纯虚函数
    void g(){ this->f(); }
    A(){}  // 构造函数
};

class B : public A{
public:
    void f(){ cout<<"B:f()"<<endl;}  // 实现了抽象类的纯虚函数
};
```

> コード例：[abstract.cpp](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/abstract.cpp)

## 3.重要なポイント

- [純粋仮想関数があると、そのクラスは抽象クラスになります](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/interesting_facts1.cpp)
```cpp
// 抽象类至少包含一个纯虚函数
class Base{
public: 
    virtual void show() = 0; // 纯虚函数
    int getX() { return x; } // 普通成员函数

private:
     int x; 
}; 
```

- [抽象クラス型のポインタと参照](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/interesting_facts2.cpp)
```cpp
class Derived : public Base { 
public: 
    void show() { cout << "In Derived \n"; } // 实现抽象类的纯虚函数
    Derived(){} // 构造函数
}; 

int main(void) 
{ 
    //Base b;  // error! 不能创建抽象类的对象
    //Base *b = new Base(); error!
    
    Base *bp = new Derived(); // 抽象类的指针和引用 -> 由抽象类派生出来的类的对象
    bp->show();
    return 0; 
}
```

- [派生クラスで純粋仮想関数をオーバーライドしないと、その派生クラスも抽象クラスになります](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/interesting_facts3.cpp)
```cpp
// Derived为抽象类
class Derived: public Base 
{ 
public: 
//    void show() {}
}; 
```

- [抽象クラスはコンストラクタを持つことができます](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/interesting_facts4.cpp)
```cpp
// 抽象类
class Base { 
    protected: 
        int x; 
    public: 
        virtual void fun() = 0; 
        Base(int i) { x = i; }  // 构造函数
}; 
// 派生类
class Derived: public Base 
{ 
    int y; 
public: 
    Derived(int i, int j) : Base(i) { y = j; } // 构造函数
    void fun() { cout << "x = " << x << ", y = " << y; }
}; 
```

- [コンストラクタは仮想関数にできませんが、デストラクタは仮想デストラクタにできます](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/interesting_facts5.cpp)
```cpp
// 抽象类
class Base  {
public:
    Base(){ cout << "Constructor: Base" << endl; }
    virtual ~Base(){ cout << "Destructor : Base" << endl; }
    
    virtual void func() = 0;
};

class Derived: public Base {
public:
    Derived(){ cout << "Constructor: Derived" << endl; }
    ~Derived(){ cout << "Destructor : Derived" << endl;}
    
    void func(){cout << "In Derived.func()." << endl;}
};
```
>基底クラスのポインタが派生クラスのオブジェクトを指していて、そのオブジェクトを削除するとき、適切なデストラクタが呼ばれることが望まれます。
> デストラクタが仮想でない場合、基底クラスのデストラクタしか呼ばれません。

## 4.完全な例

抽象クラスは派生クラスによって継承・実装されます！

> コード例：[derived_full.cpp](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/abstract/derived_full.cpp)
