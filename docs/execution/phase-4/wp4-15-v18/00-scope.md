# WP4.15-V18 — alcance y estado

**Fecha:** 2026-12-14. **Estado:** EN CURSO. **Gate heredado:** CONDITIONAL GO para desarrollo; NO GO para release.

V18 resuelve los bloqueos de estabilidad y distribución que quedaron abiertos en V17. Mantiene el trabajo acotado: no incorpora funcionalidades, no amplía World3D a otros barrios y no cambia economía. 2.5D sigue como renderizador predeterminado; World3D sigue siendo un piloto experimental.

## Paquetes y estado

| Paquete | Estado | Resultado o condición de cierre |
|---|---|---|
| V18.1 Diagnóstico causal de memoria | CERRADO | El ciclo de vida Phaser se libera tras GC explícita; la PSS se estabiliza tras el calentamiento en la corrida medida. Se localizó la pausa de retorno a 2.5D en el pintado `dress()` del suelo. Ver [diagnóstico](01-causal-diagnosis.md). |
| V18.2 Corrección de memoria y pausas | PENDIENTE | Optimizar sólo la fase probada, conservar determinismo y exigir paridad visual antes/después más medición repetida. No se ha modificado el renderer. |
| V18.3 Procedencia y licencias | BLOQUEADO | `pnpm art:licenses:check` conserva seis errores en tres conjuntos públicos; faltan declaraciones y trazabilidad específicas por recurso. |
| V18.4 Aceptación y balance | PENDIENTE | Revisión visual humana V.d pendiente. El resultado competitivo V17.1 sigue condicionado: 3/36, con límites del guion pasivo/delegado. |
| V18.5 Gate de candidata | NO INICIADO | Requiere resolver o acotar V18.2, V18.3 y V18.4 por separado. |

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
- No hacer push ni merge. Al iniciar V18, `wip/organization-headquarters` estaba en `d5a166d`; se preservan los dos JPG de `docs/art/golden/vd-h1/` y `firebase-debug.log`, que ya estaban modificados.

## Siguiente paso

V18.2 debe reducir el bloqueo de `dress()` con una implementación de alcance mínimo. Debe comparar captura/hash visual y latencia de retorno bajo el mismo escenario; si no puede demostrar paridad y mejora, se mantiene el render sin optimización y el gate continúa condicional.
