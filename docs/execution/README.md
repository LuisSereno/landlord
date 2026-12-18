# Plan maestro de ejecución

Fecha base: 2026-10-20.

Este directorio convierte la visión, la arquitectura y el roadmap de Landlord en un plan ejecutable por incrementos pequeños. No sustituye a `docs/` ni a `ai-context/`: los complementa con orden de trabajo, dependencias, entregables y criterios de aceptación.

## Objetivo operativo

Construir y validar, en este orden:

1. una base técnica determinista y desacoplada;
2. un prototipo jugable del bucle inmobiliario;
3. un vertical slice representativo;
4. una alpha sistémica;
5. una beta estabilizada y un lanzamiento mantenible;
6. sólo después, si los datos lo justifican, perspectivas jugables adicionales.

La cadena de valor que debe mantenerse visible es:

`comprar terreno -> producir -> construir -> ocupar -> generar caja -> competir -> asumir riesgos -> reaccionar a una decisión política`

## Orden de lectura y ejecución

| Orden | Documento | Resultado |
|---:|---|---|
| 0 | [00-modelo-de-ejecucion.md](00-modelo-de-ejecucion.md) | Reglas de gobierno, calidad y uso de agentes |
| 1 | [01-fase-0-preparacion.md](01-fase-0-preparacion.md) | Backlog listo y decisiones mínimas para empezar |
| 2 | [02-fase-1-gate-1.md](02-fase-1-gate-1.md) | Viabilidad técnica demostrada |
| 3 | [03-fase-2-gate-2.md](03-fase-2-gate-2.md) | Viabilidad del producto demostrada |
| 4 | [04-fase-3-vertical-slice.md](04-fase-3-vertical-slice.md) | Experiencia representativa y evaluable |
| 5 | [05-fase-4-alpha-sistemica.md](05-fase-4-alpha-sistemica.md) | Sistemas urbanos conectados a escala |
| 6 | [06-fases-5-y-6-beta-lanzamiento.md](06-fases-5-y-6-beta-lanzamiento.md) | Producto estabilizado y operable |
| 7 | [07-expansiones-futuras.md](07-expansiones-futuras.md) | Opciones posteriores sin comprometer alcance actual |
| Apoyo | [PLANTILLA-TAREA-LUNA.md](PLANTILLA-TAREA-LUNA.md) | Contrato de una tarea pequeña para Luna |
| Apoyo | [SECUENCIA-LUNA.md](SECUENCIA-LUNA.md) | Orden de colas y reglas para usar el nivel mínimo seguro |
| Apoyo | [MATRIZ-TRAZABILIDAD.md](MATRIZ-TRAZABILIDAD.md) | Relación entre gates, capacidades y evidencia |
| Evidencia | [phase-1/benchmark-baseline-2026-10-20.md](phase-1/benchmark-baseline-2026-10-20.md) | Baseline headless y smoke de navegador de WP1.14 |
| Evidencia | [phase-1/soak-baseline-2026-10-20.md](phase-1/soak-baseline-2026-10-20.md) | Soak headless y procedimiento de soak navegador de WP1.15 |
| Acta | [phase-1/gate-1-review-2026-10-20.md](phase-1/gate-1-review-2026-10-20.md) | Auditoría y decisión REWORK de Gate 1 |
| Acta | [phase-2/gate-2-review-2026-10-23.md](phase-2/gate-2-review-2026-10-23.md) | Revisión de Gate 2; WP2.14 queda cerrado por su informe de cierre |
| Acta | [phase-4/wp-gameplay-stability/00-baseline.md](phase-4/wp-gameplay-stability/00-baseline.md) | FASE 00: baseline técnico de simulación, Worker/UI y suite (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/01-baseline-failures.md](phase-4/wp-gameplay-stability/01-baseline-failures.md) | FASE 01: clasificación inicial y corrección de expectativa obsoleta tras D-110 (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/02-browser-observability.md](phase-4/wp-gameplay-stability/02-browser-observability.md) | FASE 02: instrumentación de partida real y muestreo 1×/4×/8× (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/03-worker-backpressure.md](phase-4/wp-gameplay-stability/03-worker-backpressure.md) | FASE 03: coalescencia acotada, preservación de respuestas y cancelación al destruir el cliente (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/04-effective-speed.md](phase-4/wp-gameplay-stability/04-effective-speed.md) | FASE 04: velocidad efectiva, equivalencia de ticks y demora del scheduler (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/05-runtime-feedback.md](phase-4/wp-gameplay-stability/05-runtime-feedback.md) | FASE 05: velocidad observada y feedback de comandos en ejecución/pausa (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/06-canonical-valuation.md](phase-4/wp-gameplay-stability/06-canonical-valuation.md) | FASE 06: política de patrimonio común para finanzas y campaña (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/07-campaign-result.md](phase-4/wp-gameplay-stability/07-campaign-result.md) | FASE 07: presentación del marcador, continuación y duración estimada (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/08-rival-vacancy-diagnosis.md](phase-4/wp-gameplay-stability/08-rival-vacancy-diagnosis.md) | FASE 08: causas deterministas de vacancia y límite de la selección actual (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/09-rival-tenant-selection.md](phase-4/wp-gameplay-stability/09-rival-tenant-selection.md) | FASE 09: emparejamiento legal y determinista de inquilinos y edificios rivales (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/10-rival-economic-adaptation.md](phase-4/wp-gameplay-stability/10-rival-economic-adaptation.md) | FASE 10: liquidación acotada de suelo ocioso bajo vacancia persistente (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/11-playable-balance.md](phase-4/wp-gameplay-stability/11-playable-balance.md) | FASE 11: matriz de 96 campañas, estrategias de jugador y perfiles rivales (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/12-browser-playtest.md](phase-4/wp-gameplay-stability/12-browser-playtest.md) | FASE 12: partida de UI real, save/load, producto, soak y marcador de 24 meses (2026-12-12) |
| Acta | [phase-4/wp-gameplay-stability/13-gate-decision.md](phase-4/wp-gameplay-stability/13-gate-decision.md) | FASE 13: consolidación técnica, balance, navegador y decisión CONDITIONAL GO (2026-12-12) |
| Acta | [phase-4/wp4-15-v16/00-baseline.md](phase-4/wp4-15-v16/00-baseline.md) | WP4.15-V16.0: baseline reproducible y auditoría inicial de contratos (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/01a-transfer-audit.md](phase-4/wp4-15-v16/01a-transfer-audit.md) | WP4.15-V16.1A: auditoría de dominio, Worker, proyección y UI de traslados (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/01b-transfer-domain.md](phase-4/wp4-15-v16/01b-transfer-domain.md) | WP4.15-V16.1B: disponibilidad y rechazo atómico de cuadrillas no libres (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/01c-transfer-ui.md](phase-4/wp4-15-v16/01c-transfer-ui.md) | WP4.15-V16.1C: comando Worker, proyección privada y gestión de cuadrillas en Cartera (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/01d-transfer-e2e.md](phase-4/wp4-15-v16/01d-transfer-e2e.md) | WP4.15-V16.1D: traslado, construcción y save/load en ciudad de nueve distritos (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/02a-loans-e2e.md](phase-4/wp4-15-v16/02a-loans-e2e.md) | WP4.15-V16.2A: garantía, préstamo, contabilidad, snapshot y primera cuota desde UI (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/02b-insurance-maintenance.md](phase-4/wp4-15-v16/02b-insurance-maintenance.md) | WP4.15-V16.2B: calendario de primas, mantenimiento diferido y reparación por técnico desde UI (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/02c-production-e2e.md](phase-4/wp4-15-v16/02c-production-e2e.md) | WP4.15-V16.2C: ciclo industrial, pausa/reanudación y persistencia desde UI (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/02d-export-import-e2e.md](phase-4/wp4-15-v16/02d-export-import-e2e.md) | WP4.15-V16.2D: SnapshotV3 exportado/importado y continuidad de producción desde UI (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/02-economic-gate.md](phase-4/wp4-15-v16/02-economic-gate.md) | WP4.15-V16.2E: matriz integrada de préstamos, seguros, producción y persistencia (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/03-competitive-balance.md](phase-4/wp4-15-v16/03-competitive-balance.md) | WP4.15-V16.3: campañas de 24 meses en ciudades de 1/3/9 distritos, con balance condicional (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/04-renderer-stability.md](phase-4/wp4-15-v16/04-renderer-stability.md) | WP4.15-V16.4: soak headed de 30/60 min, 119 alternancias y memoria condicional (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/05-human-acceptance.md](phase-4/wp4-15-v16/05-human-acceptance.md) | WP4.15-V16.5: paquete V.d listo para revisión, capturas incompletas y evaluación humana pendiente (2026-12-13) |
| Acta | [phase-4/wp4-15-v16/06-final-gate.md](phase-4/wp4-15-v16/06-final-gate.md) | WP4.15-V16.6: gameplay CONDITIONAL, World3D experimental y distribución BLOCKED por licencias (2026-12-13) |
| Acta | [phase-4/wp4-15-v17/00-baseline.md](phase-4/wp4-15-v17/00-baseline.md) | WP4.15-V17.0: baseline técnica actual y árbol Git preservado (2026-12-13) |
| Acta | [phase-4/wp4-15-v17/01-competitive-balance.md](phase-4/wp4-15-v17/01-competitive-balance.md) | WP4.15-V17.1: auditoría de la brecha 3/36 y datos estructurados (2026-12-13) |
| Acta | [phase-4/wp4-15-v17/02-memory-and-frame-stalls.md](phase-4/wp4-15-v17/02-memory-and-frame-stalls.md) | WP4.15-V17.2: memoria Chromium y pausas de alternancia (2026-12-14) |
| Acta | [phase-4/wp4-15-v17/03-license-provenance.md](phase-4/wp4-15-v17/03-license-provenance.md) | WP4.15-V17.3: guard ampliado y derechos de UI pendientes (2026-12-13) |
| Acta | [phase-4/wp4-15-v17/04-world3d-selection-stability.md](phase-4/wp4-15-v17/04-world3d-selection-stability.md) | WP4.15-V17.4: selección y 100 ciclos headed (2026-12-14) |
| Acta | [phase-4/wp4-15-v17/05-visual-acceptance.md](phase-4/wp4-15-v17/05-visual-acceptance.md) | WP4.15-V17.5: inventario visual parcial y decisión humana PENDING (2026-12-13) |
| Acta | [phase-4/wp4-15-v17/06-test-coverage.md](phase-4/wp4-15-v17/06-test-coverage.md) | WP4.15-V17.6: omisiones y opt-in ejecutados (2026-12-14) |
| Acta | [phase-4/wp4-15-v17/07-final-gate.md](phase-4/wp4-15-v17/07-final-gate.md) | WP4.15-V17.7: decisión final de producto y release (2026-12-14) |
| Acta | [phase-4/wp4-15-v18/00-scope.md](phase-4/wp4-15-v18/00-scope.md) | WP4.15-V18: alcance, bloqueos y estado de los paquetes (2026-12-14) |
| Acta | [phase-4/wp4-15-v18/01-causal-diagnosis.md](phase-4/wp4-15-v18/01-causal-diagnosis.md) | WP4.15-V18.1: diagnóstico de lifecycle y atribución de pausas a `dress()` (2026-12-14) |
| Acta | [phase-4/wp4-15-v18/02-ground-cache-and-speed.md](phase-4/wp4-15-v18/02-ground-cache-and-speed.md) | WP4.15-V18.2: caché de suelo, paridad visual y velocidad real 1×/4× (2026-12-14) |
| Acta | [phase-4/wp4-15-v18/03-final-gate.md](phase-4/wp4-15-v18/03-final-gate.md) | WP4.15-V18.5: cierre técnico V14–V18 y condiciones de distribución (2026-12-14) |
| Runbook | [../art/WP2-14-CODEX-RUNBOOK.md](../art/WP2-14-CODEX-RUNBOOK.md) | Secuencia operativa de WP2.14 con checkpoints High/Extra High |
| Evidencia | [phase-3/wp3-2-implementation-2026-10-23.md](phase-3/wp3-2-implementation-2026-10-23.md) | Producción física localizada y aptitud del terreno |
| Evidencia | [phase-3/wp3-3-financial-projection-2026-10-23.md](phase-3/wp3-3-financial-projection-2026-10-23.md) | Baseline de posición financiera y previsión de caja |
| Evidencia | [phase-3/wp3-4-banking-debt-2026-10-23.md](phase-3/wp3-4-banking-debt-2026-10-23.md) | Banco independiente, deuda, amortización, mora y persistencia |
| Evidencia | [phase-3/wp3-5-taxation-2026-10-23.md](phase-3/wp3-5-taxation-2026-10-23.md) | Tasas de transmisión y propiedad, exenciones y liquidación |
| Evidencia | [phase-3/wp3-6-maintenance-2026-10-23.md](phase-3/wp3-6-maintenance-2026-10-23.md) | Mantenimiento automático, deterioro, política y backlog |
| Evidencia | [phase-3/wp3-7-insurance-2026-10-23.md](phase-3/wp3-7-insurance-2026-10-23.md) | Aseguradora, coberturas, primas, claims y exclusiones |
| Evidencia | [phase-3/wp3-8-zoning-permits-2026-10-23.md](phase-3/wp3-8-zoning-permits-2026-10-23.md) | Zoning, usos permitidos, permisos y caducidad |
| Evidencia | [phase-3/wp3-9-auctions-insolvency-2026-10-23.md](phase-3/wp3-9-auctions-insolvency-2026-10-23.md) | Subastas, refinanciación, ejecución e insolvencia inicial |
| Evidencia | [phase-3/wp3-10-rival-financial-ai-2026-10-23.md](phase-3/wp3-10-rival-financial-ai-2026-10-23.md) | IA rival financiera, reserva de liquidez, recuperación y persistencia |
| Evidencia | [phase-3/wp3-11-municipal-policy-2026-10-23.md](phase-3/wp3-11-municipal-policy-2026-10-23.md) | Catálogo municipal, trade-offs, lobby, retirada y efectos económicos |
| Evidencia | [phase-3/wp3-12-automation-ux-2026-10-23.md](phase-3/wp3-12-automation-ux-2026-10-23.md) | Rutina de cartera, excepciones, comparador y overlays operativos |
| Evidencia | [phase-3/wp3-13-art-audio-performance-2026-10-23.md](phase-3/wp3-13-art-audio-performance-2026-10-23.md) | Art Lab, renders, audio procedural, provenance y métricas representativas |
| Evidencia | [phase-3/wp3-14-persistence-observability-2026-10-23.md](phase-3/wp3-14-persistence-observability-2026-10-23.md) | Saves phase3-dev, autosave local, corrupción y observabilidad |
| Evidencia | [phase-3/wp3-15-validation-2026-10-23.md](phase-3/wp3-15-validation-2026-10-23.md) | Suite, smoke, benchmark, soak y decisión condicional del slice |

