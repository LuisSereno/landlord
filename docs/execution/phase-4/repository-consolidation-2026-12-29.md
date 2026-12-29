# Consolidación de ramas e integración — 2026-12-29

## Resultado

- Repositorio: `LuisSereno/landlord`.
- Base inicial de integración: `develop@9f891c15711a74877587d628cd98d2133e6d9ace`.
- Candidata inicial: `wip/organization-headquarters@4f37f4478120882b59fce9e76833b8d18a7bdd56`.
- HEAD integrado: `develop@87cb26592b46e747bb68d8b83edf793d8fb2297d`.
- PR #7: fusionado mediante fast-forward.
- Estado: integración completada; limpieza física de refs pendiente; CI completa no ejecutada por la conexión.

## Decisión de rama

`main@95804eec2f460812144ae13f86cc4324cc9980a6` era ancestro de `develop`, que ya estaba 421 commits por delante. La candidata era descendiente lineal de `develop`, 250 commits por delante y 0 por detrás.

La integración correcta fue candidata -> `develop`. Tras añadir este expediente y la mejora del trigger de CI, se avanzó `develop` 252 commits. El resultado quedó 673 commits por delante de `main` y 0 por detrás.

No se actualizó `main`: promover 673 commits a la rama protegida es una operación de release separada, incompatible con el `NO GO` vigente para distribución.

## Auditoría de ramas

### Absorbidas y eliminables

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
- `wip/organization-headquarters`

Todas tienen `ahead_by=0` frente a la línea integrada. El conector disponible no expone `delete-ref`, por lo que las referencias no se borraron físicamente.

### Divergente preservada

`wip/nightly-playtest-audit` conserva dos commits exclusivos. El parche antiguo afecta a la selección de suelo público, tests de UX y su expediente. Se mantiene para revisión focal; no se fusiona ni se elimina automáticamente.

## Cambios añadidos durante la integración

1. Este expediente de auditoría.
2. CI ampliada para escuchar pushes a `develop` además de `main`.

La política de gates no se rebajó: el guard de licencias continúa bloqueante.

## Evidencia técnica previa

El gate V18.5 registra:

- smoke de core loop: 15 pasos PASS;
- 64 pruebas focales PASS;
- typecheck, lint focal, build y arquitectura PASS;
- referencias runtime y presupuesto binario PASS;
- retorno 2.5D optimizado con hash visual idéntico.

V17.6 registra suites completas shared 81 PASS, web 511 PASS/4 skip y simulation 703 PASS/22 skip. Son resultados de los commits documentados en esos expedientes, no una nueva ejecución de `87cb2659`.

## Incidencia de CI

- Crear y sincronizar el PR #7 mediante la conexión no emitió el workflow `CI`.
- GitGuardian devolvió `neutral`: el PR era demasiado grande para su límite de escaneo.
- Mover `develop` mediante la conexión tampoco emitió un evento Actions.
- No existe, por tanto, un check verde del delta completo asociado a la integración.

La CI se prepara para ejecución futura en `develop` y manual. El estado correcto es `INTEGRATED_WITH_VALIDATION_RESIDUE`, no `CI_GREEN`.

## Gates preservados

- Desarrollo interno: `CONDITIONAL GO`.
- Release/distribución: `NO GO`.
- Seis errores de licencia/procedencia siguen abiertos.
- Aceptación visual/jugable humana pendiente.
- World3D experimental, sin VRAM representativa.
- Balance competitivo condicionado.

## Reordenación documental posterior

La rama `docs/repository-context-consolidation-20261229` reorganiza `ai-context` sin alterar dominio, assets o runtime:

- L0: `AGENTS.md` + `CURRENT-STATE.md`;
- L1: contexto específico por área;
- L2: cronología, snapshots y expedientes;
- checker automático de coherencia;
- snapshot de esta consolidación.

## Acciones no realizadas

- Sin merge a `main`.
- Sin release, tag o distribución.
- Sin activación de World3D.
- Sin cambios de economía, saves o balance.
- Sin borrado físico de ramas.
- Sin ocultar ni convertir a warning el gate de licencias.

## Siguiente paquete

Ejecutar la CI completa sobre `develop`, atribuir el primer fallo real y actualizar `CURRENT-STATE.md`. Después revisar los dos commits exclusivos de `wip/nightly-playtest-audit`.

## Adenda posterior: primer fallo atribuido (2026-12-29)

GitHub Actions sí ejecutó posteriormente los PR documentales #8 y #9. Run [52604709161](https://github.com/LuisSereno/landlord/actions/runs/52604709161): checker de contexto, lint y typecheck PASS; `pnpm test` FAIL por PNG Kenney ausente del checkout; posteriores build, smokes y guard de licencias SKIPPED. El manifiesto promocionado declara 504 archivos y el directorio en Git no los contiene (sólo `.gitignore`). La consolidación documental no creó ese desajuste. Se documenta el bloqueo en `repository-ci-recovery-2026-12-29.md` y se añade preflight fail-fast sin rebajar gates.

El código NL-002 y sus pruebas están presentes en `develop`: no corresponde portar a ciegas el parche de `wip/nightly-playtest-audit`. Se conservan sus informes originales como L2 histórico. La limpieza física de 14 ramas absorbidas sigue pendiente porque el conector no ofrece eliminación de refs; la divergente permanece intacta. El PR #8 se considera reemplazado funcionalmente por #9, pero continúa abierto mientras no exista una acción de cierre disponible.
