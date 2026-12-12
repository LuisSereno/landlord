# FASE 07 — Resultado y duración de campaña

Fecha: 2026-12-12
Estado: completada
HEAD inicial: `5785583` (cierre local de FASE 06)

## Alcance y evidencia

- `describeCampaign` cierra en `lengthMonths × GAME_MONTH_TICKS`, publica el marcador únicamente
  desde ese tick y calcula el veredicto con la valoración canónica de FASE 06. Antes del cierre,
  `score` y `verdict` son nulos; no se filtra la posición financiera rival.
- La pantalla presenta victoria, derrota y empate; la cabecera usa la duración configurada (24
  meses). Caja, patrimonio y deuda usan unidades monetarias; parcelas, edificios y unidades ocupadas
  son recuentos sin sufijo monetario.
- «Seguir jugando» llama al cierre de la pantalla sin detener ni cambiar la simulación. La opción
  de cierre vive en estado React (`campaignDismissed`): se restaura a visible al cargar o remontar
  una partida terminada. Este comportamiento permite volver a consultar el resultado; no hay una
  preferencia persistida que suprima la pantalla. No se añadió estado de guardado para ello.
- La partida terminada conserva la fecha de campaña (marcador del mes 24) aunque el reloj pueda
  seguir avanzando; el resultado es una foto al tick de cierre, no un marcador que se recalcula al
  continuar.

## Duración estimada

`GAME_MONTH_TICKS = 50 ticks/hora × 24 horas × 30 días = 36.000 ticks`; 24 meses son 864.000
ticks. Aplicando las tasas observadas por FASE 04, el tiempo real aproximado para llegar al cierre
es:

| Velocidad | Ticks/s observados | Tiempo para 24 meses |
|---:|---:|---:|
| 1× | 19,94 | 12 h 02 min |
| 4× | 79,81 | 3 h 00 min |
| 8× | 159,29 | 1 h 30 min |
| 16× | 318,01 | 45 min |

Es una estimación a partir de ventanas activas medidas en Chromium headless, no una promesa de
duración en cualquier equipo. Una duración alternativa más corta podría mejorar la terminación de
una sesión, pero queda como recomendación para decisión de producto: esta fase no altera los 24
meses.

## Verificación

- `pnpm exec vitest run --config vitest.config.ts apps/web/src/ui/campaign-result.test.tsx packages/simulation/src/campaign-close.test.ts` — 2 archivos, 8 pruebas PASS.
- `pnpm exec eslint apps/web/src/ui/hubs.tsx apps/web/src/ui/campaign-result.test.tsx` — PASS.
- `pnpm --filter @landlord/web typecheck` — PASS.
- Cobertura de UI: tres veredictos, formato diferenciado de importes/recuentos, mes 24, acción de
  continuar, no presentación mientras siga activa o falte el marcador.

## Resultado y límites

La duración sigue en 24 meses y la valoración del marcador es compartida con finanzas. La pantalla
se reabre al cargar una campaña ya terminada; queda explícito como comportamiento actual y podría
revisarse tras playtest, sin añadir persistencia de UI en esta fase. No se hizo aceptación visual
humana ni prueba end-to-end con el navegador en esta fase.

## Siguiente

FASE 08 construirá escenarios deterministas para explicar cada vacante rival y distinguir falta de
demanda, incompatibilidad, rechazo de comando y ausencia de decisión.
