# AI Context Wiki

`ai-context/` es la memoria operativa versionada de Landlord. No sustituye a `docs/`: reduce el coste de entrada, señala el estado vigente y dirige al documento canónico adecuado.

## Jerarquía de autoridad

1. Código, tests, schemas y manifests del commit revisado.
2. Configuración y recursos realmente cargados.
3. `CURRENT-STATE.md` para el presente coordinado.
4. `DECISIONS.md` y los ADR aplicables.
5. Documentación extensa y expedientes versionados.
6. Snapshots históricos, chats y resúmenes externos.

Una descripción no demuestra implementación. Un commit integrado no demuestra release. Una prueba técnica no equivale a aprobación visual, balance jugable o derecho de distribución.

## Inicio normal — L0

Leer:

1. `/AGENTS.md`;
2. `CURRENT-STATE.md`.

Es suficiente para conocer base, gate, límites y siguiente paquete. No se debe cargar automáticamente `PROJECT-STATE.md` ni toda la carpeta `docs/execution/`.

## Contexto bajo demanda — L1

Usar `INDEX.md` como mapa y abrir sólo lo necesario:

- arquitectura: `ARCHITECTURE.md`;
- decisiones: `DECISIONS.md` y ADR enlazado;
- dominio: `GAME-DOMAIN.md` y `PLAYER-MODEL.md`;
- arte: `ART.md` y documentos bajo `docs/art/`;
- trabajo pendiente: `KNOWN-GAPS.md`;
- convenciones: `CONVENTIONS.md` y `GLOSSARY.md`;
- proceso: `AGENT-WORKFLOW.md` y `CONTEXT-LIFECYCLE.md`;
- documentación extensa: `docs/INDEX.md`.

## Historia y evidencia — L2

Abrir sólo para auditoría, reconstrucción o comparación:

- `PROJECT-STATE.md`;
- `snapshots/`;
- `docs/execution/`;
- informes, capturas, benchmarks y artefactos históricos.

La historia explica cómo se llegó al presente, pero no puede sustituir una verificación del HEAD y del runtime actual.

## Estado resumido

Landlord es un juego web de estrategia económica y urbana con simulación TypeScript determinista, Worker, React y Phaser. La ciudad multidistrito 3×3, el tejido urbano, el core loop, los mercados distritales y el renderer 2.5D están integrados en `develop`. World3D continúa experimental.

El ciclo técnico V14–V18 está cerrado con `CONDITIONAL GO` para desarrollo interno y `NO GO` para distribución. Los bloqueos principales son derechos de redistribución, aceptación humana de arte y juego, medición representativa de memoria/VRAM y evidencia competitiva jugada.

## Responsabilidad de cada documento

- `CURRENT-STATE.md`: presente compacto y siguiente paquete.
- `INDEX.md`: navegación, no narrativa histórica.
- `DECISIONS.md`: registro de decisiones; no se reescribe para aparentar actualidad.
- `KNOWN-GAPS.md`: huecos vigentes, no fases ya cerradas.
- `PROJECT-STATE.md`: cronología y evidencia acumulada.
- `snapshots/`: cortes fechados de auditorías o cambios de gate.
- `docs/`: especificaciones, ADR, actas y evidencia extensa.

## Mantenimiento

- Reescribir el presente en `CURRENT-STATE.md`; conservar el pasado en historia y snapshots.
- Distinguir siempre: propuesto, implementado, integrado, validado técnicamente, aceptado por humano, release y distribuido.
- No duplicar entradas para el mismo gate o defecto.
- Ejecutar `node scripts/check-ai-context.mjs` después de cambios en esta carpeta.
