# C++ `.template` & `typename` Disambiguators Explained

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/cpp-template-disambiguator/) · 2026-12-23

Ever wondered why generic C++ code (such as Apache Arrow or Eigen) writes `.template` right after a dot?

```cpp
auto chunk_left = first_sort_key.template GetChunk<ArrayType>(left);
```

---

## 1. Why the Compiler Needs `.template`

During phase-one parsing of a template (before `T` is substituted), the compiler knows nothing about members of a dependent type `T`. By rule, C++ assumes:
1. `T::Sub` is a **value**, not a type — unless prefixed with **`typename`**.
2. `obj.GetChunk` is a **non-template value**, so `<` is parsed as the **less-than operator** `((obj.GetChunk) < ArrayType) > (left)` — unless prefixed with **`.template`**!

---

## 2. All Four Dependent Disambiguation Forms

```cpp
template <typename Block, typename Elem>
Elem demo(const Block& blk, const Block* ptr) {
    Elem a = Block::template magic<Elem>();      // 1. ::template
    Elem b = blk.template read_as<Elem>(2);      // 2. .template
    Elem c = ptr->template read_as<Elem>(3);     // 3. ->template (also this->template)

    // 4. Both typename (dependent type) and ::template (dependent class template)
    typename Block::template Rebind<Elem>::Ptr p = nullptr;
    (void)p;
    return a + b + c;
}
```

**Rule of thumb**:
- Missing type interpretation (`T::iterator`) → prepend **`typename`**.
- Missing `<...>` template argument interpretation (`x.foo<T>()`) → insert **`template`** immediately after `.`, `->`, or `::`.

> Related: [STL `typename` Deep Dive](https://light-city.github.io/stories_things/stl-source-analysis/typename/index.md) · [STL `traits` Techniques](https://light-city.github.io/stories_things/stl-source-analysis/traits/index.md)
