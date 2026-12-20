# Анализ памяти с помощью Valgrind Massif

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/ru/cpp-memory-debug/valgrind-massif-memory/) · 2026-12-19

gpstart -a --wrapper=valgrind --wrapper-args=" --tool=massif --time-unit=B --detailed-freq=1 --massif-out-file=/tmp/massif.out.%p"

![](https://light-city.github.io/stories_things/assets/images/2024/mem/massif/mss.png)

```
ms_print xxx.out | more
```

https://valgrind.org/docs/manual/ms-manual.html

![](https://light-city.github.io/stories_things/assets/images/2024/mem/massif/ms_print.png)



valgrind -v --tool=massif --time-unit=B --detailed-freq=1 --massif-out-file=./massif.out  ./a.out
