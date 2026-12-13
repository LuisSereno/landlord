# WP4.15-V17.2 — memoria y pausas del render

**Fecha:** 2026-12-13. **Estado:** EN CURSO; falta cerrar alternancia y escenarios aislados.

## Entorno e instrumentación

Linux 7.0.0-44-generic (Ubuntu), Intel Core i7-10510U (8 CPU lógicas), Intel UHD Graphics CML GT2, Mesa 25.2.8, OpenGL 4.6 con direct rendering. Chromium headed del caché Playwright, viewport 1280×900, DPR 1. `scripts/v16-renderer-soak.mjs` registra RSS y PSS de todo el árbol Chromium desde `/proc/<pid>/smaps_rollup`, desglosado por proceso con `V17_PROCESS_DETAIL=1`; también toma heap JS, tiempos de fotograma y duración de long tasks. PSS no mide VRAM. Los datos se guardan en `artifacts/qa-playtest/wp4-15-v17/02-memory/` (local ignorado).

El primer registro de memoria antecede al arranque del juego; para tendencias se compara a partir del minuto 1. La etiqueta de tipo en el informe inicial incorpora argumentos de proceso por un defecto de parsing ya corregido para ejecuciones futuras; el PID y los valores PSS/RSS son válidos y los tipos se pueden separar por la primera palabra.

## Escenario A: 2.5D continuo

30,17 min en Chromium headed con simulación activa, 9 distritos, guardado/restauración a mitad del recorrido y cambio de distrito programado; **no es un aislamiento puro de 2.5D sin eventos**. Cero cambios a World3D, cero errores de página y cero solicitudes fallidas. PSS agregado: 1.174 MiB al minuto 1, 1.043 MiB al minuto 10, 1.037 MiB antes del guardado, 1.215 MiB al minuto 16 tras restaurar, 1.093 MiB al minuto 25 y 1.031 MiB al final tras GC explícita. La parte renderer pasó de 841 a 688 MiB entre minuto 1 y final. Heap JS medido en los intervalos: 195→225 MiB. Hubo 32 long tasks observadas, máximo 1.434 ms; ningún episodio >1,5 s en este escenario. Máximo intervalo de fotograma 1.450 ms.

La serie muestra un pico tras restauración y posterior recuperación, no una pendiente monótona en este tramo. No acredita ausencia de fugas en todas las interacciones ni calidad GPU general.

## Escenario C: alternancia

Ensayo de 30 min en un Chromium nuevo, con alternancia 2.5D/World3D cada 30 s, cambios de distrito, guardado/restauración y cambio de velocidad. Informe pendiente de cierre.

## Límites y siguiente paso

Faltan World3D continuo, distritos y persistencia como grupos aislados. El monitor de long tasks de este run conserva duración, no `startTime` ni atribución: una pausa >1,5 s sólo puede asociarse a un evento por ventana aproximada; no se atribuirá a GC o textura sin traza específica. Comparar después de alternancia por proceso, heap y estabilidad de recursos, y ejecutar una traza dirigida si aparecen pausas largas. Ningún cambio de render se justifica antes de reproducir una causa.
