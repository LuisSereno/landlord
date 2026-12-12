# FASE 05 — Velocidad y órdenes pendientes en la interfaz (2026-12-12)

## Resultado

**PASS.** El HUD identifica el control como velocidad solicitada y muestra una velocidad efectiva
observada sólo si se desvía al menos un 15 % durante una ventana sostenida. Las órdenes ahora siguen
una transición explícita «en cola → aceptado en el tick / rechazado»; no aparece confirmación de
ejecución antes de la respuesta del motor. La semántica y el protocolo de comandos no cambiaron.

## Implementación

- La sesión estima velocidad observada a partir de los ticks de `SimulationMetricsPublished` cada
  20 ticks. Mantiene una ventana móvil de hasta 5 s, exige al menos 2,5 s para publicar la tasa y
  actualiza la presentación como máximo una vez por segundo. El cálculo vive en React, es
  transitorio y no se serializa ni entra en `GameState`.
- El HUD conserva el ciclo 1×/2×/4×/8×/16× y etiqueta el botón «Velocidad solicitada». Una insignia
  accesible `role=status`/`aria-live=polite` presenta solicitada y efectiva cuando la diferencia
  relativa alcanza 15 %. Sin muestra suficiente, o si la desviación es menor, no presenta una tasa
  como efectiva.
- Pausar, reanudar, cambiar velocidad y cargar/reiniciar borran la ventana de estimación. Una
  velocidad nueva sólo se confirma en React después de que `SetRunState` responda correctamente.
- Al despachar un comando se muestra `En cola` con destino próximo tick o reanudación. La respuesta
  `RequestSucceeded` del Worker actualiza el texto a `Aceptado en el tick N`; `RequestFailed` lo
  cambia a `Rechazado`. El registro de diagnóstico/audio sigue separado del único status visible;
  guardar y restaurar conservan sus propios textos de éxito posteriores a la operación.
- Se actualizó el script de navegador para localizar el control con su etiqueta accesible y para
  probar la secuencia de feedback con `STABILITY_FEEDBACK_QA=1`.

## Verificación

- Vitest focalizado: `use-game-session.test.ts`, `game-hud.test.tsx`, `worker/client.test.ts` —
  3 archivos, 20 tests PASS. Incluye pausa/ejecución, cola, aceptación en tick, rechazo, ciclo de
  velocidades, umbral de desvío y el markup `role=status`, `aria-live=polite` y nombre accesible.
- Playwright/Chromium headless en partida nueva, seed 1: compra inicial confirmada por tick; flujo
  de guardado local; pausa; doble orden de compra; el status permanece en cola; reanudación; el
  motor acepta la primera y rechaza la segunda; restauración manual; recarga e inicialización de
  una sesión limpia. Checks registrados en
  `artifacts/browser/gameplay-stability/2026-12-12T09-49-03.757Z-summary.json` (artefacto ignorado).
  Ventana medida posterior: 19,73 ticks/s a 1×, cero errores de página. Esto valida el estado de
  feedback en el browser automatizado; no sustituye un playtest humano de legibilidad.
- `pnpm --filter @landlord/web typecheck`: PASS.
- ESLint focalizado en sesión, HUD y sus pruebas: PASS.
- `pnpm --filter @landlord/web build`: PASS; persiste el aviso de chunk principal de ~3,05 MB.
- `node --check scripts/gameplay-stability-browser.mjs` y `git diff --check`: PASS.

## Límites

- La velocidad efectiva es una estimación observada por la sesión, derivada de la cadencia de
  métricas que llega al hilo principal; no es una nueva garantía del scheduler ni reemplaza el
  benchmark de FASE 04. La insignia aparece sólo después de reunir ventana suficiente.
- La prueba de UI valida accesibilidad semántica mediante render estático y ejecuta el flujo real
  automatizado en Chromium. Falta revisión humana de lectura y contraste en distintos tamaños.
- La automatización de doble compra demuestra un rechazo visible, pero no cubre todos los tipos de
  comando o todos los mensajes de dominio.

## Git, riesgo y siguiente fase

- Rama: `wip/organization-headquarters`.
- HEAD inicial de FASE 05: `44d4cd8b0cd32dc60e48ba15951623c870630129`.
- HEAD final: el commit local de feedback de velocidad/comandos, pruebas y acta.
- No se hizo push. `firebase-debug.log` es una modificación previa y permaneció fuera del stage.
- No se cambió contrato, snapshot, reglas económicas, orden de ticks ni estado persistente.
- Siguiente: FASE 06, unificar el cálculo del patrimonio con evidencia de las fuentes actuales.
