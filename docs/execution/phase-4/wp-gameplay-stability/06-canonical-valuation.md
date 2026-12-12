# FASE 06 — Valoración económica común (2026-12-12)

## Resultado

**PASS con el criterio de patrimonio operativo documentado.** El resumen financiero del jugador y
el marcador final de campaña usan ahora `calculateOrganizationValuation` sobre el mismo estado y la
misma política. La valoración presenta un desglose trazable y el cálculo del rival sólo se ejecuta
cuando la campaña ha terminado.

## Diferencia encontrada y política elegida

Antes de la fase, `createFinancialSummary` calculaba activos con caja, inventario a precios base,
suelo a `marketValue` y edificios completos a coste de definición ajustado por condición, menos el
principal vivo. `organizationScore`, en cambio, sumaba caja, suelo, edificios y deuda, pero omitía
el inventario. Por eso una misma organización podía tener dos valores netos. Ambos omitían las
obras sin terminar y excluían las ruinas como mejoras; el marcador mantenía privada la riqueza del
rival hasta el cierre.

Se fija la política de patrimonio operativo siguiente:

```text
activos = caja
        + inventario al precio de mercado efectivo actual
        + suelo propio a marketValue
        + mejoras terminadas no arruinadas a coste de definición × condición
patrimonio = activos − principal de préstamos activos, morosos o en default
```

- El inventario usa `effectiveMarketPriceFor`, el mismo precio que cobra `BuyMaterials`; una compra
  con descuento o recargo no crea patrimonio en el instante de compra. Las ordenanzas y
  macroeventos que cambian el precio sí cambian su valor de mercado mientras estén activos.
- El suelo se suma una vez por parcela. Las mejoras no repiten valor de suelo; su valor usa el coste
  de definición por condición (50–100 % según la política ya existente). Una ruina aporta cero como
  mejora, aunque la parcela sigue dentro del valor de suelo.
- Las obras nuevas, ampliaciones y reparaciones en curso no se revalúan como edificios terminados ni
  reciben precio de venta futuro. El gasto y los materiales reservados no elevan la valoración; el
  edificio terminado empieza a contar cuando entra en `buildings`.
- Se distingue de un balance histórico de coste y de un valor de liquidación garantizado. No se
  capitalizan ingresos futuros ni se descuentan costes de transacción/impuestos de venta.

La capacidad hipotecaria conserva su política separada: suma suelo y contribución repartida del
coste de definición del edificio; la reserva de subasta usa esa contribución ajustada por condición
y el porcentaje de reserva existente. No es el patrimonio de campaña ni se alteró en esta fase.

## Implementación y privacidad

- `packages/simulation/src/valuation.ts` contiene la función pura reutilizable para cualquier
  organización. Devuelve `cash`, `inventory`, `land`, `improvements`, `assets`, `liabilities` y
  `equity`.
- El resumen `financials` incluye ese desglose; el score de campaña lo publica para jugador y rival
  únicamente después del cierre. Antes del cierre ni calcula ni expone la valoración del rival.
- Los campos de desglose son adiciones opcionales de `ViewProjectionV3`; los campos existentes
  (`assets`, `equity`, `campaign.score`, etc.) conservan su forma. No se cambia `projectionVersion`
  ni se agrega dato persistente.
- `GameState`, transacciones, `SnapshotV3`, PRNG, comandos y reglas de propiedad quedan intactos.

## Verificación

- `valuation.test.ts` — 7 pruebas: identidad de política financiero/campaña; privacidad rival;
  compra de materiales con descuento; parcela y comienzo de obra sin revalorización futura ni doble
  conteo; deterioro/ruina; deuda viva frente a pagada; igualdad antes/después de guardar/restaurar.
- Vitest focalizado `valuation.test.ts`, `projection.test.ts`, `campaign-close.test.ts`: 3 archivos,
  23 tests PASS.
- `balance.test.ts` y `snapshot.test.ts`: 2 archivos, 9 tests PASS, 1 skip.
- `pnpm --filter @landlord/simulation typecheck`: PASS.
- ESLint focalizado en valoración, proyección y contrato compartido: PASS.
- `git diff --check`: PASS.
- `canonical-state.test.ts` conserva tres diferencias de estado serialize/restore determinista que
  ya están registradas como baseline en FASE 00 (`00-baseline.md` §fallos reproducidos); se
  reprodujeron aquí al ejecutar canonicalización/snapshot, no se atribuyen a la fórmula nueva. Los
  otros checks de esa selección pasan. No se modificó esa causa pendiente.

## Límites

El inventario no tiene coste histórico por lote; se eligió valor de mercado actual porque coincide
con el precio efectivo de compra sin agregar campos persistentes. Un cambio posterior del mercado
puede producir una variación no realizada del inventario. La función no pretende sustituir una
contabilidad fiscal, tasación hipotecaria o liquidación.

## Git, riesgo y siguiente fase

- Rama: `wip/organization-headquarters`.
- HEAD inicial de FASE 06: `ae0aac6e7d80fe01f8ab5c205d3212c6ed1e0788`.
- HEAD final: el commit local de valoración común, desglose de proyección, pruebas y esta acta.
- No se hizo push. `firebase-debug.log` es una modificación previa y permaneció fuera del stage.
- Siguiente: FASE 07, revisar la pantalla y el estado de cierre de campaña sin publicar información
  rival antes de tiempo.
