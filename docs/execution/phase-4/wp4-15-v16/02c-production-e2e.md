# WP4.15-V16.2C — producción industrial desde la UI

**Fecha:** 2026-12-13
**Estado:** PASS; construcción, ciclo físico, pausa/reanudación y snapshots verificados en Playwright.

## E2E

`scripts/v16-production-pause-e2e.mjs` inicia seed 7 con 30.000 u. mediante el menú público,
compra desde la UI `parcel_00000005` y `parcel_00000023`, adquiere cemento y ladrillo en el mercado,
y construye una Planta de cemento por el catálogo, ensamblado legal de dos solares y cuadrilla.

- La instalación queda operativa en tick 7.138 y publica ciclo 1/24.
- En tick 7.506 produce 2 u. de cemento y descuenta las 80 u. operativas publicadas; caja
  23.807→23.727.
- «Detener producción» conserva ciclo 14/24, inventario y caja durante 120 ticks con simulación
  activa. «Reanudar producción» hace avanzar el ciclo 14→15.
- Save/load conserva una instalación detenida y, en un segundo ciclo, una instalación activa. El
  restore reanuda el reloj automáticamente; al comparar progreso se admite el avance observado
  antes de pausar la interfaz.
- El botón «Exportar JSON» descarga SnapshotV3 de 257.757 bytes; la planta queda activa en progreso
  16/24, con inventario cemento 9, ladrillo 11, acero 2 y caja 23.727 u.
- `pageErrors=[]`.

## Verificación

- E2E: `node scripts/v16-production-pause-e2e.mjs`: PASS, ocho hitos.
- `production-pause.test.ts`, `canonical-state.test.ts` y `tick-conservation.test.ts`: 10/10 PASS.
- Lint y arquitectura globales pasan.
- Evidencia JSON y capturas: `artifacts/qa-playtest/wp4-15-v16/02c-production/`.

La partida se inició y construyó mediante controles visibles; el navegador sólo leyó proyecciones y
seleccionó la instalación para el inspector. No se inyectaron edificios ni inventarios.
