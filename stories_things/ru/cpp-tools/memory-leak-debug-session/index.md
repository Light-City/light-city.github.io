# Практика поиска утечек памяти в C++

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-tools/memory-leak-debug-session/) · 2026-10-12

Разбираясь с проблемой памяти в ядре СУБД (семейство Greenplum/PostgreSQL), я получил целую серию классических WARNING: `problem in alloc set ExecutorState: bad single-chunk`. Смысл этой записи: пул памяти (alloc set) при проверке обнаружил, что заголовок одного chunk повреждён — в девяти случаях из десяти какой-то код записал данные за границами и потоптал метаданные соседнего chunk.

Трудность таких проблем в том, что **место, где всплывает ошибка, — не место дефекта**. WARNING печатается только при освобождении памяти и её проверке, а запись за границами могла случиться в любом участке кода задолго до этого. Ниже — полный ход того расследования; посмотрим, как с помощью gdb вернуть «место преступления».

**Сначала читаем информацию с места происшествия:**

```
regression=# SELECT t1.a, t1.c, t2.b, t2.c FROM prt1_e t1, prt2_e t2 WHERE (t1.a + t1.b)/2 = (t2.b + t2.a)/2 AND t1.c = 0 ORDER BY t1.a, t2.b;
WARNING:  problem in alloc set ExecutorState: bad single-chunk 0x7cfdd48 in block 0x7cfc580  (seg1 slice1 127.0.1.1:7003 pid=4295)
WARNING:  problem in alloc set ExecutorState: found inconsistent memory block 0x7cfc580  (seg1 slice1 127.0.1.1:7003 pid=4295)
WARNING:  problem in alloc set ExecutorState: bad single-chunk 0x7cfdd48 in block 0x7cfc580  (seg1 slice1 127.0.1.1:7003 pid=4295)
WARNING:  problem in alloc set ExecutorState: found inconsistent memory block 0x7cfc580  (seg1 slice1 127.0.1.1:7003 pid=4295)
WARNING:  problem in alloc set ExecutorState: bad single-chunk 0x87f85c8 in block 0x87f6e00  (seg0 slice1 127.0.1.1:7002 pid=4294)
WARNING:  problem in alloc set ExecutorState: found inconsistent memory block 0x87f6e00  (seg0 slice1 127.0.1.1:7002 pid=4294)
WARNING:  problem in alloc set ExecutorState: bad single-chunk 0x7d3c5c8 in block 0x7d3ae00  (seg2 slice1 127.0.1.1:7004 pid=4296)
WARNING:  problem in alloc set ExecutorState: found inconsistent memory block 0x7d3ae00  (seg2 slice1 127.0.1.1:7004 pid=4296)
WARNING:  problem in alloc set ExecutorState: bad single-chunk 0x87f85c8 in block 0x87f6e00  (seg0 slice1 127.0.1.1:7002 pid=4294)
WARNING:  problem in alloc set ExecutorState: bad single-chunk 0x7d3c5c8 in block 0x7d3ae00  (seg2 slice1 127.0.1.1:7004 pid=4296)
WARNING:  problem in alloc set ExecutorState: found inconsistent memory block 0x87f6e00  (seg0 slice1 127.0.1.1:7002 pid=4294)
WARNING:  problem in alloc set ExecutorState: found inconsistent memory block 0x7d3ae00  (seg2 slice1 127.0.1.1:7004 pid=4296)
```

Из WARNING можно извлечь несколько ключевых фактов:

(1) адрес повреждённого chunk известен: `0x7cfdd48` (на него указывает bad single-chunk);

(2) block, в котором он лежит, — `0x7cfc580`, а «found inconsistent memory block» для того же block означает, что и цепочная проверка всего блока рухнула;

(3) сразу несколько сегментов (seg0/seg1/seg2) сообщают об этом — значит, это не дрожание окружения, а детерминированный логический баг.

С точным адресом в руках план максимально прямолинеен: ставим **условную точку останова** на распределителе памяти (AllocSetAlloc из aset.c), перехватываем тот самый вызов, который «при выделении вернул этот адрес», а затем вешаем на этот адрес **аппаратный watchpoint** — кто по нему запишет, тот и преступник.

**Сессия gdb:**

Отладка:

```
(gdb) b aset.c:1109 if chunk=0x7cfdd48
Breakpoint 1 at 0x105d420: file aset.c, line 1109.
(gdb) c
Continuing.

Thread 1 "postgres" hit Breakpoint 1, AllocSetAlloc (context=0x787ac50, size=4096) at aset.c:1109
1109		block->freeptr += (chunk_size + ALLOC_CHUNKHDRSZ);
(gdb) p chunk
$1 = (AllocChunk) 0x7cfdd48
(gdb) p chunk->size
$2 = 9187201950435737471
(gdb) p &chunk->size
$3 = (Size *) 0x7cfdd48
(gdb) watch (*((Size *) 0x7cfdd48))
Hardware watchpoint 2: (*((Size *) 0x7cfdd48))
(gdb) i b
Num     Type           Disp Enb Address            What
1       breakpoint     keep y   0x000000000105d420 in AllocSetAlloc at aset.c:1109
	stop only if chunk=0x7cfdd48
	breakpoint already hit 1 time
2       hw watchpoint  keep y                      (*((Size *) 0x7cfdd48))
(gdb) d 1
(gdb) c

```

## Разбор

Схема этого случая напрямую переносится на расследование порчи памяти в любом C/C++ проекте:

(1) сперва извлечь из журнала ошибок **точный адрес** — это единственная надёжная опора;

(2) условная точка останова `b aset.c:1109 if chunk=0x7cfdd48` перехватывает момент выделения и подтверждает, кому достался этот адрес;

(3) `watch (*(Size*)0x7cfdd48)` — аппаратный watchpoint — ждёт, пока виновник проявится: аппаратные точки не переписывают память и не меняют поведение программы, поэтому при порче памяти они надёжнее всего;

(4) после запуска стек вызовов в момент срабатывания watchpoint — это полная картина записи за границами.

Обратите внимание: на первом шаге `p chunk->size` выдал `9187201950435737471` (0x7F7F7F7F7F7F7F7F) — куча 0x7F, типичный признак затёртой памяти: код, наступивший на неё, писал целую пачку флагов или заливочных значений. Глобальный поиск этого значения по коду часто выводит прямо на виновника.

Оставлю вопрос: если запись за границами происходит в дочернем процессе после fork, а вы отлаживаете родительский, как нужно скорректировать описанный процесс? Ждём обсуждения в комментариях.