## Estado de las fases

| Fase | Estado al crear este plan | Regla de inicio |
|---|---|---|
| Fase 0 | DONE — cerrada 2026-10-20 | Acta en `phase-0/PHASE-0-CLOSURE.md` |
| Fase 1 / Gate 1 | REWORK — acta 2026-10-20 | Cerrar G1-RW-01..03 antes de aprobar |
| Fase 2 / Gate 2 | GO — WP2.14 cerrado 2026-10-23 | Baseline `graphic_civic`; WP3.13 habilitado |
| Fase 3 / Vertical slice | DONE — cierre 2026-10-23; WP3.2 a WP3.15 cerrados | Decisión `GO CONTROLLED ALPHA`; la siguiente fase es Alpha sistémica |
| Fase 4 / Alpha | No iniciada | Requiere vertical slice validado |
| Fases 5-6 | No iniciadas | Requieren alcance comercial aprobado |
| Fases 7-8 | Futuras, no comprometidas | Requieren validación explícita del producto base |

## Cómo usar este plan

1. Seleccionar únicamente trabajo del gate activo.
2. Convertir un paquete `WP-*` en tareas `TASK-*` usando la plantilla.
3. Limitar cada tarea a un resultado verificable y a una superficie pequeña del repositorio.
4. Ejecutar primero tareas sin dependencias pendientes.
5. Integrar sólo con checks verdes y evidencia adjunta.
6. Actualizar el estado del paquete y los documentos afectados.
7. Celebrar la revisión del gate; no comenzar el siguiente por inercia.

## Convención de estados

- `TODO`: definido pero no iniciado.
- `READY`: dependencias satisfechas y criterios claros.
- `IN_PROGRESS`: una persona o agente es responsable.
- `BLOCKED`: existe un impedimento identificado.
- `REVIEW`: implementación terminada, pendiente de revisión o evidencia.
- `DONE`: cumple Definition of Done.
- `DEFERRED`: retirado del gate sin declararlo completado.

## Regla de alcance

La presencia de una tarea en fases futuras no autoriza su implementación anticipada. Gate 1 sólo valida tecnología; Gate 2 sólo valida el bucle de producto. Life simulation, perspectivas política/criminal/ciudadana jugables, multijugador y LLM permanecen fuera de alcance hasta una decisión posterior explícita.
