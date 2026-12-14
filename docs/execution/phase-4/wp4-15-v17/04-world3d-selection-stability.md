# WP4.15-V17.4 — estabilidad de selección World3D

**Fecha:** 2026-12-14. **Estado:** CONDITIONAL; un recorrido instrumentado PASS, intermitencia histórica aún sin causa.

## Evidencia previa

El smoke V16 de 50 ciclos registró un timeout al esperar que la selección por ID llegara al contenedor World3D después de un cambio de vista. La excepción anterior sólo guardaba el timeout de Playwright, sin el estado de selección, la proyección ni el ciclo de vida de la vista. Los recorridos posteriores de 10 y 50 ciclos terminaron correctamente. Esa secuencia no demuestra todavía una carrera específica ni un defecto reproducible de reglas o del Worker.

## Instrumentación V17

`scripts/world3d-district-pilot-smoke.mjs` ahora conserva `selectionDiagnostics` también cuando termina en FAIL y registra para cada transición de la prueba el modo solicitado/activo visible en botones, presencia de ambos canvas, disponibilidad de los controles World3D mediante el hook de prueba `ready()`, métricas, distrito, ID proyectado, entidad seleccionada y tick. La traza permite ubicar si la selección se pierde antes de montar World3D, después de montar el canvas o al volver a 2.5D. El hook sólo se publica con `cameraTest=1`.

Dos recorridos headed V17 de **50 ciclos cada uno terminaron PASS** en Chromium/ANGLE Intel: cero errores de página/red y selección `parcel_00000001` conservada al cambiar de vista. El primero mantuvo tick 2846 estable en el par de capturas pausadas. Los datos se guardan en `artifacts/qa-playtest/wp4-15-v17/04-world3d/{world3d-district-smoke.json,repeat/world3d-district-smoke.json}`; las capturas `paused-pair-2-5d.png` y `paused-pair-world3d.png` del primero comparten seed 1, distrito Barrio del Umbral, ID seleccionado y SHA256 de proyección `8cb4106933f820d35e059714cae981a7138b7f10611ccc649f3cdcb606ce70c4`. El par muestra la misma ficha de parcela y dos representaciones distintas; no constituye aceptación artística humana.

**Pendiente:** el timeout histórico no se reprodujo en estos 100 ciclos, pero no se identificó su causa. Si reaparece, investigar la secuencia concreta de montaje, picking y publicación de proyección antes de modificar el runtime. La retención de memoria y las pausas de alternancia registradas en V17.2 siguen siendo un gate separado.
