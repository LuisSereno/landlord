# FASE 09 — Selección determinista de inquilinos rivales

Fecha: 2026-12-12
Estado: completada
HEAD inicial: `054b8bc` (cierre local de FASE 08)

## Cambio

La IA ya no escoge una vacante antes de buscar demanda. `rivalTenantAssignment()` enumera las
vacantes de edificios rivales operativos con capacidad y prueba tenants libres en orden canónico de
ID. Sólo propone una pareja que cumpla tipo preferido, distrito (o tenant sin distrito restringido)
y presupuesto frente al mismo `askingRentFor()` que valida `AssignTenant`. Ordena edificios y
tenants por ID; no consume PRNG ni añade demanda.

La acción usa el `AssignTenant` real del dispatcher. Los filtros reducen los rechazos previsibles,
mientras la memoria de facciones y la penalización/supresión existente siguen conteniendo rechazos
inesperados por objetivo y no repiten indefinidamente una decisión idéntica.

## Evidencia

- Escenario con taller `building_00000001`, vivienda `building_00000002` y un hogar libre compatible
  sólo con la segunda. La IA elige la vivienda, aunque los edificios se inserten en orden inverso.
- El escenario se repite en perfiles conservador y expansionista; el target sigue siendo el mismo.
- No se asigna si el presupuesto no cubre la renta o el tenant está restringido a otro distrito.
- Si sólo existe una preferencia incompatible, ninguno de los edificios ocupa al tenant. El pool
  conserva exactamente un tenant; la IA no crea hogares ni ingresa caja al contratar.
- El dispatcher acepta la asignación y deja `lastFailureCode` nulo. No hay atajo de mutación.

## Verificación

- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/rival-tenant-selection.test.ts packages/simulation/src/rival-vacancy-diagnostic.test.ts` — 2 archivos, 10 pruebas PASS.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/factions.test.ts -t 'la memoria manda sobre la utilidad y el bucle se corta solo|dos partidas con la misma semilla y comandos terminan igual'` — 2 pruebas PASS; 19 omitidas por filtro.
- `pnpm exec eslint packages/simulation/src/systems.ts packages/simulation/src/rival-tenant-selection.test.ts` — PASS.
- `pnpm --filter @landlord/simulation typecheck` — PASS.

## Límites

Una oportunidad `AssignTenant` sigue siendo una acción diaria del rival; no llena instantáneamente
todas las plazas. El desempate por ID es intencionalmente simple y reproducible. Esta fase corrige
la selección, pero no cambia rentas, presupuesto, demanda ni la prioridad económica global de la IA.

## Siguiente

FASE 10 medirá la cartera rival durante varios cierres y, sólo si el comportamiento justifica una
respuesta, integrará una reacción económica existente como candidato prioritario sin regalar caja ni
ocupación.
