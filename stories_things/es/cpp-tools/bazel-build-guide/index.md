# Construir proyectos C++ con Bazel

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-tools/bazel-build-guide/) · 2026-12-19

Los proyectos de este sitio (incluido CPlusPlusThings) ya pasaron a construcciones con Bazel; aquí registro el proceso completo, de la instalación desde cero a compilar con éxito, con todos los pasos probados en la práctica.

## 1. Instalación

Tomando Linux como ejemplo, la recomendación oficial es instalar la versión de usuario con el script installer (sin necesidad de root):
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

Bazel descarga dependencias automáticamente y cachea los artefactos de construcción, así que la segunda compilación es prácticamente instantánea — este es el núcleo de por qué es más rápido que el Make tradicional: **caché remota/local basada en hash de contenido + un cierre estricto de dependencias**.

Para la guía práctica completa de construcción del proyecto de este sitio, mira el vídeo en Bilibili: [Episodio 1: Step By Step para compilar este proyecto](https://www.bilibili.com/video/BV1Rv4y1H7LB/); combínalo con este artículo para un mejor resultado. ¿Dudas? Nos vemos en los comentarios~
