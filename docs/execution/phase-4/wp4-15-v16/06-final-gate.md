# WP4.15-V16.6 — gate final

**Fecha:** 2026-12-13
**Rama:** `wip/organization-headquarters`
**HEAD evaluado:** `8458302` (`test(render): improve selection timeout diagnostics`).
**Decisión:** **CONDITIONAL GO para continuar desarrollo; NO GO para release.**

## Resultado de verificaciones

| Área | Comando / evidencia | Resultado |
|---|---|---|
| Lint y arquitectura | `pnpm lint`; `pnpm test:architecture` | PASS; límites de arquitectura y fixture negativo detectado |
| Typecheck y build | `pnpm typecheck`; `pnpm build` | PASS; bundle principal 3.246,32 kB / 792,03 kB gzip; queda advertencia de chunk >500 kB |
| Shared | `pnpm --filter @landlord/shared test` | PASS, 81/81 |
| Web | `pnpm --filter @landlord/web test` | PASS, 511; 4 omitidas de 515 |
| Simulación | `pnpm --filter @landlord/simulation test` | PASS, 703; 22 omitidas de 725 |
| Reconciliación del test rival | `rival-economic-adaptation.test.ts` | Inicialmente FAIL en tres cierres: V16.2A alinea el vencimiento al siguiente cierre mensual y liquida una cuota adicional (−51 u. caja/−50 u. principal por mes). Tras verificar tick/calendario y corregir sólo los valores de expectativa, el caso aislado pasa y la suite integral queda 703/703. Commit `485f0a1`; no se alteró lógica económica. |
| Snapshot y estado canónico | `snapshot.test.ts`, `canonical-state.test.ts` | PASS, 12/12 |
| Smoke multiparcela | `pnpm smoke:vd-ux` | PASS, 27 pasos, 0 errores. No se regeneran goldens: las 20 capturas que escribió el script se restauraron a su baseline limpio. |
| Traslado multidistrito | `node scripts/v16-transfer-e2e.mjs` | PASS, 7 pasos en 9 barrios: traslado, llegada, compra, obra, asignación y save/load |
| E2E financiero | `v16-loan-e2e.mjs`; `v16-insurance-maintenance-e2e.mjs` | PASS; garantía/préstamo/cuota y seguro/primas/reparación/persistencia |
| Producción y snapshots | `v16-production-pause-e2e.mjs`; `v16-import-snapshot-e2e.mjs` | PASS; planta de cemento de 2 parcelas, ciclo, pausa/reanudación, save/load, exportación e importación |
| Campañas | Matriz V16 opt-in | PASS, 36 campañas × 24 meses, 5 hitos, replay determinista y 0 violaciones estructurales |
| Soak gráfico | Acta V16.4 y JSON bajo `artifacts/qa-playtest/wp4-15-v16/04-render/soak/` | 30,17 min 2.5D + 60,18 min alternando; 119 cambios, cinco cambios de distrito y save/load; 0 errores y 0 peticiones fallidas. PSS/máximos siguen CONDITIONAL. |
| Smoke World3D | 50 ciclos headed; reintentos de 10 y 50 ciclos bajo `04-render/recheck*` | Los dos reintentos pasan con selección, save/load y fallback. Hubo un primer timeout de selección tras 33 cambios sin error de página/red; no se reprodujo en las dos corridas siguientes. La instrumentación ahora guarda estado y captura al fallar (commit `8458302`). |
| Benchmark browser disponible | `benchmark:browser`, Chromium, 30 s + 5 s warmup, World3D off/on y 10 ciclos | PASS operacional; corre headless con SwiftShader. p95 35,9 ms apagado y 36,9 ms con ciclos/World3D, pero es una fixture de benchmark y no evidencia de GPU ni reemplazo del soak headed. Worker no diverge; 2/2 save/load. |
| Presupuesto binario | `pnpm art:binaries:check` | PASS, 2.081 binarios; máximo 1 MiB, 175 excepciones registradas |
| Referencias runtime | `pnpm art:runtime-references:check` | PASS, 1.902/1.902; 0 faltantes, huérfanos, hashes divergentes o referencias prohibidas |
| Guard de licencias runtime | `pnpm art:licenses:check` | PASS para los tres manifiestos `runtime-assets*.json` que inspecciona el guard |
| Review humano V.d | Acta V16.5 | PENDING; paquete visual parcial, no sustituye evaluación humana |

