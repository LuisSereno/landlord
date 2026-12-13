# WP4.15-V17.0 — baseline y trazabilidad

**Fecha:** 2026-12-13. **Estado:** PASS de baseline; bloqueos de producto inventariados. **HEAD inicial:** `f8c19fc`.

## Git y preservación

Rama `wip/organization-headquarters`, 19 commits por delante de `origin/wip/organization-headquarters` (0 detrás). Antes de editar sólo había tres rutas modificadas, sin stage ni untracked: `docs/art/golden/vd-h1/overlay-land-value.jpg`, `docs/art/golden/vd-h1/overlay-security.jpg` y `firebase-debug.log`. Son trabajo ajeno; quedan fuera de todo commit V17. No se hace push ni merge.

## Contrato y localización

- Contexto vigente: `ai-context/CURRENT-STATE.md`, `PROJECT-STATE.md`, `DECISIONS.md`, `ARCHITECTURE.md`, `KNOWN-GAPS.md`, y actas V16.3–V16.6. El código actual prevalece para comportamiento observado.
- Scripts actuales: `package.json` define `lint`, `typecheck`, `test:architecture`, `build`, tests por filtro, `benchmark:browser`, `art:binaries:check`, `art:licenses:check` y smokes. El smoke de selección es `scripts/world3d-district-pilot-smoke.mjs`; guarda diagnóstico/captura en timeout.
- Matriz original: `artifacts/qa-playtest/wp4-15-v16/03-campaigns/campaign-matrix.json` (local ignorado): 36 campañas, tres tamaños de ciudad (1/3/9 distritos), seeds 1/42/2026, `passive`/`delegated_balanced`, rival `conservative`/`expansionist`, 24 meses, replay exacto. Los 3/36 comparan patrimonio final; no son tasa de victoria humana.
- Soak V16: `artifacts/qa-playtest/wp4-15-v16/04-render/soak/reference-30m-soak.json`, `alternating-60m-soak.json` y `soak-summary.json`. La medición V16 es 30,17 min 2.5D y 60,18 min alternando en Chromium headed, Intel UHD, DPR1. PSS agregado no identifica VRAM ni fuga.
- Evidencia V.d previa: `artifacts/qa-playtest/wp4-15-v16/05-acceptance/`; el acta V16.5 marca capturas faltantes y juicio humano pendiente.
- Recursos públicos: `apps/web/public/assets/ui/landlord-sections/manifest.json` y `landlord-characters/manifest.json` declaran `user_supplied`, `license: not_stated`; los hashes de sus WebP coinciden con `sha256` declarado. `scripts/check-third-party-license.mjs` sólo recorre `runtime-assets*.json` en `apps/web/src/generated`. Gate C continúa BLOCKED.
- `apps/web/src/App.tsx` inicializa `viewMode` a `"2.5d"` (línea 152); World3D se activa explícitamente en UI y sigue experimental.
- `scripts/browser-benchmark.mjs` usa Chromium headless por defecto; no equivale a GPU física. `scripts/v16-renderer-soak.mjs` usa Chromium headed con viewport 1280×900, DPR1; el acta V16.4 documenta ANGLE/Mesa Intel UHD.

## Verificaciones V17.0

Los logs se guardan bajo `artifacts/qa-playtest/wp4-15-v17/00-baseline/` (ignorados). `pnpm lint`, `pnpm typecheck`, `pnpm test:architecture` y `pnpm build` terminaron con código 0. `pnpm --filter @landlord/shared test` informó 81 PASS; `pnpm --filter @landlord/web test`, 511 PASS/4 skip; `pnpm --filter @landlord/simulation test`, 703 PASS/22 skip (742,07 s). Los skips provienen de suites opt-in con variables de entorno; V17.6 debe clasificarlos. `pnpm art:binaries:check` pasa (2.081 binarios, 175 excepciones); `pnpm art:runtime-references:check` pasa (1.902/1.902). El guard de licencias original sólo cubría tres bundles y habría dado un PASS incompleto; V17.3 lo amplía y falla sobre los dos WebP públicos sin derechos acreditados.

## Bloqueos heredados y nuevos

Persisten cuatro límites separados: diagnóstico de memoria/pausas, selección World3D intermitente, derechos de dos recursos públicos y aceptación visual humana. La matriz de balance requiere explicar estrategias antes de tocar constantes. Las pruebas opt-in omitidas deben clasificarse en V17.6.

**Siguiente:** V17.1, auditoría de la matriz original y de la estrategia automatizada. No se cambian reglas ni render en V17.0.
