# FASE 08 — Diagnóstico de vacantes rivales

Fecha: 2026-12-12
Estado: completada
HEAD inicial: `634cef6` (cierre local de FASE 07)

## Hallazgo reproducible

`rivalAction()` ordenaba las vacantes por ID, escogía sólo la primera y después buscaba el primer
inquilino sin contrato cuyo tipo preferido coincidiera. El escenario determinista usa un taller
`building_00000001`, una vivienda `building_00000002` y un hogar libre que prefiere vivienda. La
selección antigua veía el taller primero, no proponía `AssignTenant` y no volvía a probar la vivienda,
pese a haber demanda elegible para ella.

## Diagnóstico añadido

- `diagnoseRivalVacancies()` clasifica cada edificio rival con capacidad libre según estado operativo,
  número de inquilinos sin contrato y compatibilidad por tipo. No altera edificios ni inquilinos.
- `rivalDecisionReadiness()` separa tick inicial, tick no diario, cooldown y evaluación disponible.
- En una evaluación, `lastReason` conserva el motivo de acción y añade un resumen estable de vacantes;
  si no hay acción elegida, registra que no hubo decisión. El rechazo del dispatcher sigue reflejado
  por `lastFailureCode`, junto a la indicación de rechazo. No se envían comandos nuevos ni se añade
  demanda. La fase no cambia el balance ni corrige todavía la búsqueda del primer edificio.
- El resumen sólo vive en estado interno del motor. El test de proyección comprueba que ni
  `lastReason` ni `lastAction` se publican en la proyección completa del jugador.

## Causas y verificación

| Situación | Evidencia observable |
|---|---|
| Sin oferta disponible | No hay tenant libre de contrato (`no_available_demand`). |
| Oferta incompatible | Hay tenant libre, pero ninguno prefiere ese tipo (`incompatible_available_demand`). |
| Demanda compatible | Se enumeran los IDs compatibles (`compatible_demand`). |
| Activo no operativo | La vacante se identifica aparte (`not_operational`). |
| Comando rechazado | `lastFailureCode` conserva el código del dispatcher; el rechazo de presupuesto `TENANT_BUDGET_TOO_LOW` está probado en `phase2.test.ts`. |
| IA no evaluada | Frontera diaria y cooldown se distinguen con una función pura y sus pruebas. |

Pruebas ejecutadas:

- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/rival-vacancy-diagnostic.test.ts packages/simulation/src/projection.test.ts` — 2 archivos, 18 pruebas PASS.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/rival-vacancy-diagnostic.test.ts packages/simulation/src/factions.test.ts` — 2 archivos, 25 pruebas PASS antes de añadir la clasificación de disponibilidad; el typecheck y la suite de proyección posteriores cubren la integración final.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/phase2.test.ts -t 'enforces unit capacity and tenant budgets'` — rechazo `TENANT_BUDGET_TOO_LOW` confirmado (1 PASS, 39 omitidas por filtro).
- `pnpm exec eslint packages/simulation/src/systems.ts packages/simulation/src/rival-vacancy-diagnostic.ts packages/simulation/src/rival-vacancy-diagnostic.test.ts packages/simulation/src/projection.test.ts` — PASS.
- `pnpm --filter @landlord/simulation typecheck` — PASS.

## Límites

El diagnóstico de compatibilidad usa la preferencia del tenant y el estado del activo; la comprobación
final de distrito, presupuesto, capacidad y permisos sigue perteneciendo a `AssignTenant`. Por tanto,
`compatible_demand` indica candidato por tipo, no garantía de aceptación. Los códigos de rechazo del
dispatcher dan la explicación final cuando el intento se ejecuta.

## Siguiente

FASE 09 cambiará la selección para evaluar los emparejamientos edificio/tenant legales y ordenar las
alternativas de forma determinista, preservando estrategia, capacidad, presupuesto y dispatcher.
