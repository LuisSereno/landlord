# WP4.15-V17.7 — gate final de producto

**Fecha:** 2026-12-13. **Estado:** EN CURSO. Esta acta sólo puede cerrarse tras los ensayos V17 y las decisiones humanas pendientes.

## Matriz de decisión

| Área | Baseline V16 | Evidencia V17 actual | Estado actual |
|---|---|---|---|
| Competitividad | 3/36 con mayor patrimonio jugador | Matriz de 36 casos auditada; estrategia manual sin asignación de inquilinos en el arnés | CONDITIONAL |
| Economía determinista | PASS | Suite focal de balance/canonical: 22 PASS, 3 opt-in omitidos | PASS en alcance probado |
| Memoria Chromium | 340→1.829 MiB | Ensayo comparativo headed en ejecución; informe pendiente | PENDING |
| Pausas máximas | >1,5 s | Ensayo comparativo en ejecución; atribución causal pendiente | PENDING |
| World3D selección | Timeout intermitente | Harness instrumentado; repetición de 50 ciclos pendiente | CONDITIONAL |
| Alternancia de vistas | Funcional | Repetición headed pendiente | PENDING |
| Licencias públicas | `not_stated` | Guard falla en seis puntos verificables; declaración de revisión previa del responsable sin términos por recurso | BLOCKED |
| Capturas V.d | Incompletas | 21 escenas inventariadas; nuevas capturas y par comparable pendientes | PARTIAL |
| Aceptación humana | PENDING | Checklist preparado, sin decisión humana | PENDING |
| Tests de simulación | 703 PASS, 22 omitidas | V17.0: 703 PASS, 22 omitidas | PASS en suite rápida |
| Tests web | 511 PASS, 4 omitidas | V17.0: 511 PASS, 4 omitidas | PASS en suite rápida |
| Lint y build | PASS | V17.0: PASS; repetir al cierre | PASS en baseline |

## Decisión provisional

**CONDITIONAL GO para seguir desarrollando; NO GO para release.** El bloqueo de derechos verificables en recursos públicos y la aceptación visual humana pendiente impiden autorizar distribución. La evidencia de balance, memoria y robustez aún debe completarse antes de elevar sus gates técnicos.

## Verificaciones finales pendientes

Repetir tras los cambios finales: lint, typecheck, arquitectura, build, shared, web, simulation, snapshot/canonical, smokes multiparcela/multidistrito/económico/World3D, guards de binarios/licencias, campañas y benchmarks ejecutables. Registrar aquí comandos, hashes y resultados sin reutilizar como finales los de V16 ni V17.0.
