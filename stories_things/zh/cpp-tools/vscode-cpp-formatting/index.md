# VS Code + `clang-format` 格式化 C++ 代码实战指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-tools/vscode-cpp-formatting/) · 2026-12-23

在多人协作的 C++ 工程中，人工争论大括号换行、指针星号靠左还是靠右、`#include` 排序纯属浪费精力。现代 C++ 团队的标准做法是：**仓库根目录放一份 `.clang-format` + VS Code 保存自动格式化 + GitHub Actions CI 强校验**。

---

## 1. 安装 `clang-format`

```bash
# macOS (Homebrew)
brew install clang-format

# Ubuntu / Debian
sudo apt update && sudo apt install -y clang-format

# 验证版本（推荐 LLVM 15+）
clang-format --version
```

*(Windows 用户可直接通过 `winget install LLVM.LLVM` 或 Visual Studio Installer 勾选 Clang 工具集获得。)*

---

## 2. 生成并定制项目级 `.clang-format`

在项目根目录导出主流预设（支持 `Google`、`LLVM`、`Chromium`、`Mozilla`、`WebKit`），再按团队习惯微调：

```bash
clang-format -style=Google -dump-config > .clang-format
```

一份兼顾现代 C++17/20 可读性的精简生产级 `.clang-format` 模板（与 `CPlusPlusThings` 仓库同款）：

```yaml
BasedOnStyle: Google
Standard: c++20
ColumnLimit: 100
IndentWidth: 2
AccessModifierOffset: -1
PointerAlignment: Left          # int* p 而非 int *p
DerivePointerAlignment: false
SortIncludes: CaseSensitive     # 自动按字典序整理 #include
AllowShortFunctionsOnASingleLine: Inline
```

如果你想在某段精心排版的矩阵或宏表格上**临时禁止自动格式化**，只需加一行注释开关：

```cpp
// clang-format off
constexpr float kIdentity[16] = {
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
};
// clang-format on
```

---

## 3. 配置 VS Code 保存自动格式化（推荐 `clangd` 或官方扩展）

现代 VS Code C++ 开发最推荐安装 **`llvm-vs-code-extensions.vscode-clangd`**（自带高性能 `clang-format` 引擎与精准代码跳转），并在项目的 `.vscode/settings.json` 中写入：

```json
{
  "[cpp]": {
    "editor.formatOnSave": true,
    "editor.defaultFormatter": "llvm-vs-code-extensions.vscode-clangd"
  },
  "C_Cpp.clang_format_style": "file",
  "C_Cpp.clang_format_fallbackStyle": "Google"
}
```

- `"file"` 表示自动向上逐层查找仓库里的 `.clang-format` 文件，确保团队所有人无论全局设置如何，格式化结果 **100% 字节级一致**。

---

## 4. 命令行批量格式化与 GitHub Actions CI 门禁

```bash
# 本地一键格式化 src/ 和 include/ 下所有源文件
find src include -type f \( -name '*.cpp' -o -name '*.hpp' -o -name '*.h' \) \
  -exec clang-format -i {} +

# CI 门禁只读检查（--dry-run --Werror：一旦发现有人未格式化即返回非 0 阻断合并！）
find src include -type f \( -name '*.cpp' -o -name '*.hpp' -o -name '*.h' \) \
  -exec clang-format --dry-run --Werror {} +
```

> 相关阅读：[CMake 入门与实战](https://light-city.github.io/stories_things/zh/cpp-tools/cmake-essentials/index.md) · [GCC 编译警告与优化选项详解](https://light-city.github.io/stories_things/zh/cpp-tools/gcc-flags-guide/index.md)
