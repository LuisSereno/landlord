# WP4.15-V16.0 — baseline

**Fecha:** 2026-12-13
**Rama:** `wip/organization-headquarters`
**HEAD inicial:** `fce958660c8d0a66b9b6979036762877434a8267`
**Estado:** PASS; sólo auditoría, sin cambios funcionales.

## Estado Git protegido

La rama estaba cuatro commits por delante de `origin/wip/organization-headquarters`. Los commits
recientes eran `fce9586` (cierre V15.7), `86b27d7` (piloto World3D), `abb48a1` (playtest V15.5),
`be4291c` (conciliación de digests) y `1cc65bb` (mejora rival con cuadrilla local).

Ya estaban modificados antes de V16 y se dejaron intactos, sin stage:

- `docs/art/golden/vd-h1/overlay-land-value.jpg`
- `docs/art/golden/vd-h1/overlay-security.jpg`
- `firebase-debug.log`

No había otros archivos sin seguimiento en la inspección inicial. No se usó reset, clean, merge ni
rebase. No se modificaron assets ni logs.

## Contratos identificados

- `@landlord/web` fija Phaser `4.3.0`. El render normal sigue en Phaser 2.5D; el código del piloto
  está bajo `apps/web/src/world3d/` y permanece experimental.
- Los comandos `TransferCrew` y `TransferAgent` están definidos en `packages/shared/src/domain.ts`.
  `packages/simulation/src/commands.ts` los valida y `transfers.ts` resuelve rutas deterministas por
  conexiones de ciudad, llegada por gateway y duración en ticks. Hay pruebas en
  `packages/simulation/src/transfers.test.ts`.
- El cliente Worker ofrece asignar/liberar cuadrillas, pero no ofrece `transferCrew`. La proyección
  publica la ubicación de agentes de la organización, pero no el destino ni la hora de llegada de
  un viaje. La gestión visual actual de cuadrillas está ligada a fichas de obra/sede.
- El contrato de dominio, su disponibilidad para una cuadrilla asignada y el estado del viaje en
  snapshot/proyección se auditarán en V16.1A antes de cambiar código.
- Los scripts oficiales están en `package.json`; entre ellos `smoke:vd-core-loop`, `smoke:vd-ux`,
  `gameplay:acceptance`, `balance:competitiveness`, `benchmark:browser`, `smoke:art-lab`,
  `smoke:world3d-building` y `art:binaries:check`.

## Verificaciones ejecutadas en este HEAD

| Comando | Resultado |
|---|---|
| `pnpm lint` | PASS |
| `pnpm typecheck` | PASS |
| `pnpm test:architecture` | PASS |
| `pnpm build` | PASS; chunk principal 3.242,99 kB (791,05 kB gzip), advertencia >500 kB |
| `pnpm test` — shared | PASS, 81 pruebas |
| `pnpm test` — simulation | PASS, 694 pruebas y 21 omitidas; 93 archivos, 12 omitidos; 655,77 s de duración reportada por Vitest |
| `pnpm test` — web | PASS, 507 pruebas y 4 omitidas; 61 archivos y 1 omitido |
| `pnpm test` — arquitectura | PASS |

La suite de simulación tardó cerca de 11 minutos en el proceso completo. Ese resultado es de la
corrida V16.0 y no hereda los contadores de V15.

## Estado inicial de fases

- V16.0 queda cerrada con baseline reproducible.
- V16.1A es el siguiente paso: revisar autorizaciones, disponibilidad real de miembros, persistencia,
  proyección, rutas y pruebas para determinar si la única brecha es la exposición UI/Worker.
- La evidencia V15 sobre economía, competitividad y render sirve como contexto, pero las fases V16
  que exigen nueva ejecución no quedan aprobadas por esos resultados anteriores.
- La aceptación humana V.d sigue pendiente; no se aprueba release ni promoción de World3D.
