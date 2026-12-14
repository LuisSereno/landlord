# WP4.15-V17.7 — gate final de producto

**Fecha:** 2026-12-14. **Estado:** CERRADO CON BLOQUEOS. Los ensayos técnicos ejecutados y las decisiones humanas pendientes se separan abajo.

## Matriz de decisión

| Área | Baseline V16 | Evidencia V17 actual | Estado actual |
|---|---|---|---|
| Competitividad | 3/36 con mayor patrimonio jugador | Matriz de 36 casos auditada; estrategia manual sin asignación de inquilinos en el arnés | CONDITIONAL |
| Economía determinista | PASS | Suite sim 703 PASS/22 skip; snapshot/canonical focal 24 PASS; gameplay opt-in PASS tras reparar arnés | PASS en alcance probado |
| Memoria Chromium | 340→1.829 MiB | 2.5D 30 min: 1.174→1.031 MiB PSS; World3D continuo: 901→806 MiB entre minutos 1 y 29; alternancia 30 min: 1.161→1.741 MiB | CONDITIONAL |
| Pausas máximas | >1,5 s | 2.5D: máximo 1.434 ms; alternancia larga: cuatro >1,5 s, máximo 1.669 ms; traza aislada: tres >1,5 s, todas ~0,43 s después de volver a 2.5D | CONDITIONAL |
| World3D selección | Timeout intermitente | 2 × 50 ciclos headed PASS, sin pérdida de selección; causa histórica no identificada | CONDITIONAL |
| Alternancia de vistas | Funcional | 100 ciclos headed PASS; memoria y pausas de alternancia aún condicionales | CONDITIONAL |
| Licencias públicas | `not_stated` | Guard falla en seis puntos verificables; declaración de revisión previa del responsable sin términos por recurso | BLOCKED |
| Capturas V.d | Incompletas | 21 escenas inventariadas; par pausado 2.5D/World3D comparable capturado, faltan escenas urbanas y fin de campaña | PARTIAL |
| Aceptación humana | PENDING | Checklist preparado, sin decisión humana | PENDING |
| Tests de simulación | 703 PASS, 22 omitidas | V17 final: 703 PASS/22 skip; gameplay opt-in y benchmark limitado PASS | PASS en alcance probado |
| Tests web | 511 PASS, 4 omitidas | V17 final: 511 PASS/4 skip; los cuatro opt-in full-world PASS | PASS en alcance probado |
| Lint y build | PASS | Lint, typecheck, arquitectura, build, binarios y referencias runtime PASS | PASS |

## Decisión del gate

**CONDITIONAL GO para seguir desarrollando; NO GO para release.** El guard de derechos verificables de recursos públicos falla, la aceptación visual humana sigue PENDING y la alternancia 2.5D/World3D retiene memoria y presenta pausas reproducidas. La competitividad sigue condicionada por el guion de campaña, no por una regla económica defectuosa demostrada. World3D conserva su carácter experimental y 2.5D sigue por defecto.

## Verificaciones ejecutadas

- `pnpm lint`, `pnpm typecheck`, `pnpm test:architecture`, `pnpm build`, `pnpm art:binaries:check`, `pnpm art:runtime-references:check`: **PASS**. `pnpm art:licenses:check`: **FAIL esperado** con seis errores en dos atlas y el kit ilustrado. Logs bajo `artifacts/qa-playtest/wp4-15-v17/final-checks/`.
- `pnpm --filter @landlord/shared test`: **81 PASS**. Web: **511 PASS/4 skip**; simulación: **703 PASS/22 skip**. Opt-in web full-world: **4 PASS**. `pnpm gameplay:acceptance`: **1 PASS** después de alinear el arnés con huellas legales, cuadrillas, variante de sede, ocupación automática y catálogo actual. El PASS no acredita contratación manual.
- Snapshot/canonical focal (`snapshot.test.ts`, `snapshot-integrity.test.ts`, `canonical-state.test.ts`): **24 PASS**. `BENCHMARK_SEEDS=1 BENCHMARK_REPETITIONS=1 pnpm benchmark`: **6 PASS**, 20.000 ticks medidos, tick p95 0,695 ms y p99 2,505 ms; sólo una seed/repetición, sin gate de rendimiento por máquina.
- E2E sobre el juego real: préstamo, seguro/mantenimiento, producción pausada/reanudada e importación SnapshotV3: **PASS**. Traslado multidistrito: primer intento **FAIL** por esperar un estado de texto efímero; el arnés pasó a esperar la proyección autoritativa y la repetición terminó **PASS**, con traslado, ETA, llegada, obra y dos save/load. `pnpm smoke:vd-ux`: **27 pasos PASS**, cero errores de página; las capturas generadas se conservaron en evidencia local y se restauraron los goldens previamente limpios.
- World3D headed: **2 × 50 ciclos PASS**, cero errores de página/red, selección persistente y par pausado comparable. Soaks headed: 2.5D continuo, World3D continuo, alternancia de 30 min y traza aislada de 5,21 min descritos en V17.2. La alternancia sigue CONDITIONAL por memoria y pausas.

## Pendientes que impiden promoción

Obtener y vincular términos de uso comercial y redistribución por recurso público; resolver y perfilar la retención del renderer al volver a 2.5D; completar escenas visuales ausentes y la aceptación humana; evaluar una estrategia competitiva manual real. El timeout histórico de selección no reapareció en 100 ciclos, pero su causa no se conoce. No se hizo push ni merge.
