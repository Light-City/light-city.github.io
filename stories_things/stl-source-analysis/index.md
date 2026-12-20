# Source-Code Analysis · Article Index

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/stl-source-analysis/) · 2026-10-31

These articles explain implementation choices, not just the public STL API. Some source listings come from older GCC releases; check the version named in an article before applying an internal detail to a current standard library.

## Choose a source-code path

1. **Sequence containers:** begin with [array](https://light-city.github.io/stories_things/stl-source-analysis/array/index.md), then compare [vector](https://light-city.github.io/stories_things/stl-source-analysis/vector/index.md) and [deque](https://light-city.github.io/stories_things/stl-source-analysis/deque/index.md) storage and iterator behavior.
2. **Associative containers:** study the [red-black tree](https://light-city.github.io/stories_things/stl-source-analysis/rb-tree/index.md) before [map and multimap](https://light-city.github.io/stories_things/stl-source-analysis/map-and-multimap/index.md); compare that with [unordered_map](https://light-city.github.io/stories_things/stl-source-analysis/unordered_map/index.md) and its hash-table structure.
3. **Correctness:** connect [iterator internals](https://light-city.github.io/stories_things/stl-source-analysis/iterator/index.md) with the [iterator invalidation guide](https://light-city.github.io/stories_things/stl-source-analysis/stl-iterator-invalidation/index.md) so performance changes do not introduce dangling iterators.
4. **Template machinery:** use the [traits guide](https://light-city.github.io/stories_things/stl-source-analysis/traits/index.md) when an implementation relies on type extraction.

## All source analyses

- [STL array source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/array/index.md)
- [STL string deep dive](https://light-city.github.io/stories_things/stl-source-analysis/cpp-string-deep-dive/index.md)
- [STL string interview questions in depth](https://light-city.github.io/stories_things/stl-source-analysis/cpp-string-interview/index.md)
- [STL deque source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/deque/index.md)
- [STL empty base optimization EBO](https://light-city.github.io/stories_things/stl-source-analysis/ebo-empty-base-optimization/index.md)
- [STL hand-written hash table implementation](https://light-city.github.io/stories_things/stl-source-analysis/hashtable-custom/index.md)
- [STL hashtable hash table](https://light-city.github.io/stories_things/stl-source-analysis/hashtable/index.md)
- [STL iterator source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/iterator/index.md)
- [STL list source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/list/index.md)
- [STL map and multimap](https://light-city.github.io/stories_things/stl-source-analysis/map-and-multimap/index.md)
- [STL queue and stack source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/queue-and-stack/index.md)
- [STL red-black tree implementation](https://light-city.github.io/stories_things/stl-source-analysis/rb-tree/index.md)
- [STL set and multiset](https://light-city.github.io/stories_things/stl-source-analysis/set-and-multiset/index.md)
- [STL iterator invalidation](https://light-city.github.io/stories_things/stl-source-analysis/stl-iterator-invalidation/index.md)
- [STL traits type extraction](https://light-city.github.io/stories_things/stl-source-analysis/traits/index.md)
- [STL typename source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/typename/index.md)
- [STL unordered_map source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/unordered_map/index.md)
- [STL vector source code analysis](https://light-city.github.io/stories_things/stl-source-analysis/vector/index.md)
