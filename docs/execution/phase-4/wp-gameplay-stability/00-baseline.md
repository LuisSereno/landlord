# FASE 00 — Baseline técnico de Gameplay Stability (2026-12-12)

## Decisión

**PASS WITH BASELINE DEBT.** El árbol coincide con la referencia acordada y el conjunto por defecto
termina con 22 fallos de simulación. La cifra coincide con D-113, que atribuye 22 fallos a baseline
tras contrastar un worktree limpio en este HEAD. Esta corrida registra por primera vez aquí los
nombres completos; no se repitió toda la suite ni se compararon sus 22 fingerprints caso a caso contra
ese worktree. Por tanto, la causa concreta de la mayoría sigue abierta para FASE 01.

No se modificaron código, reglas de juego, pruebas, snapshots ni expectativas durante esta fase.

## Referencia y entorno

| Campo | Resultado |
|---|---|
| Rama | `wip/organization-headquarters` |
| HEAD inicial y final | `3ffbc491d78f354c6d60627b5166fee92e471253` |
| Referencia esperada | `3ffbc491d78f354c6d60627b5166fee92e471253` |
| Node / pnpm | `v24.19.0` / `12.11.2` |
| Estado previo | Sólo `firebase-debug.log` modificado; se preservó y no se añadió al acta ni al commit |

## Checks

| Comando | Resultado | Evidencia y límites |
|---|---|---|
| `pnpm typecheck` | PASS | Tres paquetes compilaron sin errores. |
| `pnpm lint` | FAIL | 63 errores ESLint en 20 archivos. La ejecución se detiene antes de `check:architecture`; se corrió `pnpm test:architecture` por separado. El árbol de código estaba en HEAD, pero el conteo anterior documentado (51, 2026-11-25) es de otra fecha y no atribuye estos 63 errores caso a caso. |
| `pnpm build` | PASS | Vite 8.3.4; bundle principal 3,051.11 kB sin minificar/gzip 731.52 kB. Sigue la advertencia del límite de 500 kB. |
| `pnpm test` | FAIL | Shared: 14 archivos, 81/81 tests pasan. Simulation: 89 archivos, 647 pasan, 22 fallan, 20 se omiten; duración total 1,199.34 s. La recursión se detiene al fallar simulation, por lo que web y arquitectura se verificaron por separado. |
| `pnpm --filter @landlord/web test` | PASS | 58 archivos pasan, 1 omitido; 490 pasan y 4 se omiten. |
| `pnpm test:architecture` | PASS | `Architecture negative fixture is detected.` |
| Tests dirigidos D-113/D-114 | PASS | 5 archivos, 27 tests: `worker-runtime`, cliente Worker, `ReleaseCrew`, `SetProductionPaused` y cierre de campaña. |

### Clasificación de suites

- **Unitarias/contratos:** `packages/shared/src` y la mayor parte de `packages/simulation/src`; se ejecutan en el test por defecto.
- **Integración/save-load:** `phase4-integration`, pruebas canónicas, Worker y escenarios de economía se mezclan en la suite de simulación; no son una suite aislada.
- **Web/UI:** `apps/web/src` sí tiene tests Vitest; el comando raíz no llegó a ellos por el fallo de simulation, pero el paquete pasó al ejecutarse por separado.
- **Balance y benchmarks:** los comandos dedicados (`balance:campaign`, `balance:playable`, `benchmark`, `benchmark:browser`, `soak`, `system:cost`, `services:balance`, `placement:*`, `road:benchmark`, entre otros) no se ejecutaron. Dependen de variables explícitas y no forman parte del test por defecto.
- **Navegador real:** los smokes (`smoke:phase2`, `smoke:alpha`, `smoke:vd-core-loop`, `smoke:vd-ux`) no se ejecutaron en esta auditoría. Los tests Vitest web usan el entorno de pruebas configurado, no sustituyen esos smokes.
- **Omitidos por configuración:** el test por defecto informó 12 archivos y 20 tests omitidos; el inventario de `skipIf` confirma que hay gates activados sólo por variables de entorno.

## Fallos de simulation

Cada fila falló una vez en la corrida completa. La clasificación **baseline** se apoya en D-113,
que reporta 22 fallos contrastados contra un worktree limpio en este HEAD. La causa funcional concreta
se marca como **abierta** cuando no hay atribución directa preservada; esta fase no la deduce del
nombre del test.

