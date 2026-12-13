# WP4.15-V15.5 — Playtest integral y preparación de aceptación V.d

Fecha: 2026-12-13
Estado: **CONDITIONAL — campaña automatizada de un barrio PASS; cobertura integral incompleta**
HEAD probado: `be4291c37f6887d2bd36512ead58461ff44f4faa`

## Alcance y resultados

Se ejecutó `scripts/fase12-browser-playtest.mjs` con Chromium y la UI real, seed 1, rival expansivo y
ciudad `ciudad_del_umbral_barrio_v1`. La campaña de 24 meses completó los 22 pasos, mostró el
marcador y permitió continuar. El informe indica cero errores de página y cero solicitudes fallidas
después del arranque; el preview registró dos reintentos iniciales de conexión. El árbol de procesos
no publica muestras de heap; la campaña sí registró el heap JavaScript entre
239 y 386 MB. Duró 2.639 s, avanzó de tick 23.683 a 870.323 y alcanzó el objetivo de tick 864.000.

Evidencia automatizada: `artifacts/qa-playtest/wp4-15-v15/05-playtest-single-district/playtest.json`
(SHA-256 `d1a0515f3a7ce65ead5c8a8cfa3aaa9b279a2e2a90f2ef8c68c32c0edd7f5c24`, local e ignorada por
Git). Se guardaron capturas por paso junto al informe. La ejecución de nueve distritos se conserva
en `artifacts/qa-playtest/wp4-15-v15/05-playtest/playtest.json` (SHA-256
`5ce34bd61f0af5cd7aa6045255a27af1ba62764cc09e03a38e214ace103262bc`): pasó compra, construcción y
ocupación inicial, pero no pudo asignar la cuadrilla a una planta en otro distrito.

## Cobertura comprobada

| Flujo | Resultado | Evidencia/límite |
| --- | --- | --- |
| Inicio, selección y compra individual | PASS | Paso 1–4, seed 1. |
| Construcción y asignación de cuadrilla | PASS | Vivienda y planta de cemento en un distrito. |
| Ensamblado multiparcela | PASS | Compra y colocación de la planta usando el flujo real de UI. |
| Ocupación por inquilino | PASS | Tenant compatible asignado desde UI. |
| Producción | PARCIAL | La instalación se terminó; no se probó pausa/reanudación de producción. |
| Préstamo y garantía | NO VERIFICADO | No existe paso en este recorrido. |
| Seguro y mantenimiento | NO VERIFICADO | No existe paso en este recorrido. |
| Ordenanza e interacción rival | PASS ACOTADO | Ordenanza inspeccionada y cartera rival visible; no se forzó una interacción económica controlada. |
| Cambio de distrito | NO APLICABLE | El escenario PASS usa un distrito. La campaña de nueve distritos falló al asignar cuadrilla en otro distrito. |
| Velocidad, pausa y comandos pendientes | PARCIAL | Pausa/reanudación y 16× comprobados; no se aisló ejecución de comandos pendientes. |
| Guardado/restauración | PASS | IndexedDB, caja, inventario e ID de edificio cotejados; reloj reanudado 40 ticks. |
| Exportación/importación | NO VERIFICADO | No se ejercitó. |
| Cierre y continuación | PASS | Campaña de 24 meses, marcador visible y HUD interactivo al continuar. |

La captura de memoria de la campaña varió 239–386 MB. Es una medición de heap JS del Chromium de
prueba; no representa RSS/PSS ni memoria GPU.

## Hallazgo reproducible en nueve distritos

El escenario `ciudad_del_umbral_v1` compra y construye en un distrito y luego cambia al industrial.
La obra de la planta se crea, pero las cuadrillas disponibles permanecen en la sede/distrito de
origen. La asignación es correctamente rechazada con el mensaje de que la cuadrilla debe trasladarse
al distrito del objetivo. La UI no ofrece la acción de trasladar cuadrilla. El informe termina en el
paso “planta de cemento iniciada desde el catálogo y cuadrilla asignada”; no hay errores de página ni
solicitudes fallidas. El artefacto conserva la pantalla de fallo.

Esto bloquea completar ese recorrido de varios distritos. No se implementó traslado de cuadrilla como
parte de V15.5; requiere un flujo explícito de UI y su verificación de dominio.

## Análisis competitivo, seed 1

Al cierre del mes 24, la pantalla informa:

| Métrica | Jugador | Rival expansivo |
| --- | ---: | ---: |
| Patrimonio | 14.381 u. | 43.241 u. |
| Caja | 1.166 u. | 3.400 u. |
| Parcelas | 3 | 32 |
| Edificios | 2 | 2 |
| Unidades ocupadas | 0 | 6 |
| Deuda | 0 u. | 600 u. |

Es una sola seed y una sola estrategia. El resultado demuestra actividad del rival y ocupación; no
permite concluir equilibrio, irracionalidad, recursos artificiales ni estrategia dominante. No se
cambió balance.

## Checklist para revisión humana V.d

- [ ] Legibilidad general de la ciudad y lectura del parcelario.
- [ ] Selección de parcelas y edificios, incluido el estado seleccionado.
- [ ] Compra individual y construcción multiparcela.
- [ ] Navegación y cambio de distrito en ciudad de nueve barrios.
- [ ] Comprensión del HUD, mensajes, caja, inventario y acciones.
- [ ] Claridad de selección/asignación/traslado de cuadrillas.
- [ ] Calidad visual diurna y nocturna en el mismo escenario.
- [ ] Competitividad percibida y lectura del marcador.
- [ ] Resultado de campaña y continuación.
- [ ] Exportar/importar, garantías, seguro, mantenimiento y pausa productiva.

**V.d: `PENDING HUMAN ACCEPTANCE`.** El agente no ha realizado una revisión humana.

## Decisión y siguiente fase

V15.5 queda **CONDITIONAL**: el recorrido de un barrio y la campaña prolongada pasan, pero la
cobertura solicitada no es integral y el caso de nueve distritos no completa la producción por falta
de traslado de cuadrilla en UI. Se continúa el trabajo experimental V15.6 conforme al plan; este
resultado no autoriza release ni sustituye V.d. El modo 2.5D sigue como predeterminado.

No se han distribuido recursos con licencia `not_stated` ni se han alterado sus manifests.
