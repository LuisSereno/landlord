# Índice operativo de contexto

## Empieza aquí

1. [`../AGENTS.md`](../AGENTS.md) — reglas, autoridad y carga progresiva.
2. [`CURRENT-STATE.md`](CURRENT-STATE.md) — base verificada, gate vigente, bloqueos y siguiente paquete.
3. [`CONTEXT-LIFECYCLE.md`](CONTEXT-LIFECYCLE.md) — significado de los estados y mantenimiento del contexto.

## Arquitectura y dominio — L1

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — límites entre simulación, Worker, proyección, React y Phaser.
- [`GAME-DOMAIN.md`](GAME-DOMAIN.md) — reglas y entidades del juego.
- [`PLAYER-MODEL.md`](PLAYER-MODEL.md) — identidad, persona, organizaciones, ownership y control.
- [`DECISIONS.md`](DECISIONS.md) — registro de decisiones vigentes e históricas; localizar la decisión y abrir su ADR en `docs/engineering/adr/`.
- [`ROADMAP.md`](ROADMAP.md) — secuencia de producto; verificar siempre contra `CURRENT-STATE.md`.

## Arte, UI y recursos — L1

- [`ART.md`](ART.md) — resumen operativo de la dirección visual y pipeline.
- [`SOURCE-MAP.md`](SOURCE-MAP.md) — procedencia y mapa de fuentes documentales.
- [`CONVENTIONS.md`](CONVENTIONS.md) — convenciones técnicas y editoriales.
- [`GLOSSARY.md`](GLOSSARY.md) — vocabulario compartido.
- [`../docs/art/README.md`](../docs/art/README.md) — documentación artística extensa.
- [`../docs/art/graphics-capabilities/README.md`](../docs/art/graphics-capabilities/README.md) — tecnologías gráficas, evidencia y decisiones.

## Riesgos y trabajo pendiente — L1

- [`KNOWN-GAPS.md`](KNOWN-GAPS.md) — huecos vigentes y condiciones de cierre.
- [`../docs/planning/05-risk-register.md`](../docs/planning/05-risk-register.md) — registro de riesgos de planificación.
- [`../docs/planning/06-gates-and-mvp.md`](../docs/planning/06-gates-and-mvp.md) — definición extensa de gates.

## Proceso de trabajo — L1

- [`AGENT-WORKFLOW.md`](AGENT-WORKFLOW.md) — preparación, ejecución, validación y handoff.
- [`CONTEXT-LIFECYCLE.md`](CONTEXT-LIFECYCLE.md) — presente, historia, decisiones, ramas y estados.
- [`../scripts/check-ai-context.mjs`](../scripts/check-ai-context.mjs) — comprobación automática del contexto L0.
- [`../docs/INDEX.md`](../docs/INDEX.md) — índice maestro de documentación extensa.

## Historia y evidencia — L2

- [`PROJECT-STATE.md`](PROJECT-STATE.md) — cronología detallada; no es lectura inicial.
- [`snapshots/`](snapshots/) — cortes fechados de auditorías e integraciones.
- [`../docs/execution/`](../docs/execution/) — actas, resultados, límites y handoffs por fase.
- [`../docs/execution/phase-4/wp4-15-v18/03-final-gate.md`](../docs/execution/phase-4/wp4-15-v18/03-final-gate.md) — gate técnico V14–V18.
- [`../docs/execution/phase-4/repository-consolidation-2026-12-29.md`](../docs/execution/phase-4/repository-consolidation-2026-12-29.md) — integración y auditoría de ramas.

## Regla de navegación

No leer todos los documentos por defecto. Empieza por L0, identifica el bounded context afectado, abre el conjunto mínimo L1 y usa L2 sólo para verificar historia o evidencia.
