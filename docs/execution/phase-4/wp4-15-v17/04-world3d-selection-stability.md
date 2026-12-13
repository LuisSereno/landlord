# WP4.15-V17.4 — estabilidad de selección World3D

**Fecha:** 2026-12-13. **Estado:** CONDITIONAL; falta repetir el smoke instrumentado.

## Evidencia previa

El smoke V16 de 50 ciclos registró un timeout al esperar que la selección por ID llegara al contenedor World3D después de un cambio de vista. La excepción anterior sólo guardaba el timeout de Playwright, sin el estado de selección, la proyección ni el ciclo de vida de la vista. Los recorridos posteriores de 10 y 50 ciclos terminaron correctamente. Esa secuencia no demuestra todavía una carrera específica ni un defecto reproducible de reglas o del Worker.

## Instrumentación V17

`scripts/world3d-district-pilot-smoke.mjs` ahora conserva `selectionDiagnostics` también cuando termina en FAIL y registra para cada transición de la prueba el modo solicitado/activo visible en botones, presencia de ambos canvas, disponibilidad de los controles World3D mediante el hook de prueba `ready()`, métricas, distrito, ID proyectado, entidad seleccionada y tick. La traza permite ubicar si la selección se pierde antes de montar World3D, después de montar el canvas o al volver a 2.5D. El hook sólo se publica con `cameraTest=1`.

**Pendiente:** ejecutar el smoke de 50 ciclos con esta instrumentación en Chromium headed, revisar errores de consola/red y repetir un recorrido prolongado comparable. Si aparece el timeout, investigar la secuencia concreta de montaje, picking y publicación de proyección antes de modificar el runtime. Cubrir además pausa, guardado/restauración y fallback WebGL que ya recorre el smoke.
