# FASE 04 — Velocidad efectiva y scheduler (2026-12-12)

## Resultado

**PASS con límites documentados.** En Chromium headless, el reloj del Worker procesó las cuatro
velocidades solicitadas a un ritmo efectivo de 99,38–99,76 % del nominal en ventanas activas de
30 s. La instrumentación QA mide demoras y trabajo del callback fuera de `GameState`; no altera la
partida ni el protocolo normal. A 16×, el p95 del trabajo del callback supera los 50 ms asignados a
cada intervalo, aunque esta muestra aún mantuvo el ritmo agregado cerca del nominal.

## Cambio y prueba de ticks

- `SimulationWorkerRuntime` se comparó en cada velocidad (1×/4×/8×/16×): cinco tandas de
  `advanceTicks(speed)` contra las mismas llamadas lógicas repetidas como `advanceTicks(1)`. El reloj
  llegó a `speed × 5` y el estado canónico final fue idéntico. Esto verifica que el batching no
  omite ni reordena ticks del motor en esas tandas; no es una prueba de soak ni de toda economía a
  largo plazo.
- El scheduler de `simulation.worker.ts` registra la demora respecto al siguiente callback de
  50 ms y la duración completa del callback que avanza y publica respuestas. Emite ventanas QA de
  20 muestras sólo para el Worker con nombre `landlord-stability-qa`. `SimulationWorkerClient`
  consume ese mensaje privado sólo en el callback QA y no lo entrega al protocolo de juego.
- La captura usa `SimulationMetricsPublished` del Worker para calcular ticks/s; queda marcado si
  un intervalo usa la proyección como fallback. También conserva la visibilidad real de cada
  muestra, el porcentaje del nominal, demoras, trabajo del callback y diferencias de proyecciones.

## Medición activa

Host: Linux x64, Intel Core i7-10510U @ 1.80 GHz, 8 CPUs lógicas, 16 GB; Chromium 156.0.8078.4;
headless; seed 1; ciudad de un barrio; saldo 12 000; rival conservador. Cada velocidad tuvo 5 s de
warmup y 30 s medidos en pestaña visible. Artefacto íntegro (ignorado por Git):
`artifacts/browser/gameplay-stability/2026-12-12T09-27-55.133Z-summary.json` y `.jsonl`.

| Solicitada | Nominal | Efectiva | % nominal | p95 demora scheduler | Máx. demora | p95 trabajo callback |
|---:|---:|---:|---:|---:|---:|---:|
| 1× | 20 t/s | 19,94 t/s | 99,70 % | 6,5 ms | 6,5 ms | 20,1 ms |
| 4× | 80 t/s | 79,81 t/s | 99,76 % | 11,2 ms | 173,1 ms | 25,0 ms |
| 8× | 160 t/s | 159,29 t/s | 99,56 % | 4,7 ms | 139,7 ms | 38,6 ms |
| 16× | 320 t/s | 318,01 t/s | 99,38 % | 7,7 ms | 88,7 ms | 57,6 ms |

El p95 y el máximo de demora son agregados por ventanas de 20 callbacks, no telemetría individual
completa. En todos los intervalos activos la pestaña informó `visible`; no se observó pérdida de
ritmo atribuible a ocultarla. En 16×, el callback p95 y sus picos pueden exceder el intervalo de
50 ms, una señal de posible carga/ráfaga que requiere hardware y soak adicionales. Las métricas
agregadas no demuestran fluidez visual.

Los mensajes de proyección recibidos y aplicados difieren más a velocidades altas; la UI coalesce
estados visuales intermedios conforme al contrato D-113. La prueba determinista de runtime confirma
que el avance lógico se conserva. La medición no afirma que cada proyección recibida se aplique.

## Límite de pestaña oculta

Se intentó abrir una segunda página y traerla al frente; `document.visibilityState` siguió siendo
`visible` en Chromium headless. El intento de forzar la visibilidad por CDP falló porque esta versión
no expone `Emulation.setPageVisibilityState`. Por tanto, las capturas ejecutadas con
`STABILITY_BACKGROUND=1` no se consideran pruebas de background throttling. Hace falta repetir en
un navegador/entorno que produzca una pestaña realmente oculta y verificar `visibilityState=hidden`.

## Checks

- `pnpm exec vitest run --config vitest.config.ts apps/web/src/worker/client.test.ts packages/simulation/src/worker-runtime.test.ts`:
  2 archivos, 22 tests PASS.
- `pnpm --filter @landlord/web typecheck`: PASS; `pnpm --filter @landlord/simulation typecheck`: PASS.
- ESLint focalizado en sesión, cliente, Worker y test runtime: PASS. ESLint completo del paquete
  mantiene dos errores fuera de esta fase: `_omit` en `fx-candidate-qa.test.ts` y `marking` en
  `terrain-paint.ts`.
- `pnpm --filter @landlord/web build`: PASS; Vite volvió a incluir `simulation.worker` (453,47 kB).
  Persiste el aviso de chunk principal de 3 053,34 kB (>500 kB).
- Partida real activa, sin errores de página: 30 s por velocidad, 1×/4×/8×/16×; tabla anterior.
- `node --check scripts/gameplay-stability-browser.mjs` y `git diff --check`: PASS.
- Los intentos de Chromium con pestaña secundaria no satisfacen el caso oculto; se excluyen sus
  valores de aceptación.

## Git, riesgo y siguiente fase

- Rama: `wip/organization-headquarters`.
- HEAD inicial de FASE 04: `05d8ec1dcc1960f6f590e0518937e328d7f4a7cd`.
- HEAD final: el commit local de esta acta, instrumentación QA y prueba de equivalencia de ticks.
- No se hizo push. `firebase-debug.log` es una modificación previa y permaneció fuera del stage.
- Límites abiertos: no se hizo soak largo ni medición en GPU/hardware adicional; 16× muestra
  callbacks p95 mayores que 50 ms; background real queda sin medir; no se midió por separado
  construcción de proyección ni structured clone.
- Siguiente: FASE 05, presentar velocidad efectiva y comandos pendientes sin modificar reglas del
  motor ni convertir telemetría visual en estado persistente.
