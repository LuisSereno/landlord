# FASE 02 — Observabilidad de estabilidad en navegador (2026-12-12)

## Resultado

**PASS — escenario real e instrumento reproducibles; sólo se hizo una verificación corta.** El
script conduce el menú de inicio, carga el Worker de simulación usado por la aplicación, compra una
parcela mediante la UI y toma muestras a 1×/4×/8× en contextos nuevos con la misma configuración.
No usa `BenchmarkApp` ni modifica el estado canónico para insertar métricas.

## Escenario y mediciones

Configuración explícita: seed `1`, perfil `ciudad_del_umbral_barrio_v1` (un barrio), caja `12000`,
rival `conservative`; acción jugable: comprar la primera parcela `marketable` del distrito observado.
Cada velocidad inicia una página nueva con la misma configuración, espera 2 s de calentamiento y
mide 6 s. Ambiente: Node `v24.19.0`, Chromium headless `156.0.8078.4`, Linux
`7.0.0-44-generic`, Intel Core i7-10510U, 8 CPU lógicas.

| Velocidad pedida | ticks/s observados | Proyecciones Worker recibidas | callbacks de proyección aplicados | no aplicadas tras pausa/drenaje | Heap JS al último muestreo | RSS renderer muestreado | p95 máx. recepción→callback | Long tasks | intervalo de frame máx. |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1× | 19,86 | 67 | 64 | 3 | 188 MB | 811–904 MB | 87,4 ms | 1 | 200 ms |
| 4× | 79,20 | 135 | 99 | 36 | 239 MB | 866–982 MB | 77,9 ms | 2 | 217 ms |
| 8× | 157,66 | 134 | 90 | 44 | 254 MB | 883–998 MB | 86,5 ms | 6 | 450 ms |

Las proyecciones muestreadas cada décimo mensaje ocuparon aproximadamente 283,8 kB como JSON UTF-8.
El tiempo p95 del handler de recepción fue 1,5–3,1 ms. La diferencia recibidas/aplicadas seguía
presente tras pausar y esperar 500 ms; el mapa de ticks sin callback dio la misma diferencia. A la
luz de `SimulationWorkerClient`, que reemplaza el payload pendiente por el más reciente antes de
validarlo, se atribuye a coalescencia intencional de proyecciones descartables, no a una cola viva
pendiente. Esta es evidencia para FASE 03, no una prueba de soak. Las páginas separadas y la duración
corta tampoco permiten tratar RSS/heap como una curva de crecimiento.

Las ventanas son breves y headless. El intervalo de frame más alto (450 ms a 8×) es una señal para
revisar bajo condiciones de hardware/render comparables; por sí solo no permite atribuir el coste al
Worker, Phaser o rasterizador. No se midió latencia de una interacción de HUD durante la ventana.

## Instrumentación y límites

- `scripts/gameplay-stability-browser.mjs` registra una línea JSON por intervalo en
  `artifacts/browser/gameplay-stability/` y un resumen JSON por corrida. Al terminar cada ventana
  pausa el juego y drena el hilo principal para distinguir callbacks pendientes de proyecciones que
  no se aplicaron.
- `apps/web/src/session/use-game-session.ts` incrementa contadores QA sólo cuando la URL incluye
  `stabilityQa=1` y el arnés inyecta el objeto de métricas. El callback corresponde a una proyección
  validada y entregada al setter React; no mide el final del commit visual del DOM/Phaser.
- Se miden ticks aplicados por segundo real, mensajes de proyección recibidos, callbacks aplicados,
  bytes JSON muestreados, tiempo del handler, recepción→callback, heap JS, RSS del proceso renderer
  de mayor memoria que informa CDP, `PerformanceObserver` long tasks y pausas entre frames.
- No está disponible el tiempo interno de construcción de la proyección ni el tiempo exacto de
  structured clone/transferencia. La latencia input→respuesta del HUD no se instrumentó; frame gaps
  y long tasks sólo sirven como indicadores de responsividad.
- La instrumentación QA y sus mapas/counters viven en memoria de página, nunca en `GameState`,
  proyección autoritativa, snapshot o digest. El tamaño de proyección es una aproximación por JSON,
  no bytes del structured clone.

## Reproducir

Desde la raíz del repositorio, con Chromium de Playwright instalado:

```bash
pnpm --filter @landlord/web build
pnpm exec node scripts/gameplay-stability-browser.mjs
```

Por defecto ejecuta 10 minutos por velocidad, calienta 30 s y escribe un registro cada 10 s. Para
una comprobación corta comparable:

```bash
STABILITY_RUN_MS=6000 STABILITY_WARMUP_MS=2000 STABILITY_SAMPLE_MS=2000 \
  pnpm exec node scripts/gameplay-stability-browser.mjs
```

Variables opcionales: `STABILITY_SEED`, `STABILITY_CITY`, `STABILITY_CASH`,
`STABILITY_RIVAL`, `STABILITY_SPEEDS`, `STABILITY_BASE_URL` y
`PLAYWRIGHT_CHROMIUM_EXECUTABLE`. El resumen guarda HEAD, configuración y ambiente para comparar
corridas. Los artifacts bajo `artifacts/` están ignorados por Git; conservarlos localmente o
copiarlos a un almacén de QA al hacer un soak.

## Verificación y evidencia

- `pnpm --filter @landlord/web typecheck`: PASS.
- `pnpm exec eslint apps/web/src/session/use-game-session.ts scripts/gameplay-stability-browser.mjs`:
  PASS.
- `node --check scripts/gameplay-stability-browser.mjs`: PASS.
- `pnpm --filter @landlord/web build`: PASS; conserva la advertencia existente de chunk mayor a
  500 kB.
- Ejecución final `STABILITY_RUN_MS=6000 STABILITY_WARMUP_MS=2000 STABILITY_SAMPLE_MS=2000`:
  tres velocidades, compra completada, cero errores de página. Resumen y registro:
  `artifacts/browser/gameplay-stability/2026-12-12T09-02-33.354Z-summary.json` y
  `artifacts/browser/gameplay-stability/2026-12-12T09-02-33.354Z.jsonl`.
- Smoke posterior a rebuild de 3 s por velocidad: cero errores de página; 19,59/78,84/157,83 ticks/s
  a 1×/4×/8×. Artefactos:
  `artifacts/browser/gameplay-stability/2026-12-12T09-04-27.050Z-summary.json` y `.jsonl`.
- `git diff --check`: PASS. La instrumentación no cambia snapshots, comandos ni las reglas del motor.

## Git, riesgo y siguiente fase

- Rama: `wip/organization-headquarters`.
- HEAD inicial de FASE 02: `fef25cba53b9c140be99fbd7ed90aaac04d8876b`.
- HEAD final: el commit local que contiene esta acta, el script y la sonda QA opt-in.
- No se hizo push. `firebase-debug.log` es una modificación previa y permanece fuera del stage.
- FASE 03 debe estresar consumidor lento y ráfagas, medir acumulación pendiente por separado de
  coalescencia esperada, y cubrir init, cambio de distrito, guardado y desconexión. La ejecución de
  6 s no certifica estabilidad prolongada ni aceptación humana del playtest V.d.
