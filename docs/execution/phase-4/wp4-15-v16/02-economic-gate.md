# WP4.15-V16.2E — matriz económica integrada

**Fecha:** 2026-12-13
**Estado:** PASS; los cuatro E2E públicos pasaron en una secuencia común sobre el mismo build local.
**HEAD de los reportes:** `02a3f9b16179910c9f68d106e61d77a3d129959c`.

## Matriz de acciones y evidencia

| Área | Acción de usuario | Resultado esperado | Resultado observado / evidencia |
|---|---|---|---|
| Préstamo y garantía | Comprar solar, solicitar 500 u. a seis meses, aceptar y avanzar | Caja y pasivo +500 u.; patrimonio e ingreso no cambian; cuota al cierre | PASS: garantía 1.200 u.; cuota 85 u. liquidada en el cierre, principal 416 u. Reporte `02a-loans-e2e/loan-e2e.json`. |
| Seguro | Contratar cobertura básica desde la ficha | Prima inicial, vigencia y siguiente vencimiento | PASS: prima inicial 25 u.; siguiente cierre 36.000. Reporte `02b-insurance-maintenance/insurance-maintenance-e2e.json`. |
| Mantenimiento | Elegir diferido, dejar cerrar mes y reparar desde la ficha | Desgaste/backlog reales, coste publicado y condición restaurada | PASS: condición 100→95 %, backlog 35 u.; reparación 450 u., técnico completa y sitio se elimina; save/load conserva póliza y estado. Mismo reporte 02B. |
| Producción | Construir planta, dejar operar, detener 120 ticks y reanudar | Consumo/ciclo activo; ciclo, inventario y caja congelados al detener; continuidad al reanudar | PASS: +2 cemento/−80 u.; pausa sin cambio; ciclo 14→15 al reanudar. Save/load funciona detenido y activo. Reporte `02c-production/production-e2e.json`. |
| Exportación | Descargar JSON desde el HUD | Archivo SnapshotV3 válido con actividad productiva | PASS: schema 3, 257.757 bytes; instalación activa, ciclo 16/24, caja e inventario registrados en el reporte 02C. |
| Importación y continuidad | Seleccionar archivo en portada y continuar | Caja, inventario, parcelas, edificios, cuadrillas y ciclo conservados; producción continúa | PASS: IDs coinciden con el archivo; siguiente ciclo da +2 cemento/−80 u. Reporte `02d-export-import/export-import-e2e.json`. |

## Ejecución integrada

Los cuatro scripts se ejecutaron secuencialmente con `node` sobre el build local:

1. `scripts/v16-loan-e2e.mjs` — PASS, cinco hitos; incluye save/load antes del primer cierre.
2. `scripts/v16-insurance-maintenance-e2e.mjs` — PASS, cinco hitos; incluye cierre, reparación y save/load.
3. `scripts/v16-production-pause-e2e.mjs` — PASS, ocho hitos; produjo el SnapshotV3 usado en 2D.
4. `scripts/v16-import-snapshot-e2e.mjs` — PASS, dos hitos; importó ese archivo y continuó su ciclo.

Los reportes y capturas están bajo `artifacts/qa-playtest/wp4-15-v16/02a-loans-e2e/`,
`02b-insurance-maintenance/`, `02c-production/` y `02d-export-import/`. Las acciones de negocio
se emitieron desde UI; los hooks Playwright sólo consultaron proyecciones, cámara y selección.
Ninguna corrida inyectó caja, edificios, contratos o progreso de obra.

## Comprobaciones de regresión relacionadas

- `phase2.test.ts` y `h1-footprint-interaction.test.ts`: 51/51 PASS tras corregir calendario de
  préstamos/primas y progreso de reparación.
- `production-pause.test.ts`, `canonical-state.test.ts` y `tick-conservation.test.ts`: 10/10 PASS.
- Lint y límites de arquitectura pasan en el estado actual. Build PASS en V16.2B; desde entonces
  no se modificó código de aplicación, sólo scripts E2E y documentación.

## Estado siguiente

V16.2A–E queda cerrado. La matriz integrada demuestra los flujos económicos con UI y persistencia;
no sustituye la evaluación competitiva de campañas V16.3, el gate de render V16.4 ni la aceptación
humana V.d.
