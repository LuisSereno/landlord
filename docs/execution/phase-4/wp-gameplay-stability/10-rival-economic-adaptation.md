# FASE 10 — Reacción económica rival ante vacancia persistente

Fecha: 2026-12-12
Estado: completada
HEAD inicial: `ed9e3d7` (cierre local de FASE 09)

## Medición antes del cambio

Campaña natural de seis meses, seed 17, sin comandos del jugador. Las métricas se tomaron en los
cierres: plazas de edificios operativos rivales, caja y principal vivo. Antes del segundo cierre,
los dos edificios recién construidos estaban vacíos (0/4 plazas); en el mes 2 había 4/4 ocupadas.
En el mes 3 el rival amplió a tres edificios (4/6) y llegó a caja 220 u. con 600 u. de deuda; al mes
4 volvió a 6/6 ocupadas y cerró el mes 6 con caja 2.398 u. y deuda 600 u. Por tanto, este seed normal
no justificaba liquidar activos por la vacancia transitoria.

| Mes | Edificios | Plazas | Ocupadas | Vacantes | Caja rival | Deuda viva |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 2 | 4 | 0 | 4 | 2.852 | 0 |
| 2 | 2 | 4 | 4 | 0 | 2.824 | 0 |
| 3 | 3 | 6 | 4 | 2 | 220 | 600 |
| 4 | 3 | 6 | 6 | 0 | 828 | 600 |
| 5 | 3 | 6 | 6 | 0 | 1.723 | 600 |
| 6 | 3 | 6 | 6 | 0 | 2.398 | 600 |

Los débitos observados fueron compras de suelo/materiales y obras; no hubo instalación productiva
ni `production_operation` en este seed. En la cartera de estrés, los costes recurrentes del último
mes eran 0 u., caja 4.000 u. y deuda 0 u.; su vacancia era 100 % (0/4).

## Reproducción del fallo de cartera

Escenario de estrés seed 17: dos edificios rivales operativos vacíos, ningún tenant disponible,
parcela rival ociosa, suelo adicional disponible y dos cierres ya transcurridos. Antes del cambio,
la acción determinista fue `start_construction` sobre el solar ya poseído: la caja cayó de 4.000 a
1.000 u. y la ocupación siguió en cero. Es el comportamiento improductivo que motiva la reacción.

## Reacción implementada

- `rivalPortfolioMetrics()` calcula plazas/vacancia, caja, deuda activa o morosa y débitos recientes
  no atribuibles a adquisición/obra/materiales.
- `RIVAL_AI_POLICY` fija el umbral (75 %) y el mínimo de antigüedad (dos cierres mensuales).
- Si persiste ese umbral y no hay pareja legal para `AssignTenant` ni una reparación necesaria, el
  rival suspende compras, pujas de suelo, compras de materiales y nuevas construcciones. Si existe
  un solar propio marketable, libre de edificios/obras/colateral, elige `SellParcel` antes de seguir
  ampliando.
- La venta usa el dispatcher y la regla compartida del mercado (`85 %` del valor actual). Cambia
  suelo por caja según una transacción real; no crea dinero ni inquilinos. Se limita a una venta por
  mes de juego para no liquidar toda la reserva en una cascada diaria.
- Si aparece una asignación legal, el rival coloca el tenant antes de activar la recuperación. Si
  hay un edificio que requiere reparación según el perfil, no vende suelo por esta regla. La venta
  omite suelo en obra, edificado, no transferible o ligado a préstamo activo.

En el escenario estresado, los perfiles conservador y expansionista venden el terreno ocioso por el
dispatcher: conservan los dos edificios y las cuatro plazas vacías, la caja aumenta sólo por el
precio de venta y el lote disponible no se compra. Al día siguiente no repiten la misma venta, no
compran otro lote ni inician otra construcción durante el período de presión.

## Comparación same-seed

La misma seed 17 de seis meses conserva los seis cierres de la tabla anterior después del cambio:
el patrón de vacancia natural cae antes de alcanzar los dos cierres exigidos y no activa la
liquidación. Esto acota la reacción al caso persistente y evita castigar una ocupación que está a
punto de llegar.

## Verificación

- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/rival-economic-adaptation.test.ts` — 1 archivo, 4 pruebas PASS (dos perfiles, finitud de la recuperación y campaña comparativa seed 17).
- `pnpm exec eslint packages/simulation/src/systems.ts packages/simulation/src/game-data.ts packages/simulation/src/rival-economic-adaptation.test.ts` — PASS.
- `pnpm --filter @landlord/simulation typecheck` — PASS.

## Límites

El test estresado es una posición de cartera determinista montada al día posterior a dos cierres; la
campaña natural seed 17 es la comparación multi-mes. No se afirma dominancia ni competitividad
general: la calibración entre semillas y perfiles queda para FASE 11. El umbral es una política
inicial y no una recomendación de balance final.

## Siguiente

FASE 11 comparará las señales de competitividad por seed y perfil, sin convertir un resultado
particular en garantía de balance.
