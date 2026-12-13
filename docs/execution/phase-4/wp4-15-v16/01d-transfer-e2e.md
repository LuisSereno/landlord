# WP4.15-V16.1D — E2E multidistrito de traslado

**Fecha:** 2026-12-13
**Estado:** PASS en Playwright headless sobre la UI construida.
**HEAD evaluado:** `b1e15cac01fa215f96ef4c9c0d03cd4017d0cf5a` (V16.1C).

## Escenario ejecutado

El script `scripts/v16-transfer-e2e.mjs` inició desde el menú público una ciudad de nueve distritos,
seed 7 y caja inicial de 100.000 u. (máximo configurable desde el menú, sin mutar el estado). Las
sondas `cameraTest` sólo localizaron celdas y leyeron la proyección; las acciones de traslado,
guardado/carga, observación de distrito, compra, construcción y asignación usaron controles reales.

1. La Cartera mostró la cuadrilla de la organización en Barrio del Umbral y un destino conectado.
2. El Worker aceptó el traslado a Lomas del Umbral; la proyección publicó llegada en tick 156.
3. Guardar y restaurar durante el viaje conservó destino y `arriveAtTick`.
4. La simulación avanzó y el motor actualizó la cuadrilla a Lomas del Umbral, sin duplicar agentes.
5. Se compró un solar residencial de 640 u. y se confirmó una obra legal desde el catálogo.
6. La cuadrilla trasladada se asignó a esa obra; la proyección mostró una sola cuadrilla asignada.
7. El segundo save/load conservó `site_00000002`, destino, asignación y progreso: 2 antes de guardar,
   4 después de restaurar, de 192 requeridos. El incremento de 2 es avance durante la reanudación
   automática breve al cargar, no una pérdida ni una duplicación.

## Evidencia

- Comando: `node scripts/v16-transfer-e2e.mjs` (ejecutado sobre `pnpm build` de V16.1C).
- Reporte JSON y capturas 01–07: `artifacts/qa-playtest/wp4-15-v16/01d-transfer-e2e/`.
- Estado del reporte: `PASS`; `pageErrors: []`.
- La corrida completa duró aproximadamente 64 s. Se observaron ticks 34–5.075.
- No se modificó directamente `GameState`; no se inyectaron caja, materiales ni entidades. La caja
  de 100.000 u. se eligió en el control público de configuración de partida.

## Límites

La prueba cubre un traslado a un distrito directamente conectado y una cuadrilla. No es una campaña
de nueve distritos ni prueba transferencias repetidas por toda la ciudad. El guardado en tránsito y
el guardado de obra en curso sí se probaron en la misma sesión de navegador.

## Decisión de subfase

V16.1A–D quedan cerradas: auditoría, corrección de disponibilidad, integración Worker/proyección/UI
y flujo de nueve distritos están cubiertos. V16.2 (operaciones económicas end-to-end) es el siguiente
bloque; no se infiere su aceptación a partir de este escenario.
