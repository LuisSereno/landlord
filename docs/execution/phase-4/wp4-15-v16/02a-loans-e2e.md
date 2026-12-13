# WP4.15-V16.2A — préstamo y garantía desde la UI

**Fecha:** 2026-12-13
**Estado:** PASS; causa raíz reproducida, corregida y validada en motor y navegador.
**HEAD evaluado por Playwright:** `3ab82c7efd26d21f95482e1032d879413e25aae4` (traslados 1A–D).

## Causa raíz

La primera corrida real de UI aceptó el crédito en tick 185. `AcceptLoanOffer` fijó
`nextPaymentTick=36.185`, mientras `processLoanPayments` sólo se ejecuta en cierres divisibles por
36.000 y exige igualdad exacta con el tick actual. El primer cierre pasó y el pago quedó aplazado
indefinidamente. La observación quedó en el reporte pre-corrección: al tick 56.161 el saldo seguía en
500 u. con `nextPaymentTick=36.185`.

## Corrección y cobertura

Se añadió `nextMonthlyLoanPaymentTick`: aceptación y refinanciación programan el siguiente cierre
mensual real, manteniendo el disparador exacto de pagos del sistema. Una regresión acepta un préstamo
en tick 185 y demuestra que paga en tick 36.000, reduce el principal a 550 u. y programa el siguiente
cierre en 72.000. El test de refinanciación verifica que un préstamo reestructurado en tick 72.001
queda programado en 108.000.

## E2E de producto

`scripts/v16-loan-e2e.mjs` inicia seed 7 en perfil de un distrito y usa los 12.000 u. configurables
del menú. Compra por UI `parcel_00000004` (valor de mercado 1.200 u.), comprueba garantía elegible
hasta 900 u., pide el mínimo de 500 u. a seis meses, acepta la oferta, guarda/carga y avanza hasta el
primer pago.

- Antes de aceptar: caja 10.782 u., pasivos 0, patrimonio 14.542 u. e ingreso del periodo 0.
- Después: caja 11.282 u., pasivos 500 u., patrimonio 14.542 u. e ingreso del periodo 0. No se crea
  patrimonio ni ingreso operativo al desembolsar.
- El snapshot conserva garantía, principal 500 u. y vencimiento tick 36.000.
- El cierre en tick 36.000 registra pago de 85 u. (`loan_payment`); el principal vivo pasa a 416 u.
  en tick 36.956. La cuota permanece activa y no hay errores de página.

## Verificación

- Reproducción pre-fix en Playwright: confirmada; fallo de pago a tick 56.161.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/phase2.test.ts -t "aligns a loan accepted mid-month|opens a collateral auction after default" --reporter=verbose`: PASS, 2 pruebas.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/phase2.test.ts --reporter=dot`: PASS, 41 pruebas.
- `pnpm typecheck`: PASS.
- `pnpm build`: PASS; bundle principal 3.246,32 kB (792,03 kB gzip), advertencia existente de chunk >500 kB.
- `node scripts/v16-loan-e2e.mjs`: PASS; reporta cinco hitos, captura de UI y `pageErrors: []`.
- Evidencia JSON y capturas: `artifacts/qa-playtest/wp4-15-v16/02a-loans-e2e/`.

## Archivos

- `packages/simulation/src/commands.ts`
- `packages/simulation/src/phase2.test.ts`
- `scripts/v16-loan-e2e.mjs`
- `docs/execution/phase-3/wp3-4-banking-debt-2026-10-23.md`
- `ai-context/DECISIONS.md`

La siguiente subfase V16.2B verifica seguros y mantenimiento desde UI; no se infiere su aceptación a
partir del flujo bancario.
