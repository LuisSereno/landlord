# WP4.15-V15 — V15.0 Baseline

**Fecha:** 2026-12-12  
**Estado:** PASS con bloqueos heredados identificados  
**Rama:** `wip/organization-headquarters`  
**HEAD local:** `d44d3b50877dad1cdb87453e74e4d2900695c744` (`docs(render): close v14 gate`)

## Estado de Git

- El árbol tiene una modificación preexistente en `firebase-debug.log`; se conserva sin leer,
  modificar ni incluir en staging.
- No se ha modificado gameplay.
- El HEAD local, no `origin`, es el baseline de esta ejecución.

## Versiones y configuración

- Phaser está fijado en `4.3.0` en `apps/web/package.json` y `pnpm-lock.yaml`.
- La vista 2.5D sigue siendo la entrada normal. World3D continúa optativo en Art Lab/inspector; no
  se ha encontrado una opción de juego predeterminada que lo active.
- Los scripts de benchmark disponibles incluyen `pnpm benchmark:browser`,
  `scripts/browser-benchmark.mjs`, además de los smoke `pnpm smoke:art-lab` y
  `pnpm smoke:world3d-building`.

## Evidencia heredada V14 por revalidar

`docs/execution/phase-4/wp4-15-v14/14-final-gate.md` registra siete fallos de simulación agrupados
en: `mercado_del_norte/1`, diez digests de `tick-conservation`, 21 celdas de `urban-fabric` y tres
escenarios sintéticos de acería; bloqueo UX en el selector "Elegir ubicación para 2 solares"; y
cuatro PNG sobre 1 MiB (`Ficha de personajes de Landlord.png`, `Plantilla de personajes de
Landlord.png`, `demo-dia-1920x1080.png`, `demo-noche-1920x1080.png`). Son estado histórico hasta
repetir las comprobaciones en este HEAD.

## GPU

- `nvidia-smi --query-gpu=name,driver_version --format=csv,noheader` no pudo comunicarse con el
  controlador NVIDIA.
- `glxinfo -B` identifica `Mesa Intel(R) UHD Graphics (CML GT2)`, render directo acelerado, OpenGL
  4.6 y Mesa 25.2.8.
- `vulkaninfo --summary` identifica `Intel(R) UHD Graphics (CML GT2)` como GPU0 integrada con driver
  Intel Mesa; GPU1 es `llvmpipe` CPU.
- Hay GPU física integrada accesible por el backend Mesa. El renderer del navegador que se usará en
  la fase de benchmark aún debe verificarse; V14 fue headless y no cuenta como medición hardware.

## Verificaciones V15.0 ejecutadas

| Comprobación | Resultado en `d44d3b5` |
|---|---|
| `pnpm lint` (incluye `check:architecture`) | PASS |
| `pnpm test:architecture` | PASS |
| `pnpm typecheck` | PASS |
| `pnpm build` | PASS; bundle principal 3.241,17 kB (790,52 kB gzip), chunk World3D 8,35 kB (3,09 kB gzip), advertencia de chunk >500 kB |
| `pnpm --filter @landlord/shared test` | 14 archivos, 81 PASS |
| `pnpm --filter @landlord/web test` | 60 archivos PASS, 1 omitido; 506 PASS, 4 omitidas |
| `pnpm --filter @landlord/simulation test` | 77 archivos PASS, 4 fallidos, 12 omitidos; 685 PASS, 6 fallidos, 21 omitidos, 13m13s |
| `pnpm art:runtime-references:check` | PASS, 1.902/1.902 referencias, sin faltantes, huérfanos ni hashes divergentes |
| `pnpm art:binaries:check` | FAIL: cuatro PNG versionados superan 1 MiB; tamaños nominales coinciden con V14 |
| `pnpm smoke:vd-ux` | Reproduce bloqueo en `scripts/vd-ux-smoke.mjs:546`: timeout esperando botón `Elegir ubicación para 2 solares`; los 23 puntos previos del solar individual y obra se completan, y el error se produce antes del paso de combinación |

El smoke reescribió 14 JPG de `docs/art/golden/vd-ux/`. Se conservaron las capturas generadas en
`artifacts/qa-playtest/wp4-15-v15/00-baseline/` y se restauraron los 14 archivos versionados porque
la verificación no pretendía regenerar ni aprobar goldens.

El recuento “7 fallos” de V14 contaba los diez digests de una sola aserción fallida como elementos
individuales. Vitest informa ahora seis tests fallidos:

| Test | Resultado observado |
|---|---|
| `road-topology.test.ts` · `mercado_del_norte/1` | 10 componentes de parcela, esperaba 9 |
| `tick-conservation.test.ts` · carreras largas | 10 digests difieren; se conservaron los valores esperados y no se regeneraron fixtures |
| `urban-fabric.test.ts` · flood-fill | lista de celdas desarrollables contiene divergencias (el diff muestra celdas 33:26–31, 34:26–31, 35:26–31, 36:26–27 y 37:26 ausentes en el test) |
| `vd7a-multiparcel.test.ts` · acería de tres parcelas | la colocación se rechaza (`accepted: false`) |
| `vd7a-multiparcel.test.ts` · rival busca acería | no se creó construction site; lectura `site.buildingType` recibe `undefined` |
| `vd7a-multiparcel.test.ts` · triplete natural seed 2026 | la construcción se rechaza (`false`) |

Las omisiones son 21 tests repartidos en 12 archivos; corresponden al marcado `skip`/condicional de
la suite en este entorno. Su inventario nominal y causa se conserva en las declaraciones de cada
test; no se habilitaron ni modificaron.

## Verificaciones V15.0

**Causa raíz del bloqueo UX:** confirmada como ausencia de la acción de composición en UI para el
candidato seleccionado. El smoke identifica de forma determinista el selector exacto tras completar
selección, compra, edificio individual y colocación individual. Investigación funcional y prueba de
regresión corresponden a V15.1.

## Resultado y siguiente fase

V15.0 está cerrada. Los gates de código/build y suites shared/web pasan; simulación, smoke UX y
presupuesto de binarios siguen en FAIL reproducible. Se inicia V15.1A para aislar si la ausencia de
la acción nace en el dominio, en el catálogo/selector de UI o en la sincronización de proyección. No
se modificó código de gameplay ni se alteró `firebase-debug.log`.
