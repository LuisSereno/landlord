# Landlord — deuda de Prettier preexistente — 2026-12-29

## Reproducción y alcance

- Rama auditada: `docs/repository-context-consolidation-20261229-r2`, PR [#9](https://github.com/LuisSereno/landlord/pull/9), base `develop@87cb26592b46e747bb68d8b83edf793d8fb2297d`.
- Run de CI [52614979715](https://github.com/LuisSereno/landlord/actions/runs/52614979715): checker de contexto, lint y typecheck **PASS**; `pnpm format:check` **FAIL**. Los pasos posteriores quedan sin ejecutar.
- Inventario reproducible [run 52615305909](https://github.com/LuisSereno/landlord/actions/runs/52615305909): `pnpm exec prettier --list-different .`, versión `prettier@3.9.6` fijada en el proyecto; devuelve **66 archivos**. La lista se obtuvo con un workflow temporal de solo lectura y se transcribe a continuación. Dicho workflow se retiró del PR tras capturar la evidencia.
- Comparación `develop...PR #9`: **0 de esos 66 archivos** pertenece al delta. Por tanto, es una deuda de formato **preexistente** al trabajo de consolidación, no una regresión de sus scripts. Los tres archivos sujetos a Prettier del PR (`.github/workflows/ci.yml`, `scripts/check-ai-context.mjs`, `scripts/check-kenney-runtime-assets.mjs`) quedaron validados individualmente.
- Este inventario refleja sólo formato, no errores de TypeScript, de juego ni de licencias. No atribuir el fallo a los cambios de contexto ni marcar CI como verde.

## Inventario literal (66 archivos)

```text
apps/web/public/assets/ui/landlord-illustrated/v1/provenance.json
apps/web/src/art-lab/World3DLab.tsx
apps/web/src/art-lab/World3DLabScene.ts
apps/web/src/assets/building-variants.ts
apps/web/src/character-scale-lab/scale-calibration.test.ts
apps/web/src/character-scale-lab/style.css
apps/web/src/fx-lab/fx-candidate-qa.ts
apps/web/src/fx-lab/FxLabPanel.tsx
apps/web/src/generated/runtime-assets-blender-day.json
apps/web/src/isometric/gameplay-visual-adapter.test.ts
apps/web/src/isometric/IsometricSpikeScene.ts
apps/web/src/isometric/organization-identity.test.ts
apps/web/src/isometric/render-lifecycle-diagnostics.ts
apps/web/src/session/use-game-session.ts
apps/web/src/ui/game-hud.tsx
apps/web/src/ui/hubs-loans.test.tsx
apps/web/src/ui/notifications.ts
apps/web/src/ui/panels.tsx
blender_artist/manifests/building-composer-candidates.json
blender_artist/manifests/building-modules-selection.json
blender_artist/manifests/building-weathering-contract.json
blender_artist/manifests/character-experiments-02b.json
blender_artist/manifests/character-experiments-02c.json
blender_artist/manifests/runtime-blender-e2e-metadata-day.json
blender_artist/manifests/runtime-promotions.json
blender_artist/manifests/staging-sources.json
blender_artist/sources/original/gn-facade-report-seed7.json
packages/simulation/src/commands.ts
packages/simulation/src/game-data.ts
packages/simulation/src/h1-footprint-interaction.test.ts
packages/simulation/src/housing-market.test.ts
packages/simulation/src/market-actionability.test.ts
packages/simulation/src/phase2.test.ts
packages/simulation/src/production-pause.test.ts
packages/simulation/src/release-crew.test.ts
packages/simulation/src/rival-vacancy-diagnostic.ts
packages/simulation/src/systems.ts
packages/simulation/src/urban-fabric.test.ts
packages/simulation/src/vd7a-multiparcel.test.ts
scripts/art-lab-browser-smoke.mjs
scripts/browser-benchmark.mjs
scripts/build-building-style.mjs
scripts/compare-building-composer-geometry.mjs
scripts/d1113-phaser-capture.mjs
scripts/d1113t-phaser-capture.mjs
scripts/fixtures/compat/v5-city.snapshot.json
scripts/gameplay-stability-browser.mjs
scripts/lib/style-mood.test.mjs
scripts/modern-condition-capture.mjs
scripts/modern-fire-capture.mjs
scripts/v16-import-snapshot-e2e.mjs
scripts/v16-insurance-maintenance-e2e.mjs
scripts/v16-loan-e2e.mjs
scripts/v16-production-pause-e2e.mjs
scripts/v16-transfer-e2e.mjs
scripts/validate-building-composer.mjs
scripts/validate-building-modules.mjs
scripts/validate-runtime-art-references.mjs
scripts/vd-core-loop-smoke.mjs
scripts/vd-ux-smoke.mjs
scripts/world3d-building-smoke.mjs
scripts/wp08-urban-street-capture.mjs
tools/art-pipeline/blender/characters/wp_char_03/capture_phaser_lab.mjs
tools/art-pipeline/blender/characters/wp_char_03/manifest.json
tools/art-pipeline/blender/characters/wp_char_03/measure_phaser_performance.mjs
tools/art-pipeline/blender/style_layer_graphic_civic.json
```

## Decisión y recuperación

No mezclar un reformateo de 66 archivos de dominio, render, QA y scripts con el PR #9 documental. Abrir intervención específica sobre `develop`, usar la versión fijada de Prettier, revisar el diff completo y no tocar artefactuales generados sin su proceso canónico. Reejecutar lint, typecheck, pruebas y formato sobre checkout limpio. Conservar como bloqueos independientes los **504 PNG promocionados no presentes en Git** y los **seis errores de derechos D-083**. Hasta que los gates aplicables pasen: integración no certificada, desarrollo `CONDITIONAL GO`, release `NO GO`.
