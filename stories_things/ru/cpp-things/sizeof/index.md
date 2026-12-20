# sizeof в C++: размеры типов и пустой класс

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-things/sizeof/) · 2026-12-16

Сначала краткое резюме, а ниже — реальные примеры. Практикуемся!

- Размер пустого класса равен 1 байту
- В классе сами виртуальные функции, функции-члены (как статические, так и нестатические) и статические поля данных не занимают места в объектах класса.
- Для класса с виртуальными функциями, сколько бы их ни было, существует только один виртуальный указатель — размер vptr.
- При обычном наследовании производный класс наследует все функции и члены базового класса, и размер нужно вычислять с учётом выравнивания байтов
- При наследовании виртуальных функций, будь то одиночное или множественное наследование, наследуется vptr базового класса. (4 байта в 32-разрядной ОС, 8 байт в 64-разрядной ОС)!
- При виртуальном наследовании наследуется vptr базового класса. Обратите внимание, что результат зависит от компилятора: GCC объединяет указатель виртуального базового класса с указателем таблицы виртуальных функций (например 8/8/16), тогда как MSVC/Windows хранит их раздельно (например 8/8/32); см. [issue #246](https://github.com/Light-City/CPlusPlusThings/issues/246).

## 1. Принцип 1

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

## 2. Принцип 2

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

## 3. Принцип 3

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

## 4. Принципы 4 и 5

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

## 5. Принцип 6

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

## Частые вопросы

### Почему sizeof пустого класса равен 1?

Стандарт требует, чтобы разные объекты имели разные адреса; при размере 0 элементы массива совпали бы, поэтому минимум — 1 байт.

### Сколько добавляет виртуальная функция к sizeof?

Один vptr: 8 байт на 64-битных платформах. При множественном наследовании vptr может быть несколько.

### sizeof вычисляется на компиляции или в рантайме?

На компиляции (в C++ — всегда); результат — константное выражение для размеров массивов и шаблонов.
