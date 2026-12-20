# 源码剖析 · 文章索引

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/stl-source-analysis/) · 2026-10-31

这些文章讨论的是 STL 的实现选择，而不只是公开 API。部分源码来自较旧的 GCC 版本；把内部细节用于当前项目之前，请先确认文章注明的实现版本。

## 按问题选择路线

1. **顺序容器：** 从 [array](https://light-city.github.io/stories_things/zh/stl-source-analysis/array/index.md)入手，再比较 [vector](https://light-city.github.io/stories_things/zh/stl-source-analysis/vector/index.md)与 [deque](https://light-city.github.io/stories_things/zh/stl-source-analysis/deque/index.md)的存储和迭代器行为。
2. **关联容器：** 先理解[红黑树](https://light-city.github.io/stories_things/zh/stl-source-analysis/rb-tree/index.md)，再看 [map 与 multimap](https://light-city.github.io/stories_things/zh/stl-source-analysis/map-and-multimap/index.md)；随后与 [unordered_map](https://light-city.github.io/stories_things/zh/stl-source-analysis/unordered_map/index.md)的哈希表结构比较。
3. **正确性：** 把[迭代器实现](https://light-city.github.io/stories_things/zh/stl-source-analysis/iterator/index.md)与[迭代器失效](https://light-city.github.io/stories_things/zh/stl-source-analysis/stl-iterator-invalidation/index.md)放在一起读，避免优化时留下悬空迭代器。
4. **模板机制：** 遇到类型提取代码时，查阅 [traits 类型萃取](https://light-city.github.io/stories_things/zh/stl-source-analysis/traits/index.md)。

## 全部源码剖析

- [STL array 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/array/index.md)
- [STL string 深析](https://light-city.github.io/stories_things/zh/stl-source-analysis/cpp-string-deep-dive/index.md)
- [STL string 面试题精讲](https://light-city.github.io/stories_things/zh/stl-source-analysis/cpp-string-interview/index.md)
- [STL deque 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/deque/index.md)
- [STL 空基类优化 EBO](https://light-city.github.io/stories_things/zh/stl-source-analysis/ebo-empty-base-optimization/index.md)
- [STL 手写哈希表实现](https://light-city.github.io/stories_things/zh/stl-source-analysis/hashtable-custom/index.md)
- [STL hashtable 哈希表](https://light-city.github.io/stories_things/zh/stl-source-analysis/hashtable/index.md)
- [STL 迭代器源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/iterator/index.md)
- [STL list 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/list/index.md)
- [STL map 与 multimap](https://light-city.github.io/stories_things/zh/stl-source-analysis/map-and-multimap/index.md)
- [STL queue 与 stack 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/queue-and-stack/index.md)
- [STL 红黑树实现](https://light-city.github.io/stories_things/zh/stl-source-analysis/rb-tree/index.md)
- [STL set 与 multiset](https://light-city.github.io/stories_things/zh/stl-source-analysis/set-and-multiset/index.md)
- [STL 迭代器失效](https://light-city.github.io/stories_things/zh/stl-source-analysis/stl-iterator-invalidation/index.md)
- [STL traits 类型萃取](https://light-city.github.io/stories_things/zh/stl-source-analysis/traits/index.md)
- [STL typename 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/typename/index.md)
- [STL unordered_map 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/unordered_map/index.md)
- [STL vector 源码剖析](https://light-city.github.io/stories_things/zh/stl-source-analysis/vector/index.md)
