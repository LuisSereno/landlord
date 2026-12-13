# WP4.15-V16.3 — campañas multidistrito y balance competitivo

**Fecha:** 2026-12-13
**Estado:** CONDITIONAL — campañas reproducibles e invariantes PASS; competitividad requiere evaluación de producto.
**HEAD del código medido:** `085b97e3dcecbb1fc5e6c82a6f870e1dcec85596`.

## Escenarios ejecutados

Se amplió el harness jugable existente en `packages/simulation/src/balance-playable.test.ts`. La
prueba opt-in captura métricas al cerrar los meses 1, 6, 12, 18 y 24 y conserva el flujo económico por
comandos del motor. Cada resultado incluye caja, patrimonio, solares, edificios, ocupación, deuda,
impagos, rentas registradas, inventario del jugador, operaciones/coste industrial observado, obras
abiertas sin cuadrilla, cuadrillas disponibles/asignadas/en traslado e incidentes.

| Dimensión | Combinaciones ejecutadas |
|---|---|
| Ciudad | `ciudad_del_umbral_barrio_v1` (1 distrito), `ciudad_del_umbral_tres_barrios_v1` (3), `ciudad_del_umbral_v1` (9) |
| Seeds | 1, 42 y 2026 |
| Jugador | `passive` (propiedad y finanzas manuales, mantenimiento diferido); `delegated_balanced` (vacantes delegadas, financiación de déficit y mantenimiento equilibrado) |
| Rival | `conservative` y `expansionist` |
| Duración | 24 meses por campaña, observaciones 1/6/12/18/24 |
| Volumen | 36 campañas y una repetición exacta de una condición emparejada |

Se seleccionaron tres de las cinco seeds recomendadas. Los nombres de estrategia son los del código;
`passive` no equivale a una estrategia de expansión conservadora. La rutina común del harness ejecuta
crecimiento mediante comandos para ambas estrategias. No se midieron todas las combinaciones posibles.

El JSON completo queda en `artifacts/qa-playtest/wp4-15-v16/03-campaigns/campaign-matrix.json`.
Registra la matriz, métricas de los cinco hitos, auditoría de comandos, invariantes, semilla, perfil,
duración y comando exacto.

## Resultado observado

- 36/36 campañas terminan a 24 meses; `detectInvariantViolations` devuelve cero violaciones en cada
  una. La repetición de `seed=1`, ciudad de un distrito, jugador `passive` y rival `conservative`
  reproduce el resultado serializado byte a byte.
- En patrimonio final el jugador supera al rival en 3 de 36 casos y queda por debajo en 33; no hubo
  empates. No se impone una proporción objetivo de victorias.
- Patrimonio final observado: jugador 3.249–37.554 u.; rival 27.263–53.633 u. Caja final: jugador
  8–4.532 u.; rival 1.650–5.675 u. Deuda activa: jugador 0–338 u.; rival 0. No aparecen préstamos
  impagados.
- `passive` termina con tres parcelas en todos sus casos y no registra rentas en los 18 casos; la
  política `delegated_balanced` registra rentas en sus 18 casos. El rival registra rentas en los 36.
  Esto refleja la combinación medida de comandos/políticas y no una prueba de igualdad entre
  estrategias manuales del jugador.
- A los hitos no quedan obras de construcción abiertas ni sin asignación en los 36 casos. La
  disponibilidad observada es de dos cuadrillas por organización; no hay agentes en traslado. Por
  tanto, estas campañas comparan tamaños de ciudad pero no ejercitan operaciones del jugador en
  varios distritos. El traslado y construcción remota se cubren por separado en V16.1D con una
  cuadrilla y un distrito destino.
- No se registraron operaciones industriales ni gastos `production_operation` en estas campañas; el
  jugador no tiene instalaciones productivas y el rival presenta entre cero y una. La continuidad
  industrial se demuestra en V16.2C/D, no en esta matriz.
- No hubo incidentes activos ni impagos en los hitos observados. El dominio no conserva en esta
  métrica un historial de obras abandonadas; cero obras abiertas en los cierres no demuestra que no
  hubiera trabajo bloqueado o cancelado dentro del mes.

Las rentas acumuladas se calculan sobre el ledger de transacciones retenido por el estado (límite de
500 registros). La matriz no reclama un libro mayor histórico ilimitado; los estados de ocupación,
deuda y edificios se leen directamente del estado autoritativo en cada hito.

## Lectura competitiva y causa

No se reprodujo corrupción estructural ni una causa inequívoca que justificara cambiar reglas o
constantes económicas. La diferencia entre `passive` y `delegated_balanced` incluye contratación de
hogares y políticas de mantenimiento/financiación distintas; los datos muestran que la primera
combinación no genera renta y que la segunda sí reinvierte. El rival conserva ingresos recurrentes y
patrimonio positivo, pero supera al jugador en 33/36 comparaciones de patrimonio final.

Esto deja una señal de competitividad por evaluar en aceptación de producto y en escenarios que
operen industria y traslados durante la campaña. No se ajusta balance sobre esta muestra ni se
interpreta el resultado como tasa global de victoria.

## Pruebas y regresiones

- Matriz final: `V16_CAMPAIGN_MATRIX=1 pnpm exec vitest run --config vitest.config.ts packages/simulation/src/balance-playable.test.ts -t "V16 multidistrict campaigns" --reporter=verbose --silent=false` — PASS, 1 prueba; 36 campañas y repetición, 258,52 s de duración Vitest.
- `pnpm --filter @landlord/simulation typecheck` — PASS.
- `pnpm exec prettier --check packages/simulation/src/balance-playable.test.ts` — PASS.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/balance-playable.test.ts packages/simulation/src/snapshot.test.ts packages/simulation/src/canonical-state.test.ts packages/simulation/src/h1-campaign-24-months.test.ts --reporter=verbose` — PASS, 22 pruebas; 3 matrices opt-in omitidas. Incluye la campaña H1 de 24 meses, continuidad determinista restaurada, snapshot y estado canónico.
- No se modificaron reglas económicas, producción ni World3D. No se ejecutó una carga/restore independiente en cada una de las 36 campañas; la continuidad se cubre con las pruebas de snapshot/estado canónico y H1 indicadas arriba.

## Git y siguiente fase

Rama `wip/organization-headquarters`; HEAD medido `085b97e`. El cambio y el acta aún no están
committeados. Los JPG preexistentes y `firebase-debug.log` siguen fuera de stage y sin modificación.
No hubo push ni merge.

V16.3 cierra la ejecución representativa con estado CONDITIONAL por competitividad y cobertura
residencial. Siguiente: V16.4, benchmarks headed/soak de 2.5D y World3D; el resultado de balance no
es precondición para medir los renderizadores.
