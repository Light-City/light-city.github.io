# Bazel で C++ プロジェクトをビルド

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ja/cpp-tools/bazel-build-guide/) · 2026-12-19

本サイトのプロジェクト（CPlusPlusThings を含む）はすでに Bazel ビルドに移行しました。ここでは、ゼロからのインストールからビルドできるようになるまでの完全な過程を記録します。すべて実際に動かして確認した手順です。

## 1.インストール

Linux を例にとると、公式は installer スクリプトでユーザー版をインストールすることを推奨しています（root 不要）：
gpadmin@gpadmin:~$ ./bazel-6.1.1-installer-linux-x86_64.sh --user
Bazel installer
---------------

Bazel is bundled with software licensed under the GPLv2 with Classpath exception.
You can find the sources next to the installer on our release page:
   https://github.com/bazelbuild/bazel/releases


## Build information
   - [Commit](https://github.com/bazelbuild/bazel/commit/1a90fe5)
Uncompressing......WARNING: Invoking Bazel in batch mode since it is not invoked from within a workspace (below a directory having a WORKSPACE file).
Extracting Bazel installation...
.

Bazel is now installed!

Make sure you have "/home/gpadmin/bin" in your path.

For bash completion, add the following line to your :
  source /home/gpadmin/.bazel/bin/bazel-complete.bash

For fish shell completion, link this file into your
/home/gpadmin/.config/fish/completions/ directory:
  ln -s /home/gpadmin/.bazel/bin/bazel.fish /home/gpadmin/.config/fish/completions/bazel.fish

See https://bazel.build/docs/getting-started to start a new project!
```



安装完默认放在 `~/bin`，可以先确认一下：



```
gpadmin@gpadmin:~$ ls ~/bin/
bazel
```





## 2.配置 PATH

安装器会提醒你把 `~/bin` 加进 PATH。编辑 `~/.bashrc`，在文件末尾加一行：

```
export PATH="$PATH:$HOME/bin"
```

然后重新加载使其生效：

```
source ~/.bashrc
```

## 3.验证与第一个构建

```
bazel --version
```

能打印版本号就说明装好了。接着到任意一个带 WORKSPACE/MODULE.bazel 的项目目录里跑：

```
bazel build //...
```

Bazel は依存関係の取得とビルド成果物のキャッシュを自動で行い、2 回目のビルドは基本的に数秒——これが伝統的な Make より速い核心です：**コンテンツハッシュによるリモート／ローカルキャッシュ＋厳密な依存クロージャ**。

本サイトのプロジェクトをビルドする完全な実戦は Bilibili 動画をご覧ください：[第 1 回 Step By Step で本プロジェクトをビルド](https://www.bilibili.com/video/BV1Rv4y1H7LB/)。本稿と合わせて読むとより効果的です。質問があればコメント欄でどうぞ〜
