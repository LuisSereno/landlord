# WP4.15-V16.2B — seguros y mantenimiento desde la UI

**Fecha:** 2026-12-13
**Estado:** PASS; dos defectos reproducidos, corregidos y verificados en dominio y navegador.
**HEAD base de la corrida E2E:** `be820c70960be6e713437ac1ccb6e20b93d2f826`.

## Hallazgos y correcciones

La primera reproducción compró una póliza en tick 185: `nextPremiumTick=36.185` no coincidía con
el cierre exacto que consume primas. La prima recurrente podía omitirse indefinidamente. Préstamos,
refinanciaciones y primas ahora apuntan al siguiente cierre mensual real. Un test contrata en tick
185 y verifica débito de prima, acumulado y calendario en tick 36.000.

El primer E2E válido mostró que `RepairBuilding` creaba un sitio y `AssignMaintenance` enviaba al
técnico, pero el sitio seguía en progreso 0 aunque la condición mejoraba. El técnico asignado ahora
aporta una unidad de trabajo por hora al sitio de reparación mientras está trabajando en su tarea.
Una regresión cubre avance y eliminación al completar.

## E2E de UI

`scripts/v16-insurance-maintenance-e2e.mjs` inicia seed 7 con 12.000 u. desde el menú público,
compra el solar residencial más barato (900 u.), elige mantenimiento diferido, construye legalmente
una vivienda de patio y compra cobertura básica desde la ficha.

- Prima inicial: 25 u.; límite: 1.800 u.; tick de compra 5.876; próximo cobro 36.000.
- En el cierre 36.000 se observa condición 95 %, backlog de 35 u., prima recurrente acumulada de
  50 u. y siguiente vencimiento 72.000.
- Reparar descuenta el coste publicado de 450 u.; se envía el técnico desde la UI. La reparación
  elimina el sitio y deja condición 100 % en tick 42.020.
- Guardar/cargar conserva caja 7.575 u., condición 100 %, backlog 35 u. y póliza activa con 50 u.
  pagadas y vencimiento 72.000. `pageErrors=[]`.

## Verificación

- Reproducción del calendario de primas a mitad de mes: confirmada; corregida y cubierta por test.
- E2E final `node scripts/v16-insurance-maintenance-e2e.mjs`: PASS, cinco hitos, captura por hito.
- Suites focalizadas `phase2.test.ts` y `h1-footprint-interaction.test.ts`: 51/51 PASS.
- `pnpm lint`: PASS, incluidas reglas de arquitectura. Durante esta ejecución se retiró una
  declaración global sin uso en el script E2E de V16.1D.
- `pnpm typecheck`: PASS.
- `pnpm build`: PASS; bundle principal 3.246,32 kB (792,03 kB gzip), advertencia de chunk >500 kB.
- `pnpm test:architecture`: PASS.
- Evidencia JSON y capturas: `artifacts/qa-playtest/wp4-15-v16/02b-insurance-maintenance/`.

Las primeras corridas de navegador aportaron evidencia de pausa de comandos y de sitio sin progreso;
no se contabilizan como PASS. No se inyectaron incidentes ni se alteró estado de entidades para la
reproducción final.

## Estado siguiente

V16.2B queda cerrado. Siguen V16.2C producción, V16.2D exportación/importación y V16.2E matriz
económica integrada.
