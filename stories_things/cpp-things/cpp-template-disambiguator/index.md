# C++ Template Disambiguation

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-things/cpp-template-disambiguator/) · 2026-12-16

## 1. Background

I recently came across this piece of code:

```cpp
 auto chunk_left = first_sort_key.template GetChunk<ArrayType>(left);
```

What does the `.template` here mean?

This section starts from a real example and explores that meaning.

## 2. template disambiguator

In C++, when using dependent names of templates, a template disambiguator is sometimes needed to help the compiler distinguish these names. "Dependent names" are types or values that depend on template parameters, and the compiler cannot determine their exact meaning before the template is instantiated. This can cause the compiler to produce ambiguity when parsing these names.

The template disambiguator uses the keyword "template" to tell the compiler explicitly that a particular name is a template. The compiler can then parse the name correctly, without ambiguity.

The keyword template can only be used with the operators :: (scope resolution), -> (member access through a pointer), and . (member access). The following are all valid examples:

- T::template foo<X>();
- s.template foo<X>();
- this->template foo<X>();
- typename T::template iterator<int>::value_type v;

Official reference:

> https://en.cppreference.com/w/cpp/language/dependent_name

Given the code below, what do we get if we leave out .template?

```cpp
template <typename T>
auto foo_is_not_a_template() {
  // ((T::foo) < 34) > (::val())
  return T::foo<34>::val();
}
```

It gets parsed as: ((T::foo) < 34) > (::val())

The corresponding .template example is:

```cpp
template <typename T>
auto foo_is_a_template() {
  return T::template foo<34>::val();
}
```

The call is then correctly parsed as a template, foo<34>.

The complete code for this section will be published in the Knowledge Planet; join if you are interested. Thank you!
