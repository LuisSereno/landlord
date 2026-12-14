# WP4.15-V17.2 — memoria y pausas del render

**Fecha:** 2026-12-14. **Estado:** CONDICIONAL; falta atribuir la retención de alternancia.

## Entorno e instrumentación

Linux 7.0.0-44-generic (Ubuntu), Intel Core i7-10510U (8 CPU lógicas), Intel UHD Graphics CML GT2, Mesa 25.2.8, OpenGL 4.6 con direct rendering. Google Chrome for Testing 156.0.8078.4 del caché Playwright, headed, viewport 1280×900, DPR 1. `scripts/v16-renderer-soak.mjs` registra RSS y PSS de todo el árbol Chromium desde `/proc/<pid>/smaps_rollup`, desglosado por proceso con `V17_PROCESS_DETAIL=1`; también toma heap JS, tiempos de fotograma y duración de long tasks. PSS no mide VRAM. Los datos se guardan en `artifacts/qa-playtest/wp4-15-v17/02-memory/` (local ignorado).

El primer registro de memoria antecede al arranque del juego; para tendencias se compara a partir del minuto 1. La etiqueta de tipo en el informe inicial incorpora argumentos de proceso por un defecto de parsing ya corregido para ejecuciones futuras; el PID y los valores PSS/RSS son válidos y los tipos se pueden separar por la primera palabra.

## Escenario A: 2.5D continuo

30,17 min en Chromium headed con simulación activa, 9 distritos, guardado/restauración a mitad del recorrido y cambio de distrito programado; **no es un aislamiento puro de 2.5D sin eventos**. Cero cambios a World3D, cero errores de página y cero solicitudes fallidas. PSS agregado: 1.174 MiB al minuto 1, 1.043 MiB al minuto 10, 1.037 MiB antes del guardado, 1.215 MiB al minuto 16 tras restaurar, 1.093 MiB al minuto 25 y 1.031 MiB al final tras GC explícita. La parte renderer pasó de 841 a 688 MiB entre minuto 1 y final. Heap JS medido en los intervalos: 195→225 MiB. Hubo 32 long tasks observadas, máximo 1.434 ms; ningún episodio >1,5 s en este escenario. Máximo intervalo de fotograma 1.450 ms.

La serie muestra un pico tras restauración y posterior recuperación, no una pendiente monótona en este tramo. No acredita ausencia de fugas en todas las interacciones ni calidad GPU general.

## Escenario C: alternancia

30,18 min en un Chromium nuevo, 59 cambios de vista, cambios de distrito, guardado/restauración al minuto 15 y cambio de velocidad 1×→4×. Cero errores de página y cero solicitudes fallidas. WebGL: ANGLE sobre Intel UHD/Mesa OpenGL 4.6. PSS agregado: 1.161 MiB al minuto 1, 1.626 al 5, 1.578 al 10, 1.422 al 15, 1.647 al 20, 1.656 al 25 y 1.741 al final tras GC explícita. El grupo renderer pasó de 806 a 1.371 MiB, mientras GPU pasó de 129 a 107 MiB. La medición GPU es PSS del proceso, no VRAM. El heap JS observado fluctuó; la última muestra fue de aproximadamente 209 MiB.

Se registraron 207 long tasks, cuatro >1,5 s, máximo 1.669 ms; máximo intervalo de fotograma 1.733 ms. Los 59 cambios de vista tuvieron mediana 1.825 ms, p95 2.344 ms y máximo 3.138 ms. El monitor de este run conserva la duración y el intervalo de 1 minuto, sin `startTime`; no se puede atribuir causalmente cada pausa. El mismo proceso renderer del juego persistió desde minuto 1 hasta el final (739→1.304 MiB de PSS); no aparecieron procesos renderer adicionales. La serie de PSS crece tras los primeros minutos, pero la alternancia mezcla creación/destrucción de vistas, recarga y velocidad 4×. La causa de la retención no está demostrada.

## Escenario B: World3D continuo

30,21 min en un tercer Chromium, con World3D continuo, velocidad 1× y sin alternancia, guardado ni cambios de distrito. Cero errores de página y solicitudes fallidas. El PSS agregado pasó de 901 MiB en el minuto 1 a 862 en el 5, 826 en el 10, 812 en el 15, 811 en el 20, 823 en el 25 y 806 en el 29. El valor final de 1.197 MiB se tomó **después de volver a 2.5D** para cerrar el script y no representa World3D continuo. Hubo 13 long tasks, máximo 1.423 ms, ninguna >1,5 s; el máximo intervalo de fotograma World3D fue 600 ms. Este run registra `startTime` de cada long task. Las etiquetas de tipo de proceso de este informe se leen todas como `browser` por un defecto del parser; PID y PSS/RSS son válidos. El parser se corrigió después del run.

## Límites y siguiente paso

Una traza aislada de 5,21 min con 10 cambios cada 30 s, velocidad 1× y sin guardado ni cambios de distrito reprodujo el crecimiento: PSS del árbol 1.177→1.694 MiB entre minutos 1 y 5; renderer 750→1.284 MiB, mientras GPU 129→107 MiB. El heap JS observado fue 104, 119, 123, 119 y 264 MiB en esas muestras; por sí solo no explica el aumento del PSS renderer. Cero errores de página/red. Tres long tasks >1,5 s (1.533, 1.505 y 1.509 ms) comienzan 445, 429 y 442 ms después de solicitar el retorno a 2.5D. Esa asociación temporal localiza el tramo del ciclo de vida, pero no identifica aún la función ni el objeto retenido. Evidencia: `artifacts/qa-playtest/wp4-15-v17/02-memory/alternating-trace/alternating-60m-soak.json`.

Faltan distritos y persistencia como grupos aislados. El monitor de long tasks del primer run conserva duración, no `startTime` ni atribución: una pausa >1,5 s sólo puede asociarse a un evento por ventana aproximada. No se atribuirá a GC o textura sin traza de asignaciones/perfil de ejecución. La retención y las pausas de alternancia están reproducidas; queda investigar su causa antes de modificar el render.
