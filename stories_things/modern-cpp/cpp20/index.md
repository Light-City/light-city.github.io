# C++20 · Article Index

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/modern-cpp/cpp20/) · 2026-10-31

C++20 changed both everyday library code and larger program structure. Begin with features you can use in ordinary functions, then move to the features that need more build-system support.

## Recommended order

1. Read the [C++20 feature overview](https://light-city.github.io/stories_things/modern-cpp/cpp20/embrace-cpp20/index.md) to decide which changes matter to your codebase.
2. Use [concepts](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-concepts/index.md) to express template requirements, then try [ranges](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-ranges/index.md) to compose operations on sequences.
3. Study [std::span](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-span/index.md) before accepting a pointer-and-length pair in a new API.
4. Explore [coroutines](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp-coroutines/index.md) and [modules](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-modules/index.md) after checking your compiler and build-tool support. These features need more than a syntax change.
5. Use the [lambda guide](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-lambda-part1/index.md) for templated call operators and related techniques.

Next step: [C++23 `deducing this`](https://light-city.github.io/stories_things/modern-cpp/cpp23/deducing-this/index.md) adds an explicit object parameter for recursive lambdas and member functions. It is a later language feature; check compiler support before trying those examples.

## All C++20 articles

- [Getting Started with C++20 Coroutines](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp-coroutines/index.md)
- [C++20 channel in Practice](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-channel/index.md)
- [C++20 Concepts](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-concepts/index.md)
- [C++20 constexpr and the Comma Expression](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-constexpr-comma/index.md)
- [C++20 Byte Order (endian)](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-endian/index.md)
- [C++20 Lambda Expressions (Part 1)](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-lambda-part1/index.md)
- [C++20 Modules](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-modules/index.md)
- [C++20 Ranges Library](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-ranges/index.md)
- [C++20 std::span Design and Pitfalls](https://light-city.github.io/stories_things/modern-cpp/cpp20/cpp20-span/index.md)
- [A Guide to C++20 New Features](https://light-city.github.io/stories_things/modern-cpp/cpp20/embrace-cpp20/index.md)
- [C++20 [[likely]] and [[unlikely]]](https://light-city.github.io/stories_things/modern-cpp/cpp20/likely-unlikely-attributes/index.md)
- [C++20 [[no_unique_address]]](https://light-city.github.io/stories_things/modern-cpp/cpp20/no-unique-address/index.md)
- [C++20 Three-Way Comparison Operator <=>](https://light-city.github.io/stories_things/modern-cpp/cpp20/spaceship-operator/index.md)
