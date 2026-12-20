# C++ 面试准备：如何使用这些资料

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/resources/feishu-cpp-knowledge-base/) · 2026-10-31

下面两份飞书文档是站外面经合集，可以当作题库；单纯收藏题目却无法验证自己能否解释规则或写出可运行代码。建议按下面的路径复习，再用原始题目自测。

## 四步复习路径

1. **语言行为。** 用小示例解释 [`const` 修饰](https://light-city.github.io/stories_things/zh/cpp-things/const/index.md)、[指针与引用](https://light-city.github.io/stories_things/zh/cpp-things/pointer-vs-reference/index.md)、[`struct` 与 `class`](https://light-city.github.io/stories_things/zh/cpp-things/struct-vs-class/index.md)、[`explicit` 转换](https://light-city.github.io/stories_things/zh/cpp-things/explicit/index.md)。回答时说明 C++ 标准版本。
2. **容器与复杂度。** 从 [`vector` 扩容](https://light-city.github.io/stories_things/zh/stl-source-analysis/vector/index.md)入手，结合自己的项目比较容器行为；不要只背复杂度表。
3. **生命周期与并发。** 练习 [RAII](https://light-city.github.io/stories_things/zh/cpp-idioms/raii/index.md)与[线程所有权导读](https://light-city.github.io/stories_things/zh/cpp-concurrency/cpp-concurrency-in-action/index.md)，说清资源由谁拥有、何时释放。
4. **写代码验证。** 每道题写一个最小可编译示例，先预测结果再运行，并记录编译器或标准版本带来的差异。

## 站外面经入口

- [互联网大厂面试实录（飞书）](https://hmpy6adnp5.feishu.cn/docx/OitBdRB4KozIhTxQt7Ec7iFDnkc)
- [拿下 offer 之必备面经（飞书）](https://hmpy6adnp5.feishu.cn/docx/B1aCdVTUgoyJGYxtWV7cdvgRnxv)

这些链接由站外维护，可能需要登录飞书，访问权限和内容也可能变化。上方站内教程可以独立使用。遇到面经答案与语言规则冲突时，先查标准草案或用编译器验证。

## 一次有效的练习

挑一道题，写下 3–5 句解释，再写 10–30 行可编译代码。若运行结果与预测不同，保留诊断并修改解释。隔几天不看笔记重答一次，比不断收藏新题更能检验理解。
