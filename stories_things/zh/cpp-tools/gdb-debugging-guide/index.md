# GDB 调试 C++ 程序实战指南

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/zh/cpp-tools/gdb-debugging-guide/) · 2026-12-23

在 Linux 服务端与底层系统开发中，GNU Debugger（**GDB**）依然是不可替代的终极排错工具——尤其在排查**无图形界面服务器崩溃（Core Dump）**、**内存被神秘篡改（Watchpoint）**和**多线程死锁挂起**时，熟练掌握十几条高频命令就能在几分钟内直达根因。

---

## 1. 编译期准备：给调试器留下足够符号信息

如果编译时未携带 DWARF 调试符号，GDB 只能看到裸汇编地址而看不到源码行号与局部变量：

```bash
# 本地开发调试：保留完整宏定义（-g3）与帧指针，关闭优化避免变量被 <optimized out>
g++ -std=c++17 -g3 -O0 -fno-omit-frame-pointer -Wall -Wextra main.cpp -o app

# 生产/预发构建推荐：开启优化的同时保留调试符号（甚至可剥离成独立 .debug 文件）
g++ -std=c++17 -g -O2 -fno-omit-frame-pointer main.cpp -o app_prod
```

启动常用姿势：
- 直接启动带参数程序：`gdb --args ./app --port 8080 --threads 4`
- 启用源码分屏 TUI 视图：`gdb -tui ./app`（或在 GDB 内按 `Ctrl+X` 再按 `A` 随时切换）
- 附着到正在运行的线上卡死进程：`gdb -p <PID>`

---

## 2. 高频核心命令速查表

| 调试动作 | GDB 命令（简写） | 实战技巧说明 |
| :--- | :--- | :--- |
| **打断点** | `b server.cpp:128` / `b MyClass::run` | 支持 `文件名:行号` 或完整 C++ 命名空间/类成员函数名 |
| **条件断点** | `b 128 if req_id == 10086` | 循环上万次只在特定请求触发，大幅节省单步时间 |
| **异常断点** | `catch throw` / `catch throw std::out_of_range` | **C++ 神技**：在异常抛出的第一现场立刻停住（而非等栈展开后丢失现场！） |
| **运行 / 继续** | `r` (`run`) / `c` (`continue`) | `r` 重新启动；`c` 继续跑到下一个断点 |
| **单步执行** | `n` (`next`) / `s` (`step`) / `finish` | `n` 步过函数；`s` 步入函数内部；`finish` 直接跑完当前函数并打印返回值 |
| **查看调用栈** | `bt` / `bt full` / `f 2` | `bt full` 同时打印每层栈帧（Stack Frame）的所有局部变量；`f 2` 切换到第 2 层栈帧 |
| **打印与监控** | `p vec` / `p *this` / `ptype obj` | GCC 自带 Python STL Pretty-Printer，直接优雅展开 `std::vector`、`std::map` 内容 |

---

## 3. 三大杀手级实战排错套路

### 套路一：硬件观察点（Watchpoint）精准抓出“谁偷偷改坏了我的内存？”

当某个成员变量或堆地址的值莫名其妙变成乱码，但代码里有几十处指针操作时，打普通断点犹如大海捞针。用 **硬件观察点 `watch`** 可以让 CPU 在该内存地址被写入的瞬间自动断住：

```text
(gdb) p &session->state
$1 = (SessionState *) 0x7fff5fbff8c0
(gdb) watch *(int*)0x7fff5fbff8c0     # 直接监控物理内存地址，不受局部变量作用域限制！
Hardware watchpoint 2: *(int*)0x7fff5fbff8c0
(gdb) c
# 一旦任何线程改写这 4 个字节，GDB 立刻停下并同时打印 Old value、New value 与罪魁祸首行号！
```
*(配套扩展：`rwatch` 在被读取时断住；`awatch` 在被读或写时均断住。)*

### 套路二：事后验尸 —— 分析线上段错误 `Core Dump`

程序在线上崩溃退出后，无需复现，直接加载可执行文件与生成的 `core` 转储文件：

```bash
# 确保系统放开 core 文件大小限制
ulimit -c unlimited

# 加载崩溃现场
gdb ./app_prod ./core.12345
```

进入 GDB 后只需三板斧：
1. `bt full`：一眼看清崩溃在哪个线程、哪一行源码、当时的入参是什么；
2. `f <frame_num>` + `info locals`：切到业务层栈帧检查空指针或越界下标；
3. `disassemble /m`：当开启了 `-O2` 导致行号轻微漂移时，对照源码与寄存器（`info registers`）确认具体是哪个指针为 `0x0`。

### 套路三：一秒定格多线程死锁（`thread apply all bt`）

当线上 C++ 服务 CPU 跌到 `0%` 但请求全部卡死（典型死锁）时：

```bash
# 甚至无需进入交互界面，一条批处理命令导出所有线程调用栈后立刻脱离进程！
gdb -batch -ex "thread apply all bt" -p <PID> > deadlock_stacks.txt
```

打开 `deadlock_stacks.txt` 搜索 `__lll_lock_wait` 或 `pthread_mutex_lock`，观察哪两个线程各自持有一把锁又在等待对方的锁，30 秒即可定位死锁环路。

> 相关阅读：[GDB 多线程 All-Stop / Non-Stop 调试](https://light-city.github.io/stories_things/zh/cpp-concurrency/gdb-multi-thread-debug/index.md) · [GDB Python 扩展增强](https://light-city.github.io/stories_things/zh/cpp-tools/gdb-python-enhancement/index.md) · [LLDB 调试 C++ 程序](https://light-city.github.io/stories_things/zh/cpp-tools/lldb-debugging/index.md) · [ASan / TSan / UBSan 生产排错](https://light-city.github.io/stories_things/zh/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md)
