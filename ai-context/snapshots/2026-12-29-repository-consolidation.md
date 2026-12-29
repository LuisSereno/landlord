# Snapshot de consolidación del repositorio — 2026-12-29

## Identificación

- Repositorio: `LuisSereno/landlord`.
- Base técnica integrada: `develop@87cb26592b46e747bb68d8b83edf793d8fb2297d`.
- Rama de release: `main@95804eec2f460812144ae13f86cc4324cc9980a6`.
- Integración: PR #7, `wip/organization-headquarters -> develop`.
- Naturaleza: auditoría Git, integración y consolidación documental; sin release ni distribución.

## Topología verificada

Antes de la integración:

- `main` era ancestro de `develop`; `develop` estaba 421 commits por delante y 0 por detrás.
- `develop` era ancestro de `wip/organization-headquarters`; la candidata estaba 250 commits por delante y 0 por detrás.
- No existía ningún PR abierto.

Durante el paquete se añadieron el acta de auditoría y el trigger de CI para `develop`. El fast-forward final integró 252 commits. Después, `develop` quedó 673 commits por delante de `main` y 0 por detrás.

No se promovió ese delta masivo a `main`: la operación correspondería a un paquete de release separado con todos sus gates.

## Ramas completamente absorbidas

Las siguientes referencias no conservan commits exclusivos frente a la línea integrada y son candidatas de borrado administrativo:

1. `docs/d062-physical-production`
2. `docs/vd7c-interactive-development-placement`
3. `docs/vf-building-composer`
4. `docs/wp2-14-codex-runbook`
5. `docs/wp4-15-h-1-camera-artlab-hardening`
6. `docs-art-bible-pipeline`
7. `review/wp4-15-vc2c`
8. `wip/vd7-multiparcel-domain`
9. `wip/vd7b-spatial-visual-integrity`
10. `wip/vd7c-interactive-development-placement`
11. `wip/ve-integrated-correction`
12. `wip/vf-building-composer-spike`
13. `wip/vg-final-building-catalog`
14. `wip/organization-headquarters`

La conexión utilizada no ofrece eliminación de referencias. Las ramas fueron clasificadas, pero no borradas físicamente.

## Rama divergente

`wip/nightly-playtest-audit` conserva dos commits exclusivos y está varios cientos de commits por detrás de la integración. Su delta afecta:

- `apps/web/src/ui/selection.ts`;
- `apps/web/src/ui/ux-contracts.test.tsx`;
- expediente y JSON de auditoría nocturna.

El propósito registrado es impedir que la selección de una celda pública sea reemplazada por una parcela marketable cuando el jugador pulsa suelo municipal. No se puede asumir que el problema siga presente ni que el parche antiguo aplique limpiamente. Debe revisarse y portarse de forma focal si el bug se reproduce.

## Estado técnico integrado

- Ciudad 3×3 y nueve distritos autoritativos.
- Parcelas multi-cell y complejos multiparcela.
- Equipamientos, suelo público, mercados y servicios distritales.
- Core loop económico y campaña acotada.
- Snapshot/protocolo v3.
- Renderer 2.5D predeterminado.
- World3D experimental.
- Pipeline visual, catálogos, personajes y evidencia V14–V18.

## Gate vigente

- Desarrollo interno: `CONDITIONAL GO`.
- Release/distribución: `NO GO`.
- Derechos: seis errores de procedencia/licencia continúan bloqueando distribución.
- Arte y experiencia: aprobación humana pendiente.
- World3D: sin promoción ni medición representativa de VRAM.
- Balance: señal 3/36 condicionada; no acredita experiencia competitiva humana.

## Evidencia y límites de validación

El expediente V18.5 registra smoke de 15 pasos, 64 pruebas focales, typecheck, lint focal, build, arquitectura, referencias runtime y presupuesto binario. V17.6 registra suites completas shared 81, web 511 y simulation 703, con omisiones documentadas.

No se reejecutó una CI completa sobre el HEAD integrado desde esta conexión:

- la creación/sincronización del PR no emitió GitHub Actions;
- GitGuardian devolvió neutral porque el PR superó su límite de tamaño;
- el workflow se amplió para escuchar `develop` y permitir ejecución manual, pero el movimiento de ref realizado por el conector tampoco generó un evento Actions.

Por tanto, el merge no se etiqueta como CI verde. La primera acción siguiente es ejecutar el workflow desde GitHub o desde un checkout reproducible.

## Reordenación del contexto

Antes del paquete:

- `CURRENT-STATE.md` acumulaba más de 500 líneas de cronología;
- `README.md` describía Gate 2 y WP3.13 como si siguieran vigentes;
- `AGENTS.md` exigía leer de inicio varios documentos históricos de gran tamaño;
- `INDEX.md` era demasiado corto para dirigir tareas por bounded context.

Después del paquete:

- L0 queda reducido a `AGENTS.md` + `CURRENT-STATE.md`;
- L1 se carga por área mediante `INDEX.md`;
- L2 contiene `PROJECT-STATE.md`, snapshots y `docs/execution/`;
- `CURRENT-STATE.md` vuelve a ser un snapshot presente y acotado;
- se añade `CONTEXT-LIFECYCLE.md` y un checker automático;
- la cronología extensa se preserva, no se elimina.

## Acciones no realizadas

- No se actualizó `main`.
- No se creó tag, release o build distribuible.
- No se desactivó ni rebajó el gate de licencias.
- No se activó World3D.
- No se cambió economía, saves o datos del juego.
- No se borró ninguna rama divergente.

## Siguiente paquete único

Ejecutar la CI completa sobre `develop`, atribuir el primer fallo real y registrar el resultado. Sólo después revisar los dos commits exclusivos de `wip/nightly-playtest-audit`.

## Adenda: investigación de CI (2026-12-29)

Los PR #8 y #9 sí generaron runs posteriores a la integración. En el PR #9, run [52604709161](https://github.com/LuisSereno/landlord/actions/runs/52604709161), el checker de contexto, lint y typecheck pasaron; `pnpm test` terminó con un único error de archivo ausente: `apps/web/public/assets/runtime/characters-kenney/construction_worker_a-d0-idle-00.png`. El directorio remoto sólo contiene un `.gitignore` que excluye los PNG, mientras el manifiesto declara 504 sprites Kenney promocionados. El build y los restantes gates quedaron sin ejecutar en ese run.

La variante funcional del parche NL-002 de `wip/nightly-playtest-audit` ya está en `develop`, incluidos los dos casos de regresión de selección municipal. Sus informes originales se preservan como archivo histórico de 2026-10-31, sin convertir sus otros hallazgos en bugs vigentes sin reproducción. `wip/nightly-playtest-audit` sigue teniendo dos commits exclusivos por topología Git: copiar su evidencia no altera esa propiedad. La revisión de ramas del 29-12-2026 confirma 14 absorbidas, una divergente y dos PR documentales abiertos. El PR #9 sustituye la intención del #8.

Se propone una guarda de presencia de PNG al inicio de la CI y un resumen de fallos sin permisos GitHub de escritura. **El preflight deliberadamente seguirá fallando hasta recuperar los binarios; no se considera corrección del runtime.** El expediente detallado es `docs/execution/phase-4/repository-ci-recovery-2026-12-29.md`. `main`, el gate D-083 y la política NO GO permanecen intactos.
