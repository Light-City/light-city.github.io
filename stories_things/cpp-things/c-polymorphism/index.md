# Implementing C++ Polymorphism in Pure C

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/c-polymorphism/) · 2026-12-17

Building a manual `vtable` in pure C is the fastest way to demystify C++ dynamic dispatch — and it is the exact pattern used in the Linux kernel (`struct file_operations`), GObject, and SQLite.

---

## 1. Idiomatic C `vtable` + Struct Embedding

Place the base struct as the **very first member** of every derived struct so the C standard guarantees `(Shape*)&circle` has zero offset:

```c
typedef struct Shape Shape;

typedef struct {
    double (*area)(const Shape* self);
    void   (*draw)(const Shape* self);
} ShapeVTable;

struct Shape {
    const ShapeVTable* vptr;
    const char* name;
};

typedef struct {
    Shape  base;   // Must be first member (offset 0)
    double radius;
} Circle;
```

Every `Circle` instance carries only a single 8-byte `vptr` pointing to a shared `static const ShapeVTable` in `.rodata` — matching how C++ compilers lay out single-inheritance polymorphic objects.

> Source: [`basic_content/c_poly/c_examp.c`](https://github.com/Light-City/CPlusPlusThings/tree/master/basic_content/c_poly/c_examp.c) · Related: [C++ `vptr` & `vtable` Internals](https://light-city.github.io/stories_things/cpp-things/vptr-vtable/index.md)
