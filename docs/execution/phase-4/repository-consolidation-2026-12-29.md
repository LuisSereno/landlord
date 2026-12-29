# Consolidación de ramas e integración — 2026-12-29

## Alcance

Auditoría de referencias remotas, selección de la línea de desarrollo vigente e integración hacia `develop`. Este expediente no autoriza release, promoción a `main` ni distribución pública.

## Base y candidato

- `main`: `95804eec2f460812144ae13f86cc4324cc9980a6`.
- `develop`: `9f891c15711a74877587d628cd98d2133e6d9ace`, 421 commits por delante de `main` y 0 por detrás.
- candidato: `wip/organization-headquarters@4f37f4478120882b59fce9e76833b8d18a7bdd56`, 250 commits por delante de `develop` y 0 por detrás.
- PR de integración: `#7`, base `develop`.

La integración correcta es candidato -> `develop`. El salto acumulado de 671 commits hacia la rama protegida `main` corresponde a una decisión de release separada.

## Referencias completamente absorbidas por el candidato

Las siguientes ramas tienen `ahead_by=0` respecto de `wip/organization-headquarters` y no conservan commits exclusivos:

- `docs/d062-physical-production`
- `docs/vd7c-interactive-development-placement`
- `docs/vf-building-composer`
- `docs/wp2-14-codex-runbook`
- `docs/wp4-15-h-1-camera-artlab-hardening`
- `docs-art-bible-pipeline`
- `review/wp4-15-vc2c`
- `wip/vd7-multiparcel-domain`
- `wip/vd7b-spatial-visual-integrity`
- `wip/vd7c-interactive-development-placement`
- `wip/ve-integrated-correction`
- `wip/vf-building-composer-spike`
- `wip/vg-final-building-catalog`

Tras integrar el candidato, también `wip/organization-headquarters` será una referencia administrativa eliminable.

## Rama divergente preservada

`wip/nightly-playtest-audit` está divergida: conserva dos commits exclusivos y modifica la selección de suelo público, sus pruebas y el expediente de auditoría nocturna. No se elimina ni se mezcla automáticamente; requiere una revisión separada contra el código actual.

## Límites vigentes

- Estado técnico: `CONDITIONAL GO` para desarrollo interno.
- Distribución/release: `NO GO`.
- 2.5D sigue predeterminado; World3D continúa experimental.
- Permanecen abiertos: derechos/licencias de seis recursos, aceptación visual humana, medición de VRAM y balance competitivo condicionado.
- No se ejecutan despliegue, publicación, modificación de datos ni promoción a `main`.

## Validación requerida

El PR debe ejecutar el job `checks`: instalación reproducible, lint, typecheck, pruebas, build, smokes Phase 2/Alpha/Art Lab, validación de jobs de assets, integridad Blender, presupuesto binario, guard de licencias y formato.
