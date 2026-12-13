# WP4.15-V16.1B — disponibilidad del traslado en dominio

**Fecha:** 2026-12-13
**Estado:** PASS en pruebas focalizadas.
**Causa raíz:** el dispatcher iniciaba el viaje sin comprobar una orden asignada o el estado de todos
los miembros de la cuadrilla.

## Cambio

`TransferCrew` ahora rechaza con `CREW_UNAVAILABLE` si la cuadrilla sigue asignada a cualquier obra,
si un miembro tiene tarea, no está en estado `idle` o está regresando a sede. La validación ocurre
antes de iniciar cualquier viaje, por lo que un rechazo conserva la orden, el progreso, las tareas y
las posiciones. Las comprobaciones existentes de autorización, distrito, viaje duplicado y ruta se
mantienen. No se modifican caja, inventarios, snapshots ni la ruta determinista.

## Regresión y cobertura

La prueba nueva reprodujo el defecto antes de la corrección: el motor aceptaba el traslado de una
cuadrilla marcada como asignada y en trabajo. Tras el cambio, el rechazo preserva la asignación y el
progreso. También se cubren miembros que vuelven a la sede, destino inexistente, ciudad sin ruta,
organización ajena, `commandId` repetido, saldo/inventario/cantidad de agentes sin cambios, llegada
por gateway y equivalencia de estado con seed/comando iguales. Snapshot y continuación del viaje
quedan cubiertos por la prueba existente.

## Verificación

- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/transfers.test.ts packages/simulation/src/h1-acceptance-lifecycle.test.ts --reporter=verbose`: PASS, 13 pruebas.
- `pnpm typecheck`: PASS.
- ESLint focalizado sobre `commands.ts` y `transfers.test.ts`: PASS.
- `git diff --check`: PASS.
- La suite completa V16.0 ya pasó antes de la modificación; no se repitió para esta subfase.

## Archivos

- `packages/simulation/src/commands.ts`
- `packages/simulation/src/transfers.test.ts`

La integración Worker, la proyección de viaje y la UI siguen pendientes en V16.1C. No se cambia
D-088 ni D-110.