| Test exacto | Evidencia de esta corrida | Clasificación / causa |
|---|---|---|
| `building-reference-lifecycle.test.ts` — `libera al técnico y borra el backlog en el mismo tick del desescombro` | Esperaba `null`, recibió `{ kind: 'return_to_base' }` | FASE 01 confirmó expectativa S0.5 obsoleta tras D-110: se elimina la orden de mantenimiento y el técnico regresa a su sede. El test se ajustó en `01-baseline-failures.md`; no era un defecto del motor. |
| `canonical-state.test.ts` — `es idéntico antes y después de guardar y cargar` | Diferencia en el estado serializado | Baseline según D-113; causa de divergencia abierta. |
| `canonical-state.test.ts` — `guardar corriendo a 4x y cargar sigue siendo canónicamente idéntico` | Diferencia en el estado serializado | Baseline según D-113; causa de divergencia abierta. |
| `canonical-state.test.ts` — `el estado restaurado continúa de forma determinista` | Diferencia en el estado serializado | Baseline según D-113; causa de divergencia abierta. |
| `h1-footprint-interaction.test.ts` — `una obra activa es obstáculo y su objetivo respeta su huella` | Esperaba `true`, recibió `false` | Baseline según D-113; causa geométrica/táctica abierta. |
| `h1-footprint-interaction.test.ts` — `el sabotaje se resuelve junto a la huella: estar junto al ancla ya no basta` | Esperaba `building_00000001`, recibió `undefined` | Baseline según D-113; causa de interacción abierta. |
| `h1-footprint-interaction.test.ts` — `un técnico sólo apaga el fuego si está junto a la huella del edificio` | Esperaba `resolved`, recibió `active` | Baseline según D-113; causa de interacción abierta. |
| `headquarters.test.ts` — `keeps at least one legal, reachable headquarters site in both initial districts across 60 seeds` | Timeout configurado de 120 s; el fichero reportó 251,621 ms bajo carga | Baseline según D-113. Contención es posible, no demostrada como causa; repetir aislado. |
| `market-actionability.test.ts` — `fusiona el residuo con el vecino compatible de mayor borde compartido y reevalúa` | Esperaba `merged: 1`, recibió `merged: 2` | Baseline D-106 documentado; discrepancia de fusión, causa del segundo merge abierta. |
| `movement-tick-counter.test.ts` — `mueve al agente una sola celda en cada tick vencido y ninguna en los otros` | Esperaba 6 movimientos, observó 1 | Baseline según D-113; causa/cadencia abierta. |
| `movement-tick-counter.test.ts` — `publica la fase que el interpolador necesita: 0 al llegar, 0,9 en el último tick del tramo` | Esperaba `{ x: 5, y: 5 }`, recibió `{ x: 4, y: 4 }` | Baseline según D-113; causa/cadencia abierta. |
| `movement-tick-counter.test.ts` — `la cadencia publicada en la proyección es la separación real entre dos pasos` | Esperaba separación mayor que 1, recibió 1 | Baseline según D-113; causa/cadencia abierta. |
| `phase2.test.ts` — `repairs a deteriorated building through a timed crew assignment` | Esperaba salud 100, recibió 55 | Baseline según D-113; progresión de reparación abierta. |
| `phase4-integration.test.ts` — `cruza distrito, economía, contratos, reputación, inteligencia y elección con save/load` | Diferencia en el estado serializado | Baseline según D-113; causa de divergencia abierta. |
| `reputation.test.ts` — `la atribución pública del sabotaje nace con la ronda de detección` | El sabotaje de la seed 17 no se resolvió dentro del helper | Baseline según D-113; causa temporal/de resolución abierta. |
| `road-topology.test.ts` — `mantiene los distritos aprobados con frente, sin solapes y una red pública 4-conexa` | `mercado_del_norte/1`: esperaba 9 parcelas fragmentadas, recibió 10 | Baseline según D-113; causa de topología abierta. |
| `tick-conservation.test.ts` — `mantiene el digesto de carreras largas al optimizar el coste del tick` | Los 10 digests difieren de los valores comprometidos | Baseline conocido; deuda histórica de digestos con causa aún sin atribución completa. No se regeneran. |
| `urban-fabric.test.ts` — `partitions every developable cell into connected blocks separated by roads or obstacles` | La partición observada contiene celdas que no están en la expectativa | Baseline según D-113; causa de tejido/conectividad abierta. |
| `vd7a-multiparcel.test.ts` — `L · la acería sólo se acepta con tres parcelas` | Construcción rechazada donde esperaba aceptación | Baseline D-113; la prueba fue deuda histórica, pero la causa actual requiere aislar frente al generador vigente. |
| `vd7a-multiparcel.test.ts` — `el rival encuentra un site de tres parcelas para la acería` | No se creó site; `constructionSites[0]` es `undefined` | Baseline D-113; depende del fallo de selección/aceptación de acería, causa actual abierta. |
| `vd7a-multiparcel.test.ts` — `acepta una acería en un triplete natural de la seed 2026` | La construcción devuelve `false` | Baseline D-113; hubo una corrección histórica para seed 2026, pero la regresión/deriva actual debe aislarse. |
| `wp2_15.test.ts` — `applies two 50-point attacks as injury then death` | Esperaba salud 50, recibió 100 | Baseline según D-113; resolución táctica abierta. |

