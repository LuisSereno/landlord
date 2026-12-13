# WP4.15-V17.6 — auditoría de omisiones

**Fecha:** 2026-12-13. **Estado:** CONDITIONAL hasta ejecutar los opt-in críticos y reconciliar la cobertura exacta por caso.

## Resultado actual

`pnpm --filter @landlord/simulation test`: 703 PASS, 22 skip, 0 FAIL. `pnpm --filter @landlord/web test`: 511 PASS, 4 skip, 0 FAIL. Los 26 puntos de control sintácticos (`skipIf` o `{ skip: ... }`) se localizan en archivos de test; `git blame` sitúa su introducción entre 2026-10-20 y 2026-12-13. El número de controles no es el número de casos omitidos: un `describe.skipIf` cubre más de un test.

| Grupo | Archivos / condición | Motivo observado |
|---|---|---|
| Gameplay, campaña y balance | `gameplay-acceptance`, `balance`, `balance-playable` (`PLAYABLE_BALANCE_CAMPAIGN`, `PLAYABLE_COMPETITIVENESS_MATRIX`, `V16_CAMPAIGN_MATRIX`) | Opt-in de campañas largas. La matriz V16 de 36 casos fue ejecutada en V16, pero no forma parte de la suite rápida. |
| Carga y rendimiento | `benchmark`, `soak`, `placement-benchmark`, `road-topology-benchmark`, `automation`, `system-cost`, `system-cost-monthly`, `urban-fabric-gate` | Barridos de seeds, carga o presupuestos de tiempo; flags de entorno explícitos. |
| Diagnóstico y datasets | `district-inspect`, `audit-metrics`, `state-inspect`, `vc1-projection`, `psd-fixture`, `generated-sites`, `services-balance`, `placement-reachability` | Generan evidencia o necesitan ruta de salida/fixture; no deben escribirse de forma implícita en el test rápido. |
| Web | `full-world-integration.test.ts`: tres `VC9_FULLWORLD` y un `VH10_PERF` | Integración de ciudad completa y medición costosa; fechas de introducción 2026-11-05 y 2026-11-06. |

No se encontró un `skip` incondicional sin flag entre los 26 controles. La suite habitual no oculta un FAIL actual. Eso no sustituye ejecutar las pruebas opt-in de gameplay, ciudad completa y rendimiento antes del gate final. No se han eliminado omisiones ni elevado timeouts. Las cuatro web y el caso `V16_CAMPAIGN_MATRIX` se dejan deliberadamente fuera del test rápido.

**Pendiente:** ejecutar `pnpm gameplay:acceptance` y los opt-in relevantes con recursos controlados tras terminar el soak para evitar contención de CPU; documentar resultado real, fallos y cualquier reactivación justificada. La suite V17.0, ya ejecutada, es la referencia de regresión.
