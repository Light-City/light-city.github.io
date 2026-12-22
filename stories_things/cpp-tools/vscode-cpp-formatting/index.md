# Formatting C++ in VS Code with `clang-format`

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-tools/vscode-cpp-formatting/) · 2026-12-23

Standardize formatting across every developer and CI runner with a repository-root `.clang-format`, VS Code **Format on Save**, and a `clang-format --dry-run --Werror` CI check.

---

## 1. Production `.clang-format` Config

```yaml
BasedOnStyle: Google
Standard: c++20
ColumnLimit: 100
IndentWidth: 2
PointerAlignment: Left
DerivePointerAlignment: false
SortIncludes: CaseSensitive
AllowShortFunctionsOnASingleLine: Inline
```

Use `// clang-format off` and `// clang-format on` around hand-aligned lookup tables or matrices.

---

## 2. VS Code `.vscode/settings.json`

```json
{
  "[cpp]": {
    "editor.formatOnSave": true,
    "editor.defaultFormatter": "llvm-vs-code-extensions.vscode-clangd"
  }
}
```

---

## 3. Batch Format & CI Enforcement

```bash
# Format in place
find src include -type f \( -name '*.cpp' -o -name '*.hpp' \) -exec clang-format -i {} +

# Fail CI if any file violates .clang-format
find src include -type f \( -name '*.cpp' -o -name '*.hpp' \) -exec clang-format --dry-run --Werror {} +
```

> Related: [CMake Essentials](https://light-city.github.io/stories_things/cpp-tools/cmake-essentials/index.md) · [GCC Options Explained](https://light-city.github.io/stories_things/cpp-tools/gcc-flags-guide/index.md)
