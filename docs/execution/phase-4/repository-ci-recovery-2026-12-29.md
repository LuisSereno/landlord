# Landlord — incidencia de CI y recuperación de assets — 2026-12-29

## Alcance y base comprobada

Repositorio `LuisSereno/landlord`; base `develop@87cb26592b46e747bb68d8b83edf793d8fb2297d`; PR de consolidación [#9](https://github.com/LuisSereno/landlord/pull/9). La revisión no modifica economía, simulación, saves, motor gráfico ni recursos artísticos. `main@95804eec` se mantiene intacta.

## Evidencia reproducible de la primera CI completa disponible

- [GitHub Actions run 52604709161](https://github.com/LuisSereno/landlord/actions/runs/52604709161) del PR #9: checker de contexto, `pnpm lint` y `pnpm typecheck` PASS.
- `pnpm test` FAIL por `ENOENT` en `apps/web/src/blender-assets.test.ts`, prueba «cada imagen publicada existe, y su hash y sus medidas coinciden con el manifiesto».
- Ruta exacta ausente: `apps/web/public/assets/runtime/characters-kenney/construction_worker_a-d0-idle-00.png`.
- El `runtime-character-promotions.json` declara 504 archivos PNG de 14 presentaciones Kenney con promoción humana registrada. El directorio `apps/web/public/assets/runtime/characters-kenney/` de GitHub contiene exclusivamente un `.gitignore` (`*`, salvo él mismo); no llegan los binarios al checkout limpio.
- El fallo sucede igualmente sobre una checkout limpia de la base porque tanto el manifiesto como la exclusión de PNG ya estaban en `develop`. No procede atribuirlo a la reorganización documental.
- El build, los browser smokes, el control binario y `art:licenses:check` fueron SKIPPED por el bloqueo anterior; no hay evidencia de PASS de esos gates en este run.

## Intervención acotada

Se incorpora `scripts/check-kenney-runtime-assets.mjs`, invocado antes de `pnpm test`, que coteja el conjunto único de nombres, el `frameCount` y la presencia de cada PNG. Falla pronto con ejemplos de ausencia; **no** omite pruebas ni reemplaza validación SHA, dimensión, presupuesto o derechos. El workflow deja `permissions: contents: read`, y el resumen de `pnpm test` va al `GITHUB_STEP_SUMMARY`; ya no necesita `issues: write` ni `pull-requests: write` en todo el job.

Resultado previsto con el checkout remoto actual: **FAIL explícito hasta restaurar los archivos**. La guarda es diagnóstico y prevención, no una resolución de los assets faltantes.

## Bloqueo independiente de formato (inventario 2026-12-29)

En [CI 52614979715](https://github.com/LuisSereno/landlord/actions/runs/52614979715) pasan contexto, lint y typecheck; `pnpm format:check` falla. La revisión con Prettier 3.9.6 de los tres archivos sujetos a formato de esta consolidación fue correcta tras aplicar su resultado exacto. Un inventario `pnpm exec prettier --list-different .` desde [run 52615305909](https://github.com/LuisSereno/landlord/actions/runs/52615305909) devuelve **66 rutas**, con intersección **cero** respecto de los archivos cambiados en PR #9; son deuda ya presente en `develop`. Expediente y rutas: `docs/execution/phase-4/repository-formatting-debt-2026-12-29.md`.

No se hace un reformateo transversal en este PR; se exige un trabajo autónomo con revisión de diffs, lint, typecheck y pruebas. Este bloqueo no sustituye el de 504 PNG Kenney ni los seis bloqueos de derechos, y no autoriza fusionar con CI roja.

## Recuperación obligatoria antes de CI verde

1. Identificar el paquete realmente aprobado en `blender_artist/manifests/runtime-character-promotions.json` y la evidencia `docs/art/characters/candidates/wp-char-04/batch/2026-11-25-batch-03/`. Verificar archivos de origen, aprobación humana, procedencia y permisos de redistribución, sin cambiar `approvalStatus` por suposición.
2. Restaurar los **504 PNG exactos** en un mecanismo de distribución reproducible para checkout y build (p. ej., Git LFS con control de cuota/presupuesto, o artefacto versionado descargado con SHA-256 fijo y credenciales/permisos adecuados). No automatizar una descarga de origen sin fijar e inspeccionar identidad. No incorporar placeholders ni suprimir entradas del manifiesto para forzar un PASS.
3. En una checkout limpia, ejecutar, en este orden, `node scripts/check-kenney-runtime-assets.mjs`, `pnpm test`, `pnpm art:blender:check`, `pnpm art:binaries:check`, `pnpm build` y los smokes Playwright correspondientes.
4. Ejecutar `pnpm art:licenses:check`. Los **seis fallos independientes** de derechos de dos WebP UI y un kit ilustrado siguen bloqueando Gate C: acreditar términos y atribución por recurso, o excluir/sustituir sólo mediante decisión aprobada y nueva validación de la UI.
5. Registrar resultado por SHA y volver a revisar PR #9. No fusionar por inferencia, no promocionar `main` ni declarar release.

## Auditoría de ramas nocturnas y PR

Las comprobaciones de `selectionTargetForCell` y `resolveSemanticSelection` en `develop` contienen ya el retorno a contexto municipal de NL-002, y `ux-contracts.test.tsx` contiene sus dos pruebas de regresión. **No se porta un parche histórico sin defecto reproducido.** Se archiva la evidencia de `wip/nightly-playtest-audit` para consulta; la rama conserva dos commits exclusivos y sigue intacta. NL-001 y NL-003 sólo son observaciones históricas que requieren reproducción actual; NL-004 describe el calendario mensual alfa.

Catorce ramas están absorbidas con `ahead_by=0` y son candidatas a borrado únicamente después de verificar PR dependientes y preservación de evidencia. El conector actual no ofrece una operación de eliminación ni de cierre de PR: ninguna referencia se elimina o reescribe. El PR #8 duplica a #9 y debe cerrarse administrativamente cuando la integración de #9 concluya.

## Gates

- Desarrollo interno: `CONDITIONAL GO`, sin cambio.
- Integración completa verificada: **PENDIENTE / CI ROJA**.
- Aceptación visual humana: PENDIENTE.
- Publicación pública: `NO GO` (D-083 y resto de condiciones de V18.5).
- World3D continúa experimental; 2.5D sigue predeterminado.