**Reproducibilidad:** los 22 nombres se observaron una vez en esta corrida. D-113 ya informa una
comparación con worktree limpio en el mismo HEAD y el mismo total de 22; esa corrida anterior no dejó
en el índice documental una matriz nominal completa para cotejar fingerprints. No se hizo una
segunda corrida completa porque la primera tardó casi 20 minutos.

## Fixtures y orden de ejecución

- La configuración Vitest limita el paralelismo a 4 workers. El test completo tardó 1,199.34 s y el
  test de sede agotó su timeout bajo esa carga; no se cambió la configuración.
- Se localizaron tests con escritura de evidencia/goldens condicionada (`ALPHA_FIXTURE_UPDATE`,
  `PSD_FIXTURE` o gates con salida explícita). La corrida por defecto no activó esas variables y
  `git status` no mostró fixtures versionadas modificadas.
- Los estados principales se crean en los cuerpos/helpers de test; la búsqueda no encontró una
  fixture de simulación global mutable compartida que explique por sí misma estos fallos.
- En FASE 01 se ejecutaron los dos archivos afectados por el contrato de retorno en ambos órdenes;
  los cuatro casos seleccionados pasaron en las dos ejecuciones. La suite completa de ciclo de vida
  pasó también. Esto descarta interferencia para ese grupo acotado, no para el resto de fallos.

## Lint: archivos con errores

La salida completa dio 63 errores ESLint en estos 20 archivos (sin warnings):

`apps/web/src/fx-lab/fx-candidate-qa.test.ts`, `apps/web/src/visual-slice/terrain-paint.ts`,
`artifacts/qa-playtest/act.mjs`, `artifacts/qa-playtest/cdp-keeper.mjs`,
`artifacts/qa-playtest/session-server.mjs`, `artifacts/qa-playtest/start-game.mjs`,
`scripts/build-building-style.mjs`, `scripts/d1113-phaser-capture.mjs`,
`scripts/d1113t-phaser-capture.mjs`, `scripts/fx-fire-sheet.mjs`, `scripts/fx-lab-capture.mjs`,
`scripts/fx-lab-smoke.mjs`, `scripts/fx-p95-attribution.mjs`, `scripts/fx-presets-capture.mjs`,
`scripts/lib/style-mood.test.mjs`, `scripts/material-maquette-ab-capture.mjs`,
`scripts/modern-condition-capture.mjs`, `scripts/modern-fire-capture.mjs`,
`tools/art-pipeline/blender/characters/wp_char_03/capture_phaser_lab.mjs`,
`tools/art-pipeline/blender/characters/wp_char_03/measure_phaser_performance.mjs`.

Es una foto del HEAD actual, no una comparación con un segundo worktree. No se modificó ninguno de
esos archivos.

## Cambios, riesgos y siguiente paso

- Archivos de producto, tests, snapshots y expectativas modificados: ninguno.
- Documento añadido: esta acta. El único cambio previo del árbol (`firebase-debug.log`) se preserva
  sin stage ni commit.
- Riesgo: el total coincide con D-113, pero la matriz exacta no tiene una segunda corrida completa ni
  cotejo nominal histórico; 22 debe tratarse como baseline para separar regresiones, no como deuda
  resuelta.
- **Siguiente fase recomendada:** FASE 01, comenzar por el primer grupo de fallos con causa raíz
  aislable y reproducir cada grupo en diferentes órdenes. No alterar más de una causa por intervención.
