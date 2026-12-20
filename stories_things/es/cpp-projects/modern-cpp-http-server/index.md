# Servidor HTTP con corrutinas de C++20

[Light City · CPlusPlusThings](https://light-city.github.io/stories_things/es/cpp-projects/modern-cpp-http-server/) · 2026-10-12

## Servidor HTTP en C++ moderno

Últimamente los miembros de la comunidad 星球 me preguntan a menudo si tengo proyectos relacionados con redes, así que escribí un proyecto completo basado en C++ moderno gestionado con CMake.

El proyecto tiene las siguientes características:

- Abundantes características del C++ moderno
  - Relacionadas con C++20
    - cortouine
    - concept
    - std::format
    - std::span
  - Relacionadas con C++17
    - inicialización en el if
    - enlaces estructurados
    - optional
- Mecanismo de eventos eficiente
  - Usa `epoll` para implementar el bucle de eventos y gestionar gran cantidad de conexiones de clientes. `epoll` es una herramienta eficiente de la plataforma Linux para manejar E/S de alta concurrencia: puede monitorizar a la vez los eventos de múltiples descriptores de archivo, reduciendo eficazmente la sobrecarga de llamadas al sistema y mejorando la concurrencia de las operaciones de E/S.
  - El servidor monitoriza los eventos de conexión en el bucle de eventos principal mediante un `epoll_wait` no bloqueante, evitando el cuello de botella de rendimiento de la E/S bloqueante tradicional.
- Corrutinas y programación asíncrona
  - Adopta las corrutinas de C++20 para simplificar la implementación de tareas asíncronas, ofreciendo una escritura similar al código síncrono que hace la lógica más clara. En el proyecto se leen y escriben de forma asíncrona los datos del cliente mediante `co_await`, reduciendo la sobrecarga de los cambios de contexto de hilo.
  - Implementa las clases `SocketAwaiter` y `AsyncSocketOperation` para encapsular las operaciones asíncronas de lectura y escritura del socket, haciendo que escribir código de procesamiento asíncrono sea más conciso y natural.
- Procesamiento asíncrono de las operaciones de E/S de archivos
  - El servidor admite la lectura asíncrona del contenido de archivos HTML mediante `std::async`, evitando bloquear el hilo principal y respondiendo así más rápido a las peticiones de los clientes.
  - Al atender una petición, lee de forma asíncrona los archivos necesarios y los cachea en memoria, reduciendo el impacto de las operaciones de E/S en el rendimiento.
- Operaciones de socket no bloqueantes
  - Usa `fcntl` para poner el socket en modo no bloqueante, garantizando que las operaciones `accept` y `read/write` no bloqueen el hilo principal del servidor. Esto es especialmente importante en escenarios de alta concurrencia y mejora notablemente la capacidad de procesamiento concurrente del servidor.

Resultado del proyecto:



Forma de estudiarlo: cuenta con documentación detallada + código; se puede comprar por separado añadiendo el WeChat de abajo o uniéndose a la comunidad 星球.
