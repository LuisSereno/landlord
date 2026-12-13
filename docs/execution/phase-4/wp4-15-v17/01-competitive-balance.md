# WP4.15-V17.1 — auditoría competitiva

**Fecha:** 2026-12-13. **Estado:** CONDITIONAL; no se ha demostrado una regla defectuosa que autorice cambiar parámetros económicos.

## Diagnóstico sobre la matriz original

Fuente: `artifacts/qa-playtest/wp4-15-v16/03-campaigns/campaign-matrix.json` (36 resultados completos, HEAD fuente `085b97e`, replay exacto), `packages/simulation/src/balance-playable.test.ts` y `valuation.ts`. Se compararon 1/3/9 distritos, seeds 1/42/2026, dos perfiles rivales y dos estrategias del jugador durante 24 meses. El valor patrimonial de ambas organizaciones se calcula con **la misma** `calculateOrganizationValuation`: caja + inventario + valor de mercado de solares + mejoras ajustadas por condición − principal pendiente. No se encontró una fórmula de marcador diferente para el rival.

La tabla de 36 filas y sus hitos económicos está versionada en [01-competitive-summary.json](01-competitive-summary.json), derivada de la matriz original sin alterar resultados. Conserva seed, ciudad, perfil, estrategia, caja, deuda, patrimonio, solares, edificios, ocupación, renta y auditoría resumida.

| Estrategia | Campañas con patrimonio superior | Renta media registrada | Solares medios al cierre | Unidades ocupadas medias | Brecha patrimonial media al mes 24 |
|---|---:|---:|---:|---:|---:|
| `passive` | 0/18 | jugador 0; rival 26.254 | jugador 3; rival 16,3 | jugador 0; rival 9,9 | −31.940 u. |
| `delegated_balanced` | 3/18 | jugador 22.165; rival 17.168 | jugador 9; rival 20,4 | jugador 16,9; rival 10,9 | −4.660 u. |

`passive` configura `property: manual`, pero el guion común sólo compra, construye y asigna cuadrillas: **no emite contratos de ocupación manuales**. Por diseño de esa estrategia, sus edificios quedan vacíos, la caja se agota y deja de expandirse. Todos sus comandos registrados fueron aceptados, así que los cero ingresos no reflejan comandos rechazados silenciosamente. `delegated_balanced` activa `fill_vacancies` y `cover_shortfall`; reduce la brecha media en 27.281 u. frente a `passive` bajo las mismas combinaciones, y gana tres casos. Las campañas no permiten inferir que un jugador humano gane sólo 3/36.

La diferencia ya aparece al mes 1 en 14/18 escenarios emparejados de cada estrategia (brecha media −765 u.); los otros cuatro están detrás al mes 6. Para `delegated_balanced`, la brecha media por hito fue −765/−1.333/−3.343/−5.649/−4.660 u. en meses 1/6/12/18/24. Para `passive` fue −765/−5.899/−17.792/−26.651/−31.940 u. Es una tendencia compatible con la falta de ocupación manual; no demuestra por sí sola si la compra de suelo rival está demasiado favorecida.

## Límites y decisión

El JSON original no registra hito de mes 3, desglose `land/improvements/inventory` por organización, ingresos y costes mensuales separados, ni valores iniciales previos al primer cierre. Las rentas proceden del ledger retenido de 500 entradas. Los 483 rechazos de decisiones rivales en las 18 campañas delegadas requieren clasificar códigos y causas antes de calificar su operatividad; no equivalen a comandos rechazados del jugador. La rutina de expansión del jugador sólo usa distritos con sus agentes, mientras la IA rival tiene su propio filtro de distritos alcanzables. Ninguna campaña ejecuta traslados o producción del jugador.

**Implementación:** sin cambios de simulación. No hay reproducción de error de valoración, doble contabilización ni asimetría ilegal. No se ajustan precios, rentas, salarios, capital, IA ni goldens para lograr un porcentaje objetivo. La dificultad de una estrategia manual sin contratación manual es una decisión de diseño/guion, no una prueba de regla rota.

**Pruebas V17:** `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/balance-playable.test.ts packages/simulation/src/h1-campaign-24-months.test.ts packages/simulation/src/snapshot.test.ts packages/simulation/src/canonical-state.test.ts --reporter=default`: 22 PASS, tres matrices opt-in omitidas, 0 FAIL. La suite integral V17.0 pasa 703/22. No se repitió la matriz de 36 al no cambiar la simulación; el JSON derivado conserva la fuente V16 y no se presenta como corrida nueva.

**Pendiente para cerrar PASS:** ampliar telemetría del harness a hito 3, valores iniciales y componentes de patrimonio/costes, clasificar rechazos rivales, ejecutar matriz emparejada con contratación manual real y repetir las 36 campañas sólo si una corrección cambia el código. Hasta entonces, balance competitivo CONDITIONAL.
