# WP4.15-V15 — V15.1 Dos solares

## V15.1A — Reproducción y causa raíz

**Estado:** PASS (causa reproducida; corrección pendiente)  
**Fecha:** 2026-12-12  
**HEAD de entrada:** `8e1b4c5` (`docs(gameplay): record v15 baseline`)

### Reproducción

Comando: `pnpm smoke:vd-ux`.

El smoke confirma la carga de partida y worker, compra de parcela, catálogo, selección y colocación
individual, cancelación sin gasto, confirmación, inicio de obra, cuadrilla, vivienda, notificaciones,
Gobierno, Finanzas, Cartera, ayuda y overlay de servicios. Después vence esperando el botón
`Elegir ubicación para 2 solares` desde `scripts/vd-ux-smoke.mjs:546`. El runner se aborta por el
timeout antes de imprimir su resumen final de errores de página; no se atribuye un estado de consola
en esta reproducción.

El escenario de dos parcelas procede de `purchasableSiteForType("cement_plant")`; requiere dos IDs
y los intenta comprar en iteraciones de comandos normales. El helper espera el texto `Parcela
comprada`, pero convierte el timeout de esa espera en silencio y aun así registra el ID como
comprado; la automatización no comprueba realmente el acuse antes de seguir. A continuación abre la
primera parcela y selecciona la tarjeta de cemento. El timeout reportado sucede en ese primer panel,
antes de añadir la segunda parcela o pedir candidatos de colocación. Por tanto, en la corrida
observada no se alcanza una respuesta `StartConstruction` ni una validación de footprint en el
motor; la validez de compra se deberá hacer explícita en la corrección.

### Causa raíz verificada

La automatización espera que el panel inicial del catálogo abra directamente la colocación final,
pero el contrato vigente de UI/D-096/D-097 es un paso de ensamblado:

1. En `apps/web/src/ui/build-catalog.tsx`, un edificio que exige varias parcelas llama
   `onBeginSite(...)`; `constructionActionLabel(2)` expone `Añadir 1 solar`.
2. En `apps/web/src/ui/panels.tsx`, `SiteAssemblyPanel` sólo expone `Elegir ubicación para N solares`
   después de que las `N` parcelas estén en el estado pendiente y `siteAssemblyIssues` no detecte
   problemas.
3. `apps/web/src/ui/ux-contracts.test.tsx` ya fija `constructionActionLabel(2) === "Añadir 1 solar"`.
4. `scripts/vd-ux-smoke.mjs` espera `Elegir ubicación para 2 solares` inmediatamente después de
   seleccionar la tarjeta, antes de entrar al ensamblado. El selector corresponde al paso final y
   está desfasado respecto a la UI y su contrato aceptado.

La causa demostrada es del orden/expectativa del smoke, no del comando de simulación. La prueba
falla antes de que pueda atribuirse el resultado a selección de la segunda parcela, permisos,
placement candidates o validación del dominio. Los rechazos de acería de los tests de simulación son
fallos independientes y siguen en V15.2.

### Reconciliación documental

La interpretación de V14.14 de que la ausencia del botón final en ese punto demostraba la
limitación geométrica de V14.12 no queda respaldada por esta reproducción: se compararon estados de
UI distintos. V14.12 sí contiene un fallo de geometría independiente, pero este timeout aparece
antes de invocar esa geometría. Se deja registro aquí sin editar retroactivamente el informe cerrado.

### Archivos/evidencia

- Código inspeccionado: `scripts/vd-ux-smoke.mjs`, `apps/web/src/ui/build-catalog.tsx`,
  `apps/web/src/ui/panels.tsx`, `apps/web/src/ui/site-assembly.ts`,
  `apps/web/src/ui/ux-contracts.test.tsx`.
- Contratos: `docs/engineering/adr/D-096-contrato-multi-parcela.md`,
  `docs/engineering/adr/D-097-interactive-development-placement.md`.
- Historial contrastado: `docs/execution/phase-4/wp4-15-v14/12-simulation-remediation.md`,
  `docs/execution/phase-4/wp4-15-v14/14-final-gate.md`.
- El smoke emitió el timeout exacto antes de su resumen de errores de página. Las capturas generadas
  se conservaron en `artifacts/qa-playtest/wp4-15-v15/00-baseline/`; no incluyen el DOM del panel
  fallido ni se aprobaron como golden.

## V15.1B — Corrección mínima

**Estado:** PASS con límite de recursos documentado.  
**Causa:** el smoke buscaba el control del paso final antes de iniciar el ensamblado. Su helper,
además, tragaba el timeout de compra y contaba el solar como comprado sin acuse.

### Cambios

- `scripts/vd-ux-smoke.mjs`: inicia el ensamblado con `Añadir N solares`, requiere el acuse visible
  de cada compra y espera el control final sólo después de ensamblar. La prueba ahora comprueba que
  el candidato conserva exactamente los IDs únicos de los solares comprados y unidos.
- `apps/web/src/session/use-game-session.ts`: el resultado aceptado del Worker ya no publica el
  tick interno (`Aceptado: parcela comprada`).
- `apps/web/src/session/use-game-session.test.ts`: fija el copy de éxito sin dato técnico.

No se modificaron reglas, economía, estado autoritativo, permisos ni geometría.

### Verificación

- `pnpm exec vitest run --config vitest.config.ts apps/web/src/session/use-game-session.test.ts`
  — 5/5 PASS.
- Tests enfocados de `site-assembly`, `placement`, `build-catalog`, `panels-routing` y
  `use-game-session` — 28/28 PASS.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/vd7a-multiparcel.test.ts
  -t "guardar y cargar conserva parcelIds"` — 1/1 PASS; conserva las parcelas de obra, edificio y
  permiso después de restaurar snapshot.
- `pnpm build` — PASS (3.241,14 kB main / 790,51 kB gzip; chunk World3D 8,35 kB; permanece la
  advertencia de chunks >500 kB).
- `pnpm smoke:vd-ux` sobre build actualizado — PASS, 27 pasos y 0 errores de página. Completó dos
  compras confirmadas, unión de las dos parcelas, 8 ubicaciones legales sobre 10 celdas, selección
  de la misma pareja de IDs, cancelación y revisión de copy.
- La rama del ensayo de acería de tres parcelas registró `0/3 comprables con la caja de la partida`
  y no inyectó recursos; por ello ese camino no se presenta como probado en navegador. La cobertura
  del flujo de dos parcelas y save/load del estado completado está en smoke y prueba de simulación,
  respectivamente.
- Capturas 2.5D generadas: `artifacts/qa-playtest/wp4-15-v15/01-multiparcel/19-cement-assembly-2-of-2.jpg`
  (panel 2/2) y `20-colocacion-dos-parcelas.jpg` (huella conjunta y 8 alternativas). Se copiaron a
  evidencia local y luego se restauraron los JPG golden versionados.

### Git y siguiente fase

- Commits: `9b43984 test(gameplay): repair multi-parcel browser flow` y
  `89e9972 fix(ui): hide internal tick from command feedback`.
- Rama: `wip/organization-headquarters`; HEAD final de código: `89e9972`.
- `firebase-debug.log` y los JPG golden restaurados permanecen ajenos y fuera de staging; las nuevas
  capturas están bajo `artifacts/qa-playtest/wp4-15-v15/01-multiparcel/`.
- No se hace push ni merge.

Siguiente: V15.2A, aislar en orden los seis tests de simulación restantes sin regenerar digests ni
relajar reglas.
