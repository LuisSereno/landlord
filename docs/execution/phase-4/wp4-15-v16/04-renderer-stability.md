# WP4.15-V16.4 — estabilidad 2.5D y World3D

**Fecha:** 2026-12-13
**Estado:** CONDITIONAL — alternancia, persistencia y ejecución prolongada PASS en este equipo; la memoria del árbol Chromium y los máximos de tarea dejan incertidumbre de retención.
**HEAD medido:** `63855cb` (`test(balance): evaluate multidistrict campaigns`).

## Entorno

- Linux Mint 22.3; Chromium headed 156.0.8078.4; viewport 1280×900, DPR 1.
- Phaser 4.3.0. GPU presente: Intel UHD Graphics CML GT2 y NVIDIA GeForce MX250. Mesa 25.2.8 declara renderizado directo acelerado en Intel; el navegador informa ANGLE con `Intel, Mesa Intel(R) UHD Graphics (CML GT2), OpenGL 4.6`. No se midió VRAM. No se ejecutó el navegador sobre la MX250.
- El build V16.4 inicial pasa; bundle principal 3.246,32 kB / 792,03 kB gzip, con advertencia existente de chunk superior a 500 kB.

## Recorridos y medición

El script `scripts/v16-renderer-soak.mjs` inicia una partida desde la portada, selecciona el perfil de nueve barrios y no muta la proyección. Usa la partida viva, los selectores de vista, distrito, velocidad y guardado. Captura intervalos por minuto, errores de navegador/red, JS heap, PSS/RSS del árbol de Chromium, tareas largas y tiempos de transición. El tramo World3D se limita al barrio piloto. `scripts/world3d-district-pilot-smoke.mjs` permite configurar el número de ciclos; se ejecutó también el piloto headed de 50 ciclos.

| Recorrido | Duración | Resultado observado |
|---|---:|---|
| Referencia 2.5D, 1× | 30,17 min | 30 intervalos, 2 cambios de distrito, save/load con caja 12.000 u. conservada y vista 2.5D; 0 errores y 0 peticiones fallidas. |
| 2.5D ↔ World3D, 1× y 4× | 60,18 min | 119 cambios registrados (mínimo requerido: 50), 5 cambios de distrito confirmados, save/load en el minuto 30, caja 12.000 u. conservada y vista restaurada a 2.5D; 0 errores y 0 peticiones fallidas. |
| Piloto headed | 50 ciclos | 3.891 meshes proxy y 2 draw calls reportados; selección, compra, save/load, pausa y fallback WebGL cubiertos por el smoke. |

Las dos sesiones usaron el mismo viewport/DPR y el barrio piloto `Barrio del Umbral`. La referencia no activa World3D; el tramo alternado recoge muestras por renderer en la misma partida viva. El 30-minute soak es 2.5D a 1×; el soak alternado usa 1× en la primera mitad y 4× tras la restauración de mitad de sesión.

## Frame pacing y tareas largas

En los 30 intervalos de referencia 2.5D, la mediana de los p50 por minuto es 16,7 ms y el p95 de los p95 por minuto es 16,8 ms. El peor p95 por minuto fue 83,4 ms; el frame máximo observado fue 2.033 ms. Se registraron 46 tareas largas, máximo 2.005 ms.

En los 60 intervalos alternados, ambos renderers tienen 60 muestras: p50 por minuto 16,7 ms; p95 de los p95 por minuto 16,8 ms. El p99 por minuto llega a 50 ms en 2.5D y 133,3 ms en World3D. Los frames máximos por minuto llegaron a 1.583 ms y 1.667 ms, respectivamente. Se registraron 409 tareas largas, máximo 1.559 ms. Son máximos aislados de intervalos de UI/navegación y no representan el pacing ordinario; siguen siendo latencia visible que debe evaluar el responsable.

El cálculo resume percentiles reportados por cada intervalo, no reconstruye una distribución global de frames, porque el monitor sólo conserva agregados por minuto. No declarar un gate estricto de 60 FPS a partir de estos resultados.

## Memoria y estabilidad funcional

- Heap usado muestreado durante el soak alternado: 101–306 MiB; lectura final, después de solicitar GC y esperar 10 s: 277 MiB. La sesión de referencia cerró en 189 MiB. La variación no es monótona y por sí sola no prueba una fuga.
- PSS agregado de procesos descendientes de Chromium: 340 MiB inicial, máximo 1.829 MiB al final tras GC/espera; mediana de las primeras cinco muestras completas 1.434 MiB y de las últimas cinco 1.694 MiB. La subida tardía merece una medición adicional con desglose por proceso/renderer. El dato incluye los procesos del navegador y GPU; no identifica objetos retenidos ni VRAM, por lo que tampoco demuestra una fuga.
- No se observó pérdida de caja, barrio, vista restaurada ni error WebGL durante el recorrido. Los cinco cambios de distrito alternaron a otro distrito y regresaron al piloto.
- No hubo caída de página ni petición fallida. No se midieron comandos pendientes ni latencia Worker/UI en estos intervalos.

No se localizó un objeto, listener o recurso con causa concreta de liberación defectuosa. No se hizo una optimización de render. El aumento de PSS a largo plazo impide declarar ausencia de retención residual relevante con la evidencia actual; se conserva como pendiente de diagnóstico, sin atribuirlo a World3D.

## Evidencia local

Los datos y capturas están bajo `artifacts/qa-playtest/wp4-15-v16/04-render/`, ignorado por Git:

- `world3d-district-smoke.json` y capturas del piloto de 50 ciclos.
- `soak/reference-30m-soak.json`, `soak/alternating-60m-soak.json` y `soak/soak-summary.json`.
- `soak/reference-30m-start-2-5d.png`, `soak/alternating-60m-start-2-5d.png`, `soak/alternating-60m-world3d.png` y captura final 2.5D.
- Las variantes `soak-smoke-*` son pruebas de calibración breves y no se usan como evidencia de duración.

## Verificaciones y decisión

- `pnpm build` — PASS al inicio de V16.4.
- `pnpm exec prettier --check scripts/v16-renderer-soak.mjs scripts/world3d-district-pilot-smoke.mjs` — PASS.
- `pnpm exec eslint scripts/v16-renderer-soak.mjs scripts/world3d-district-pilot-smoke.mjs` — PASS.
- Soak 30+60 min y piloto headed de 50 ciclos — PASS funcional acotado; memoria de proceso CONDITIONAL.
- No se modificó el render runtime; no se ejecutó la matriz final V16.6 en esta fase.

**Decisión V16.4:** CONDITIONAL. Los renderers alternan y mantienen el flujo jugable por una hora en Intel UHD acelerada; no hay error de navegador ni corrupción de estado. Los picos visibles y la tendencia de PSS impiden cerrar el criterio de memoria/ausencia de retención indefinida. World3D continúa experimental y desactivado por defecto. No extrapolar a GPU dedicada.

## Git y siguiente fase

Rama `wip/organization-headquarters`; commit previsto para esta fase, sin push ni merge. Los JPG preexistentes y `firebase-debug.log` siguen fuera de stage y sin modificación. Siguiente: V16.5, preparar el paquete de revisión V.d y mantener toda evaluación humana en PENDING.
