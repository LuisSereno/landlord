# WP4.15-V18 — alcance y estado

**Fecha:** 2026-12-14. **Estado:** CICLO TÉCNICO CERRADO CON LÍMITES; distribución bloqueada. **Gate:** CONDITIONAL GO para desarrollo; NO GO para release.

V18 resuelve los bloqueos de estabilidad y distribución que quedaron abiertos en V17. Mantiene el trabajo acotado: no incorpora funcionalidades, no amplía World3D a otros barrios y no cambia economía. 2.5D sigue como renderizador predeterminado; World3D sigue siendo un piloto experimental.

## Paquetes y estado

| Paquete | Estado | Resultado o condición de cierre |
|---|---|---|
| V18.1 Diagnóstico causal de memoria | CERRADO | El ciclo de vida Phaser se libera tras GC explícita; la PSS se estabiliza tras el calentamiento en la corrida medida. Se localizó la pausa de retorno a 2.5D en el pintado `dress()` del suelo. Ver [diagnóstico](01-causal-diagnosis.md). |
| V18.2 Retorno a 2.5D | PASS en el escenario medido | Una caché acotada reutiliza el suelo en montajes frescos. Hash RGBA exacto, reducción medible de latencia y alternancia 1×/4×. Ver [V18.2](02-ground-cache-and-speed.md). La PSS alta conserva sus límites. |
| V18.3 Procedencia y licencias | BLOQUEADO | `pnpm art:licenses:check` conserva seis errores en tres conjuntos públicos; faltan declaraciones y trazabilidad específicas por recurso. |
| V18.4 Aceptación y balance | PARCIAL | Nuevas capturas de cuatro familias y par día/noche; juicio visual humano V.d pendiente. El resultado competitivo V17.1 sigue condicionado: 3/36, con límites del guion pasivo/delegado. |
| V18.5 Gate de candidata | CERRADO CON LÍMITES | Cierre técnico del ciclo con límites explícitos; distribución pública NO GO por V18.3 y aceptación humana pendiente. Ver [gate final](03-final-gate.md). |

## Verificación de V18.3

`pnpm art:licenses:check` volvió a fallar el 2026-12-14: tres bundles, dos manifests públicos de UI y seis errores.

- `landlord-characters/manifest.json:ui_character_sheet_landlord`: `not_stated` y falta evidencia de redistribución.
- `landlord-sections/manifest.json:ui_section_pictograms_landlord`: `not_stated` y falta evidencia de redistribución.
- `landlord-illustrated/v1/provenance.json`: falta licencia acreditada y evidencia de redistribución.

El responsable ya había indicado que revisó las licencias. Esa declaración se registra, pero no identifica términos comerciales y de redistribución por estos recursos; no permite que el guard pase ni que la procedencia quede auditable.

## Límites de trabajo

- No promocionar World3D ni cambiar el render predeterminado.
- No alterar reglas de economía para ajustar el resultado 3/36 sin campañas representativas y evidencia de desequilibrio.
- No afirmar ausencia general de fugas a partir de una sola corrida ni inferir VRAM desde PSS.
- No cerrar licencias con un valor inventado: la declaración del responsable de haberlas revisado se conserva como contexto, pero el guard no tiene aún evidencia de términos por recurso.
- En este cierre no hacer push ni merge. Al iniciar V18, `wip/organization-headquarters` estaba en `d5a166d`; al iniciar V18.2 el repositorio ya estaba limpio en `492ea14` y sincronizado con `origin/wip/organization-headquarters` por el commit externo `se sube todo`. No se atribuye ese push a V18.2.

## Siguiente paso

La repetición final a 1×, las capturas disponibles y los bloqueos separados de derechos y aceptación humana constan en V18.5. Mantener el trabajo posterior orientado a calidad del juego, arte y experiencia, sin abrir otra fase general de hardening.
