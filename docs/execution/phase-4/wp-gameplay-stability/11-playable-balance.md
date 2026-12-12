# FASE 11 — Matriz de competitividad jugable

**Fecha:** 2026-12-12
**Estado:** PASS con alcance estadístico limitado.
**HEAD de entrada:** `a84ff0b` (FASE 10).
**Objetivo:** comparar estrategias de jugador, perfiles rivales y tamaños de ciudad sin modificar parámetros de balance.

## Diseño y reproducción

La prueba `balance-playable.test.ts` reutiliza la rutina determinista de campaña y el cálculo de patrimonio canónico de FASE 06. El caso matriz combina 4 seeds (`1–4`), 3 perfiles (1, 3 y 9 distritos), 2 perfiles rivales (`conservative`, `expansionist`) y 4 estrategias (`passive`, `maintained`, `delegated_deferred`, `delegated_balanced`): **96 campañas de seis meses**. Se repite una condición para comprobar igualdad byte a byte del resultado completo.

```sh
pnpm balance:competitiveness
```

La salida estructurada queda en [`artifacts/fase11-competitiveness-2026-12-12.json`](artifacts/fase11-competitiveness-2026-12-12.json), SHA-256 `74859fb137dbd991939926ec24dac2629ca6f4e6ce7f209a2ef6d21063432d85` (96 resultados). No se modificaron umbrales, rentas, precios ni duración de campaña para favorecer el resultado.

## Resultados

Promedios de los 24 resultados por política de jugador:

| Estrategia | Patrimonio | Caja | Ingresos por renta | Parcelas | Edificios | Unidades ocupadas | Deuda viva | Meses sin renta | Inactividad económica al cierre |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `passive` | 9.529 | 466 | 0 | 3 | 3 | 0 | 0 | 6 | 24/24 |
| `maintained` | 10.749 | 17 | 0 | 3 | 3 | 0 | 0 | 6 | 24/24 |
| `delegated_deferred` | 12.427 | 1.283 | 3.202 | 4 | 4 | 6 | 570 | 2 | 8/24 |
| `delegated_balanced` | 14.207 | 1.701 | 3.481 | 4 | 4 | 6 | 570 | 3 | 10/24 |

`delegated_balanced` obtuvo mayor patrimonio en los 24 emparejamientos. En este horizonte y configuración es una señal de posible estrategia dominante; no basta para una conclusión general de balance. `delegated_deferred` también genera renta, ocupa unidades y conserva patrimonio positivo, así que hay al menos dos rutinas económicamente activas en este corte. `passive` y `maintained` no generan renta ni ocupación en estas campañas; no se consideran alternativas competitivas demostradas.

El rival cerró con patrimonio medio 15.177, caja 2.372, ingresos de renta 3.628, unas 3 unidades ocupadas por edificio, deuda viva 563, cero impagos y 5 decisiones rechazadas por campaña. Las instalaciones productivas fueron cero en los 192 agentes observados: esta matriz mide actividad de cartera inmobiliaria, no competitividad productiva. La media de meses sin renta fue 1,8 para el rival y 3,5 para el jugador. Hubo 50 cierres rivales sin renta ni transacción económica en el último mes; se llama **inactividad económica al cierre**, no bloqueo probado de IA.

Los dos perfiles rivales dieron resultados distintos en 12 de 48 comparaciones emparejadas (25 %), principalmente en caja y en algunos patrimonios. No se observaron impagos ni violaciones de invariantes en las 96 campañas. Por tamaño, el perfil de un distrito concentró mayor ingreso rival medio (5.860) que los perfiles de tres (2.516) y nueve distritos (2.509); el tamaño de muestra no separa todavía efecto causal de seed, densidad y oferta de suelo.

## Evaluación y límites

- La matriz es determinista y cubre los tres perfiles de ciudad solicitados, las dos políticas rivales y cuatro rutinas de jugador.
- La valoración, liquidez, parcelas, edificios, ocupación/vacancia, rentas, deuda, impagos, instalaciones productivas, inactividad económica y decisiones rechazadas quedan en cada resultado.
- Señal a investigar: `delegated_balanced` vence las 24 comparaciones de patrimonio; `passive` y `maintained` no llegan a la ocupación. El resultado depende del harness de seis meses y no prueba una estrategia universal ni condiciones de campaña completa.
- El proxy de inactividad sólo detecta cero renta y ausencia de transacciones en el último mes. No prueba que la IA estuviese bloqueada ni sustituye el diagnóstico de decisiones de FASE 08.
- Todas las estrategias tuvieron cero instalaciones productivas; se requiere otro escenario con acceso/uso productivo antes de inferir sobre ese bucle.
- Recomendación separada de implementación: ampliar seeds y horizonte, añadir una rutina manual de construcción/ocupación de control y diseñar escenarios de producción. No se hizo autocorrección de balance en esta fase.

**Criterio:** PASS para dataset reproducible, comparación y señal cuantitativa del rival. La aceptación de varias estrategias plenamente competitivas y el balance global permanecen abiertos; no se eleva a aprobación de balance.
