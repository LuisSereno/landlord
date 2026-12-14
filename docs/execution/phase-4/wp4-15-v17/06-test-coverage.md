# WP4.15-V17.6 — auditoría de omisiones

**Fecha:** 2026-12-14. **Estado:** CONDITIONAL; gameplay, cuatro casos web opt-in y benchmark limitado PASS, carga amplia pendiente.

## Resultado actual

`pnpm --filter @landlord/simulation test`: 703 PASS, 22 skip, 0 FAIL. `pnpm --filter @landlord/web test`: 511 PASS, 4 skip, 0 FAIL. Los 26 puntos de control sintácticos (`skipIf` o `{ skip: ... }`) se localizan en archivos de test; `git blame` sitúa su introducción entre 2026-10-20 y 2026-12-13. El número de controles no es el número de casos omitidos: un `describe.skipIf` cubre más de un test.

| Grupo | Archivos / condición | Motivo observado |
|---|---|---|
| Gameplay, campaña y balance | `gameplay-acceptance`, `balance`, `balance-playable` (`PLAYABLE_BALANCE_CAMPAIGN`, `PLAYABLE_COMPETITIVENESS_MATRIX`, `V16_CAMPAIGN_MATRIX`) | Opt-in de campañas largas. La matriz V16 de 36 casos fue ejecutada en V16, pero no forma parte de la suite rápida. |
| Carga y rendimiento | `benchmark`, `soak`, `placement-benchmark`, `road-topology-benchmark`, `automation`, `system-cost`, `system-cost-monthly`, `urban-fabric-gate` | Barridos de seeds, carga o presupuestos de tiempo; flags de entorno explícitos. |
| Diagnóstico y datasets | `district-inspect`, `audit-metrics`, `state-inspect`, `vc1-projection`, `psd-fixture`, `generated-sites`, `services-balance`, `placement-reachability` | Generan evidencia o necesitan ruta de salida/fixture; no deben escribirse de forma implícita en el test rápido. |
| Web | `full-world-integration.test.ts`: tres `VC9_FULLWORLD` y un `VH10_PERF` | Integración de ciudad completa y medición costosa; fechas de introducción 2026-11-05 y 2026-11-06. |

No se encontró un `skip` incondicional sin flag entre los 26 controles. La suite habitual no oculta un FAIL actual. Eso no sustituye ejecutar las pruebas opt-in de gameplay, ciudad completa y rendimiento antes del gate final. No se han eliminado omisiones ni elevado timeouts. Las cuatro web y el caso `V16_CAMPAIGN_MATRIX` se dejan deliberadamente fuera del test rápido.

`pnpm gameplay:acceptance` expuso primero defectos del arnés: el selector geométrico podía elegir una acería sin huella legal; la cuadrilla se trasladaba antes de quedar libre; faltaba la variante obligatoria de sede; la política manual no garantizaba ocupación; y las aserciones contaban 9/15 tipos cuando el catálogo actual tiene 10 privados/17 totales. El test ahora consulta los candidatos de colocación del motor antes de comprar, espera el estado idle, pasa variante de sede, activa `fill_vacancies` y usa el catálogo vigente. La corrida final **PASS**: 10 obras privadas, 16 compras, 6 traslados, 17 tipos presentes, 2 contratos por automatización, renta cobrada, reparación, limpieza y snapshot determinista. Las 5 asignaciones manuales intentadas fueron rechazadas; el PASS acredita ocupación automática, no contratación manual. Evidencia: `docs/execution/phase-4/gameplay-acceptance.json` y log local `artifacts/qa-playtest/wp4-15-v17/gameplay-acceptance-final.log`.

`VC9_FULLWORLD=1 VH10_PERF=1 pnpm exec vitest run --config vitest.config.ts apps/web/src/isometric/full-world-integration.test.ts --reporter=verbose` ejecutó las cuatro omisiones web y terminó **4 PASS**: generación de nueve distritos sin referencias rotas, determinismo, diferenciación cívico/industrial y snapshot de generación. El snapshot actualizado registra 3.304 objetos presentacionales y 362 ms de generación en Node; no es FPS de GPU. Evidencia: `docs/art/world-visual-foundation/performance.json` y log local `artifacts/qa-playtest/wp4-15-v17/full-world-integration.log`.

La repetición final de la suite rápida dio shared 81 PASS, web 511 PASS/4 skip y simulación 703 PASS/22 skip. La selección focal de snapshot/canonical dio 24 PASS. `BENCHMARK_SEEDS=1 BENCHMARK_REPETITIONS=1 pnpm benchmark` dio 6 PASS, incluidos 20.000 ticks medidos (p95 0,695 ms, p99 2,505 ms). Es una sola seed y repetición, sin certificación de rendimiento general.

**Pendiente:** pruebas de carga amplias adicionales. Las omisiones opt-in están clasificadas; no se han eliminado sin justificación.
