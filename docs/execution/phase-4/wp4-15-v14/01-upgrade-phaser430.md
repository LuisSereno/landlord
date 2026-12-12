# WP4.15-V.14.01 — Actualización a Phaser 4.3.0

**Fecha:** 2026-12-12  
**Estado:** `PASS` para instalación, compilación y arranque básico. La paridad de cámara/picking queda en V14.02.  
**HEAD de entrada:** `73a270c`  
**Rama:** `wip/organization-headquarters`

## Cambio

- `apps/web/package.json`: Phaser fijado exactamente a `4.3.0`.
- `pnpm-lock.yaml`: una resolución `phaser@4.3.0`; desaparece `4.2.1`.
- Ninguna otra dependencia ni código de simulación cambió en esta fase.

El gestor mostró una advertencia de peer dependencies; la compilación, types y pruebas listadas abajo resuelven las fronteras usadas por esta aplicación. También avisó que un skill llamado `phaser` espera aprobación; no se aprobó ni se incorporó tal material al repositorio.

## Compatibilidad documentada

Se revisaron las [notas oficiales de Phaser 4.3.0](https://github.com/phaserjs/phaser/releases/tag/v4.3.0), la [guía de World3D](https://phaser.io/oss/docs/phaser/concepts/gameobjects/world3d) y la [API World3D](https://docs.phaser.io/api-documentation/class/gameobjects-world3d).

- El cambio incompatible destacado en el release afecta los umbrales de reposo de Matter Physics. La aplicación no configura Matter ni usa física Phaser para reglas de juego.
- 4.3 añade SDF para formas gráficas; el estado de Graphics, líneas y overlays queda para V14.03.
- World3D requiere WebGL y se compone como textura/Game Object. No es cargador general de modelos, animador esquelético ni sistema de física; su prototipo queda para V14.04.

## Verificación

| Comprobación | Resultado |
|---|---|
| `pnpm list phaser -r --depth 0` | `@landlord/web` resuelve sólo `phaser@4.3.0` |
| `pnpm typecheck` | PASS |
| `pnpm --filter @landlord/web test` | PASS: 501; omitidos: 4 |
| `pnpm build` | PASS; bundle principal 3,239.61 kB / 790.03 kB gzip |
| Preview web en Chromium headless | canvas 1412×769, WebGL accesible, cero errores de página; captura `artifacts/v14-phaser430-gameplay.png` |

Respecto a la baseline construida antes del cambio (3,055.12 kB / 732.83 kB gzip), el bundle principal aumenta 184.49 kB (6.0 %) y 57.20 kB gzip (7.8 %). La advertencia de chunk >500 kB persiste. El aumento procede de Phaser y no se atribuye a otro paquete.

La captura de baseline de zoom fue tomada contra un servidor Vite preexistente sin identidad de commit verificable; por tanto, no se usa como comparación certificada 4.2.1→4.3.0. El arranque 4.3.0 sí procede del `dist/` recién construido. Esta deuda visual queda abierta para V14.02.

## Determinismo y estado económico

No se modificaron `packages/simulation`, contratos, snapshots ni `GameState`. Las pruebas web que incluyen los contratos gráficos pasan. La suite de simulación no se repitió en esta fase; su baseline sigue en 670 PASS / 21 FAIL / 21 omitidos.

## Git y siguiente fase

El paquete y lockfile se versionan por separado de fases futuras. V14.02 verificará zoom, cámara, picking y capas sobre el build Phaser 4.3.0. Sin push ni merge.
