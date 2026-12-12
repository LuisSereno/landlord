# FASE 03 — Control Worker/UI y coalescencia (2026-12-12)

## Resultado

**PASS — D-113 basta para las proyecciones descartables; se corrigió una entrega tardía al destruir
el cliente.** No se añadió ACK ni contrapresión al protocolo. El Worker publica como máximo una
proyección por tanda y el cliente conserva una sola referencia `pendingProjectionPayload` con un
único flush programado; una ráfaga no crea una lista creciente de payloads. Al aplicar, el cliente
valida la última proyección y la pasa a la UI.

## Reproducción y corrección

Se añadió primero una regresión en `apps/web/src/worker/client.test.ts`:

```text
pnpm exec vitest run --config vitest.config.ts apps/web/src/worker/client.test.ts \
  -t "does not deliver a scheduled projection after the client is disposed"
```

Antes de corregir: **FAIL**; tras recibir una proyección y llamar inmediatamente a `dispose()`, el
timer todavía ejecutaba `onProjection`. La implementación ahora conserva y cancela el timer, limpia
el payload, marca el cliente como destruido y descarta eventos/timers que ya estuvieran encolados.
El test pasa también después de emitir otra proyección tras destruir el Worker.

## Verificación de transporte

- La prueba de ráfaga envía 500 proyecciones antes del flush de siguiente macrotarea; se entrega una
  sola, la última (tick 1008). Esto cubre la ruta de consumidor que no alcanza a aplicar cada
  actualización intermedia.
- Otra prueba combina 100 proyecciones con respuesta de cambio de distrito, guardado, comando de
  compra y error de disponibilidad. Cada respuesta conserva su `requestId`, `acceptedAtTick`, payload
  o código; la vista recibe sólo la proyección más reciente (tick 218).
- Las pruebas de `worker-runtime.test.ts` cubren inicialización, resultado de comando en el tick,
  guardado/carga y cambio de distrito sin alterar el estado canónico. La prueba de disposal cubre la
  desconexión del cliente y los callbacks tardíos.
- Los archivos de test ejecutados en ambos órdenes:
  `apps/web/src/worker/client.test.ts` y `packages/simulation/src/worker-runtime.test.ts`.
  Resultado en cada orden: **2 archivos, 21/21 tests PASS**.

## Costes observables y límites

La medición real de Chromium de FASE 02 vio que, al pausar y drenar durante 500 ms, la diferencia
recibidas/aplicadas persistía como ticks que nunca llegaron al callback: 3/67 a 1×, 36/135 a 4× y
44/134 a 8× en ventanas de 6 s. Es consistente con la coalescencia intencional de estados
intermedios; el cliente conserva el más reciente y no reporta crecimiento de una lista pendiente.
En la comprobación corta posterior a esta corrección (3 s por velocidad) quedaron 0/35, 2/70 y
7/72 sin callback tras pausar. La duración no demuestra ausencia de saturación en un soak.

Con el callback QA opt-in se separaron tiempos en una comprobación breve: p95 máximo por ventana del
handler de recepción 1,5/2,4/2,7 ms; validación Zod de la proyección 28,9/13,3/14,5 ms; callback de
aplicación a sesión React 0,2/0,1/0,2 ms, a 1×/4×/8×. Son muestras de Chromium headless, con pocas
observaciones por ventana; no equivalen a un p95 estable ni incluyen el commit visual posterior de
React/Phaser.

No se obtuvo una medición interna del coste de construir la proyección en `SimulationWorkerRuntime`
ni del tiempo exacto del structured clone del navegador. Se declara unavailable; el tamaño JSON
muestreado (~284 kB) sólo es una aproximación. La memoria RSS y los frame gaps están en los artefactos
de FASE 02. La contrapresión nueva sólo tendría sentido si un soak y el crecimiento de memoria
demostrasen una cola nativa o retención sostenida; las muestras actuales no demuestran eso.

## Checks

- Test de callback tardío antes del cambio: FAIL reproducido; tras el cambio: PASS.
- `pnpm exec vitest run --config vitest.config.ts apps/web/src/worker/client.test.ts packages/simulation/src/worker-runtime.test.ts`:
  2 archivos, 21 tests PASS.
- Mismo comando con orden de archivos inverso: 2 archivos, 21 tests PASS.
- `pnpm --filter @landlord/web typecheck`: PASS.
- ESLint focalizado en cliente, tests, sesión y script QA: PASS.
- `pnpm --filter @landlord/web build`: PASS; permanece la advertencia de chunk principal mayor a
  500 kB.
- Smoke de Chromium real a 1×/4×/8×, 3 s por velocidad: 19,50/79,25/157,37 ticks/s, cero errores de
  página. Validación/callback y drenaje registrados en
  `artifacts/browser/gameplay-stability/2026-12-12T09-11-58.220Z-summary.json` y `.jsonl`.
- `git diff --check`: PASS. La corrección no cambia mensajes, snapshots, `GameState` ni orden de
  comandos.

## Git, riesgo y siguiente fase

- Rama: `wip/organization-headquarters`.
- HEAD inicial de FASE 03: `4f6dd7baf8810fc99bb901ff9afcb90bd32d3846`.
- HEAD final: el commit local que contiene la guarda de `dispose()`, pruebas y mediciones de etapa.
- No se hizo push. `firebase-debug.log` es una modificación previa y se mantuvo fuera del stage.
- Riesgo abierto: no se observó un soak prolongado ni se inspeccionó la cola interna nativa del
  navegador; tampoco se midió por separado construcción, clone ni commit visual. D-113 sigue
  protegiendo resultados de comandos y demás respuestas importantes.
- Siguiente: FASE 04, medir velocidad efectiva frente a 1×/4×/8×/16× y scheduler sin omitir ticks.
