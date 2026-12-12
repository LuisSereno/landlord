# FASE 01 — Clasificación inicial de fallos históricos (2026-12-12)

## Resultado

**PASS — causa de test corregida; 21 fallos siguen abiertos.** El fallo de ciclo de vida era una
expectativa anterior a D-110. El motor libera el trabajo de mantenimiento cuando el inmueble deja de
existir, y luego ordena al técnico volver a su sede. La tarea `return_to_base` es intencional mientras
el agente no haya llegado a la base; no es una referencia colgada al inmueble.

## Evidencia y diagnóstico

1. La FASE 00 observó que `building-reference-lifecycle.test.ts` esperaba `task === null` e `idle`
   tras retirar los escombros, pero recibió `task: { kind: 'return_to_base' }`.
2. Reproducción aislada antes del cambio:
   `pnpm --filter @landlord/simulation exec vitest run src/building-reference-lifecycle.test.ts -t "libera al técnico y borra el backlog en el mismo tick del desescombro"`.
   Resultado: 1 fallo, 6 omitidos; el valor recibido fue `return_to_base`.
3. D-110 establece que los agentes operativos regresan al acceso de servicio al completar una orden.
   La implementación de `releaseStaleMaintenanceTasks` activa `returningToBase`; `tacticalTick`
   crea la tarea de retorno. `AssignMaintenance` permite reutilizar un técnico idle que está
   regresando. La prueba histórica S0.5 precede a esta decisión y no actualizó su expectativa.

## Microcorrección

- Archivo: `packages/simulation/src/building-reference-lifecycle.test.ts`.
- Se reemplazó la expectativa de tarea nula/estado idle por `task: return_to_base` y
  `returningToBase === true`.
- La prueba sigue verificando que el backlog desaparece en el mismo tick y que el trabajo anterior
  ya no está asignado. No se modificaron reglas, economía, snapshots, tolerancias ni digests.

## Verificación

| Comando | Resultado |
|---|---|
| Ejecución aislada previa al cambio | FAIL reproducido: 1 caso; demuestra la discrepancia. |
| `pnpm --filter @landlord/simulation exec vitest run src/building-reference-lifecycle.test.ts src/headquarters.test.ts -t "libera al técnico|resumes and completes an interdistrital base return after loading a save"` | PASS: 2 archivos, 4 casos seleccionados, 12 omitidos. |
| Mismos archivos y filtro, orden inverso | PASS: 2 archivos, 4 casos seleccionados, 12 omitidos. |
| `pnpm --filter @landlord/simulation exec vitest run src/building-reference-lifecycle.test.ts` | PASS: 1 archivo, 7/7 tests. |

La comprobación cubre los dos archivos con el contrato de retorno y la suite completa directamente
afectada. No se repitió la suite completa de simulation, que en FASE 00 tardó casi 20 minutos; esta
fase no atribuye ni declara resueltos los otros 21 fallos. La matriz individual y sus límites siguen
en [`00-baseline.md`](00-baseline.md). No se identificó un grupo de causa compartida adicional con
evidencia suficiente, así que los restantes continúan abiertos, no agrupados.

## Regresión, alcance y riesgo

- La prueba específica ahora pasa y el comportamiento de retorno queda protegido junto con la
  limpieza del backlog.
- Los 21 fallos restantes siguen pendientes de clasificación causal y reproducción aislada.
- No se ejecutó el test de 60 seeds de `headquarters.test.ts`; sólo se ejecutó su caso enfocado de
  retorno tras cargar partida. La demora observada en FASE 00 sigue sin diagnóstico.
- `firebase-debug.log` ya estaba modificado antes de FASE 00 y se conserva fuera del stage.

## Git

- Rama: `wip/organization-headquarters`.
- HEAD inicial de fase: `f9540941ab9d93cff82d773b8065389a57b0e6d0`.
- HEAD final: el commit local que añade esta acta y el ajuste de expectativa; su identificador queda
  en el historial Git inmediatamente posterior a la fase.
- No se hizo push.

## Siguiente fase

FASE 02: instrumentar una partida reproducible en navegador real y medir estabilidad y coste durante
una sesión prolongada, manteniendo las métricas fuera de `GameState`.
