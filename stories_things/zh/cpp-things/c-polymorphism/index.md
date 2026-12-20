# C 语言如何实现 C++ 的封装、继承与多态？

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-things/c-polymorphism/) · 2026-12-17

理解 C++ 面向对象底层机制的最佳方法，就是**用纯 C 语言手写一遍封装、继承和虚函数表（`vtable`）**。事实上，Linux 内核的 VFS（`struct file_operations`）、GObject（GTK）与 SQLite 虚拟表引擎，本质上都在使用这套模式。

---

## 1. 映射关系一览

| C++ 面向对象特性 | 纯 C 语言底层等价实现 |
| :--- | :--- |
| **封装（`class`）** | `struct` 存放数据 + `.c` 隐藏静态辅助函数 + 函数指针接口 |
| **单继承（`class Derived : Base`）** | **将基类 `Base` 作为派生类 `Derived` 的第一个成员**（保证首地址完全重合，支持安全指针强转） |
| **运行时多态（`virtual`）** | 基类头部放一个 `const VTable* vptr`，指向各具体类型共享的静态只读函数指针表 |

---

## 2. 工业级 C 多态实现（带独立 `vtable`，无对象膨胀）

早期简单示例常把函数指针直接塞进每个对象里（每个对象都要多背一份指针拷贝）；更贴近 C++ 真实编译器实现的做法是**将所有虚函数指针抽到静态只读 `VTable` 结构体中，每个对象只保存 1 个 `vptr` 指针（8 字节）**：

```c
#include <stdio.h>

typedef struct Shape Shape;

/* 1. 虚函数表（每个具体类型全局仅存一份，存放在 .rodata 只读段） */
typedef struct {
    double (*area)(const Shape* self);
    void   (*draw)(const Shape* self);
} ShapeVTable;

/* 2. 基类：首字段为 vptr */
struct Shape {
    const ShapeVTable* vptr;
    const char* name;
};

/* 统一多态派发辅助函数（等价于 C++ 的 s->draw()） */
static inline void shape_draw(const Shape* s) { s->vptr->draw(s); }
static inline double shape_area(const Shape* s) { return s->vptr->area(s); }

/* 3. 派生类 Circle：基类 Shape 必须是第一个成员！ */
typedef struct {
    Shape  base;   /* offsetof(Circle, base) == 0 */
    double radius;
} Circle;

static double circle_area(const Shape* self) {
    const Circle* c = (const Circle*)self; /* C 标准保证首成员地址与结构体地址相同 */
    return 3.1415926535 * c->radius * c->radius;
}

static void circle_draw(const Shape* self) {
    const Circle* c = (const Circle*)self;
    printf("Circle(%s): r=%.2f, area=%.2f\n", c->base.name, c->radius, circle_area(self));
}

static const ShapeVTable kCircleVTable = {
    .area = circle_area,
    .draw = circle_draw,
};

void circle_init(Circle* c, const char* name, double r) {
    c->base.vptr = &kCircleVTable;
    c->base.name = name;
    c->radius    = r;
}

int main(void) {
    Circle c;
    circle_init(&c, "c1", 3.0);

    Shape* s = (Shape*)&c; /* 基类指针指向派生类对象 */
    shape_draw(s);         /* 运行时通过 vptr->draw 动态派发到 circle_draw */
    return 0;
}
```

---

## 3. 内存布局与关键安全约束

```text
Circle 对象内存布局:
  +0x00: [ base.vptr ] ──▶ kCircleVTable { &circle_area, &circle_draw }
  +0x08: [ base.name ] ──▶ "c1"
  +0x10: [ radius    ] = 3.0
```

1. **为什么 `Shape base` 必须是第一个成员？**
   - C 标准明确规定：指向结构体的指针可以安全转换为指向其**第一个成员**的指针（反之亦然，无头部填充字节）。如果把 `base` 放错位置，`(Shape*)&c` 强转后解引用会立刻越界崩溃！
2. **与 C++ 编译器自动生成虚表的区别**：
   - C++ 编译器会在构造函数中自动填充 `vptr`、在多重继承时自动调整 `this` 指针偏移量（thunk）、支持 `dynamic_cast` RTTI 与虚析构函数链；
   - 纯 C 实现需要手工维护 `vtable` 初始化与类型转换，一旦虚函数增多维护成本高，但拥有**零 C++ 运行时依赖、明确 ABI 布局**的优势（如 Linux 内核驱动接口 `struct file_operations`）。

> 配套源码：[`basic_content/c_poly/c_examp.c`](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/c_poly/c_examp.c) · [`c++_examp.cpp`](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/c_poly/c++_examp.cpp) · 相关阅读：[C++ `vptr` 与 `vtable` 虚表机制](https://light-city.github.io/stories_things/zh/cpp-things/vptr-vtable/index.md)
