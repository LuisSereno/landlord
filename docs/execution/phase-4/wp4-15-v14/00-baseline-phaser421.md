# WP4.15-V.14.00 — Baseline Phaser 4.2.1

**Fecha:** 2026-12-12  
**Estado:** `BLOCKED / EVIDENCIA PARCIAL`  
**Rama:** `wip/organization-headquarters`  
**HEAD de entrada:** `a5e87b3`  
**HEAD de cierre:** pendiente del commit de esta acta  
**Árbol de entrada:** sólo `firebase-debug.log` modificado; preservado y excluido.

## Entorno

- Node `v24.19.0`; pnpm `12.11.2`; Phaser declarado `4.2.1` en `apps/web/package.json` y lockfile.
- Navegadores: Chromium `156.0.8078.4`, Firefox `157.0`, headless, Linux.
- No se ha certificado GPU ni hardware gráfico representativo.

## Comprobaciones

| Área | Resultado observado |
|---|---|
| `pnpm typecheck` | PASS |
| `pnpm build` | PASS; bundle principal 3,055.12 kB / 732.83 kB gzip; aviso >500 kB |
| `pnpm --filter @landlord/web test` | PASS: 501; omitidos: 4 |
| `pnpm --filter @landlord/simulation test` | FAIL: 670 PASS, 21 FAIL, 21 omitidos; mismo recuento nominal que FASE 13 |
| `pnpm lint` | FAIL: 63 errores en 20 archivos |
| `pnpm benchmark:browser` con 60 s de medición y 5 s warmup | PASS de ejecución en Chromium y Firefox; métricas abajo |
| `pnpm smoke:art-lab` | FAIL en baseline: esperaba 15 tarjetas; el catálogo contiene 17. Reconciliado en la microcorrección V14.04.0; smoke actual pasa |
| `pnpm art:visual` | FAIL: captura 1440×3130 frente a golden 1440×7828; diff 37.49 %, 1,689,823 píxeles. No se actualizó golden |
| `pnpm smoke:vd-core-loop` | FAIL: timeout esperando el control antiguo `Ciudad 9 distritos` |

El smoke de Art Lab falló por recuentos fijos antiguos en building/character catalogs, comparación de estados y texturas Blender. V14.04.0 corrigió esas expectativas para derivarlas de los manifests y midió las texturas realmente cargadas. El smoke actual pasa. Las discrepancias del golden de Art Lab y `smoke:vd-core-loop` siguen abiertas; no se atribuyen a Phaser 4.2.1.

## Benchmark de navegador

Comando: `BROWSER_BENCHMARK_MS=60000 BROWSER_BENCHMARK_WARMUP_MS=5000 pnpm benchmark:browser`.

| Métrica | Chromium | Firefox |
|---|---:|---:|
| Frame p50 / p95 / p99 | 30.5 / 36.4 / 40.2 ms | 17 / 20 / 25 ms |
| Máximo | 92.7 ms | 38 ms |
| Errores de página | 0 | 0 |
| Long tasks | 14; p95 321 ms | 0 |
| Heap JS | 188 MB usados / 254 MB total | No expuesto |
| Worker: desvíos de save/load | 0 | 0 |

Chromium fue headless. Sus frames y heap describen esta ejecución y plataforma; no son una medida de GPU representativa. El benchmark también corrió Firefox porque el script existente mide ambos navegadores.

## Evidencia visual

Se inició una partida de inicio rápido y se guardaron capturas locales ignoradas por Git en `artifacts/`:

- `v14-baseline-home.png`, `v14-baseline-gameplay.png`;
- `v14-baseline-zoom-0.5.png`, `v14-baseline-zoom-1.png`, `v14-baseline-zoom-2.png`, `v14-baseline-zoom-2.5.png`.
- `art-lab-runtime-assets.png` conserva la captura que difiere del golden.

La captura de gameplay no cubre escenas separadas de centro cívico, industria, edificio seleccionado ni noche; tampoco queda archivado un procedimiento automatizado para esas variantes. La inspección de cuatro zooms sí es visualmente reproducible desde el mismo distrito. No se altera ni promociona ningún golden.

**Nota de trazabilidad añadida en V14.02:** las capturas `v14-baseline-*` se obtuvieron contra un servidor Vite preexistente (puerto 5173) sin identidad de commit verificable. Se conservan como referencia exploratoria, pero no son una baseline certificada de `a5e87b3` ni se comparan como before/after. Las capturas válidas de Phaser 4.3 usan el preview del build fresco y están enumeradas en `02-camera-picking-compatibility.md`.

## Diagnóstico y límites

No hubo cambio funcional. La baseline numérica de Phaser, suites y navegador queda medida; la evidencia visual pedida por completo no queda cerrada. La evaluación debe repetir los smokes tras actualizar sus selectores y producir las capturas de los distritos y estados restantes. La suite de simulación y lint parten con deuda ya reflejada en el gate anterior.

## Git y siguiente fase

Sin cambios de código ni dependencia. Se versiona esta acta y sus índices en un commit separado. `firebase-debug.log` permanece fuera del commit. V14.01 puede continuar con este límite documentado porque dispone de capturas de gameplay y zoom, build, typecheck y pruebas web como referencia; no se declarará equivalencia visual integral hasta revalidar los estados que faltan.
