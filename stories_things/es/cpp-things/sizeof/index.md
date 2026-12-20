# sizeof en C++: tamaños y la clase vacía de 1 byte

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-things/sizeof/) · 2026-12-16

Primero un resumen, y luego ejemplos reales a continuación. ¡A practicar!

- El tamaño de una clase vacía es 1 byte
- En una clase, las propias funciones virtuales, las funciones miembro (estáticas y no estáticas) y los miembros de datos estáticos no ocupan espacio de almacenamiento en los objetos de la clase.
- Para una clase que contiene funciones virtuales, sin importar cuántas haya, solo existe un puntero virtual: el tamaño del vptr.
- Con la herencia ordinaria, la clase derivada hereda todas las funciones y miembros de la clase base, y el tamaño debe calcularse según la alineación de bytes
- Con la herencia de funciones virtuales, ya sea herencia simple o múltiple, se hereda el vptr de la clase base. (¡4 bytes en sistemas de 32 bits, 8 bytes en sistemas de 64 bits)!
- Con la herencia virtual, se hereda el vptr de la clase base. Nótese que el resultado depende del compilador: GCC combina el puntero de base virtual con el puntero de la tabla de funciones virtuales (p. ej. 8/8/16), mientras que MSVC/Windows los almacena por separado (p. ej. 8/8/32); véase [issue #246](https://github.com/Light-City/CPlusPlusThings/issues/246).

## 1. Principio 1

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

## 2. Principio 2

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

## 3. Principio 3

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

## 4. Principios 4 y 5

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

## 5. Principio 6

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

## Preguntas frecuentes

### ¿Por qué sizeof de una clase vacía es 1?

C++ exige que objetos distintos tengan direcciones distintas; con tamaño 0 los elementos de un array se solaparían, así que ocupa al menos 1 byte.

### ¿Cuánto añade una función virtual al sizeof?

Un vptr: 8 bytes en plataformas de 64 bits. La herencia múltiple puede añadir varios vptr.

### ¿sizeof se evalúa en compilación o en ejecución?

En compilación (siempre en C++); el resultado es una expresión constante utilizable como dimensión o argumento de plantilla.
