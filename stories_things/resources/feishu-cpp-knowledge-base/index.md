# C++ interview preparation: where to start

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/resources/feishu-cpp-knowledge-base/) · 2026-12-20

The two Feishu documents below are external Chinese-language interview-note collections. They are useful as question banks, but reading lists alone do not show whether you can explain a rule or write working code. Use this page as a study path, then test yourself against the original questions.

## A four-step study path

1. **Language behavior.** Be able to explain [`const` and qualifiers](https://light-city.github.io/stories_things/cpp-things/const/index.md), [pointer versus reference](https://light-city.github.io/stories_things/cpp-things/pointer-vs-reference/index.md), [`struct` versus `class`](https://light-city.github.io/stories_things/cpp-things/struct-vs-class/index.md), and [`explicit` conversion](https://light-city.github.io/stories_things/cpp-things/explicit/index.md) using small examples. State which C++ standard your answer assumes.
2. **Containers and complexity.** Trace when a [`vector` grows](https://light-city.github.io/stories_things/stl-source-analysis/vector/index.md), then compare the behavior of the containers used in your own projects. A memorized complexity table is less useful than a concrete workload.
3. **Lifetime and concurrency.** Practice [RAII](https://light-city.github.io/stories_things/cpp-idioms/raii/index.md) and the [thread ownership reading guide](https://light-city.github.io/stories_things/cpp-concurrency/cpp-concurrency-in-action/index.md). Explain who owns each resource and when it is released.
4. **Write and verify.** For each question, produce a minimal compilable example, predict its result, and then run it. Record any compiler or standard-version difference.

## External question collections

- [Interview records from major technology companies (Feishu)](https://hmpy6adnp5.feishu.cn/docx/OitBdRB4KozIhTxQt7Ec7iFDnkc)
- [Interview notes for preparing an offer (Feishu)](https://hmpy6adnp5.feishu.cn/docx/B1aCdVTUgoyJGYxtWV7cdvgRnxv)

These links are maintained outside this site and may require Feishu sign-in. Their accessibility and contents can change; the internal tutorials above remain usable without them. If an external answer contradicts a language rule, verify it against a current standard draft or a compiler before repeating it in an interview.

## A useful practice loop

Choose one question, write a 3–5 sentence explanation, then compile a 10–30 line example. If the code fails, keep the compiler diagnostic and revise the explanation. Repeat the question after a few days without looking at the notes. This tests understanding more reliably than collecting more question lists.
