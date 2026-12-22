# Debugging C++ with GDB: Practical Playbook

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/cpp-tools/gdb-debugging-guide/) · 2026-12-23

GNU Debugger (**GDB**) shines brightest on headless Linux servers when diagnosing **Core Dumps**, **silent memory corruption (Watchpoints)**, and **multithreaded deadlocks**.

---

## 1. Compile with Rich Symbols

```bash
# Local debug build (keep macros & frame pointers)
g++ -std=c++17 -g3 -O0 -fno-omit-frame-pointer -Wall -Wextra main.cpp -o app
gdb --args ./app --port 8080
```

---

## 2. High-Leverage Commands

- **Breakpoints**: `b server.cpp:128`, `b MyNamespace::Engine::run`, conditional `b 128 if req_id == 42`.
- **Catch C++ exceptions at the throw site** (before stack unwinding destroys context!): `catch throw`.
- **Stack inspection**: `bt full` (backtrace + locals in every stack frame), `f 2` (jump to frame 2).
- **Hardware Watchpoints** (catch silent memory overwrites instantaneously):
  ```text
  (gdb) p &session->state
  $1 = (int *) 0x7fff5fbff8c0
  (gdb) watch *(int*)0x7fff5fbff8c0
  ```
- **Core Dump post-mortem**: `ulimit -c unlimited` → `gdb ./app ./core.12345` → `bt full`.
- **Non-intrusive live deadlock dump**:
  ```bash
  gdb -batch -ex "thread apply all bt" -p <PID> > stacks.txt
  ```

> Related: [GDB Multi-Thread Debugging](https://light-city.github.io/stories_things/cpp-concurrency/gdb-multi-thread-debug/index.md) · [LLDB Debugging](https://light-city.github.io/stories_things/cpp-tools/lldb-debugging/index.md) · [ASan, TSan & UBSan Playbook](https://light-city.github.io/stories_things/cpp-memory-debug/sanitizers-asan-tsan-ubsan/index.md)