## Gate A — gameplay y estabilidad

**CONDITIONAL.** Traslados, construcción, finanzas, producción, save/load/import y smoke multiparcela pasan con controles públicos. Las 36 campañas son reproducibles y estructuralmente íntegras, pero sólo 3/36 comparaciones favorecen al jugador en patrimonio y la matriz no ejercita industria/traslados durante campaña. La estabilidad encabezada es prolongada y funcional, pero los máximos de tarea/frame y la subida de PSS agregada no permiten descartar retención ni certificar ausencia de pausas visibles. Faltan capturas representativas de ciudad completa, centro cívico, suelo público y fin de campaña; el playtest humano sigue PENDING.

## Gate B — World3D experimental

**CONDITIONAL; permanecer desactivado por defecto.** El piloto alterna y conserva selección/estado en reintentos de 50 ciclos, usa geometría proxy y cae a 2.5D sin WebGL. El soak de una hora registra 119 alternancias y cero errores de página/red. El timeout intermitente de la primera repetición queda preservado; no se atribuye a un defecto del renderer al no reproducirse. La memoria PSS crece durante el soak y no hay medición fiable de VRAM; falta diagnóstico por renderer/proceso antes de afirmar liberación sin residuo.

## Gate C — distribución y licencias

**BLOCKED para release/distribución pública.** El presupuesto de binarios y referencias runtime pasa. `art:licenses:check` también pasa, pero su alcance son manifiestos generados `runtime-assets*.json`; no valida todos los recursos públicos. Persisten dos assets bajo `apps/web/public/assets/ui/` con `license: not_stated`:

- `landlord-sections/manifest.json` → `section-board.webp`.
- `landlord-characters/manifest.json` → `plantilla-personajes.webp`.

Estos assets no quedan autorizados para distribución por el resultado del guard. Obtener evidencia suficiente de licencia o excluirlos del paquete de distribución antes de release; esta fase no los altera.

## Matriz de cierre

| Área | V16 | Estado |
|---|---|---|
| Traslado de cuadrillas UI | Traslado y trabajo remoto demostrados en 9 barrios | PASS, alcance de una cuadrilla/destino probado |
| Operaciones inmobiliarias y multiparcela | UI real; `pnpm smoke:vd-ux` | PASS |
| Préstamos, garantías, seguro y mantenimiento | E2E UI y cuota mensual | PASS |
| Producción, SnapshotV3 y export/import | E2E UI en dos solares | PASS |
| Campañas múltiples | 36 × 24 meses, tres seeds | PASS estructural; balance CONDITIONAL |
| Render 2.5D | Soak headed de 30 min y uso en sesión de 60 min | CONDITIONAL por pausas máximas y PSS |
| Alternancia y World3D | 119 alternancias, smoke headed de 50 ciclos | CONDITIONAL; experimental |
| Suite técnica | lint, typecheck, arquitectura, build, shared, web, simulation | PASS; 22 omisiones de simulation y 4 de web registradas |
| Aceptación humana | Paquete V.d parcial | PENDING |
| Distribución/licencias | Dos manifiestos públicos `not_stated` | BLOCKED |

## Estado Git y continuación

Commits de V16.4 a V16.6: `22ff111` (soak doble renderer), `ded02d0` (paquete humano), `485f0a1` (expectativa de cuota rival), `8458302` (diagnóstico de selección). El commit de este acta es local. La rama no se publica: sin push ni merge. Permanecen fuera de stage y sin modificación los dos JPG preexistentes `docs/art/golden/vd-h1/overlay-land-value.jpg`, `docs/art/golden/vd-h1/overlay-security.jpg` y `firebase-debug.log`.

**Siguiente:** revisión humana del checklist V.d, completar capturas de las escenas faltantes, investigar la tendencia PSS por proceso/renderer, y resolver licencias de los dos assets públicos antes de reconsiderar release. No activar ni promover World3D como parte de este cierre.
