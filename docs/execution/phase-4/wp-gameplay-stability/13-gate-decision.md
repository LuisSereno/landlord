# FASE 13 — Cierre del Gameplay & Runtime Stability Gate

**Fecha:** 2026-12-12

**Estado:** `CONDITIONAL GO` para continuar desarrollo funcional y gráfico.

**HEAD de entrada:** `b436f21` (FASE 12).
**Alcance:** consolidar FASE 00–12, repetir gates técnicos y pruebas, clasificar fallos y recomendar el siguiente estado. No se modificaron reglas de gameplay, balance ni arquitectura.

## Decisión

Landlord puede continuar desarrollo funcional y gráfico con las condiciones de esta acta. La evidencia demuestra un bucle jugable de extremo a extremo, métricas deterministas, una campaña completa en navegador y estabilidad del worker en el escenario ensayado. No demuestra todavía balance competitivo, estabilidad en todas las semillas/perfiles ni aceptación humana de V.d. Esta recomendación no es aprobación de release ni cierre de V.d.

Condiciones para mantener el avance:

1. Ejecutar y documentar el playtest humano de [`vd-final-playtest-checklist.md`](../vd-final-playtest-checklist.md); no sustituirlo por automatización.
2. Tratar como excepciones temporales para continuar desarrollo —y bloqueantes para declarar estabilidad completa o publicar release— los 21 fallos de simulación que coinciden nominalmente con la baseline restante. No informar la suite como verde.
3. Reequilibrar y volver a medir: `delegated_balanced` gana los 24 emparejamientos de patrimonio y la matriz no produce instalaciones productivas rivales.
4. Medir rendimiento gráfico en hardware representativo. Chromium headless no certifica FPS de GPU.
5. Mantener el cierre de campaña en 24 meses y la continuación de la partida; la seed ensayada termina con victoria rival y no valida balance general.

## Funcionalidades implementadas

- La cadencia de proyecciones del worker se acota y el cliente conserva/coalesce el payload más reciente; se corrige la entrega tardía al destruir el cliente (FASE 03, D-113).
- Finanzas y cierre de campaña comparten valoración económica canónica; el marcador de 24 meses publica desglose y deja continuar jugando (FASES 06–07, D-114).
- La IA rival expone diagnóstico de vacantes, elige asignaciones legales de tenants y adapta su cartera ante vacancia persistente (FASES 08–10). El filtro de FASE 10 evita intentar vender parcelas con colateral activo.
- Existe matriz reproducible de balance de 96 campañas y runner Playwright que recorre el núcleo de producto y una campaña completa desde la interfaz (FASES 11–12).

## Funcionalidades verificadas

- **Suites y build:** `pnpm typecheck` PASS; `pnpm build` PASS; `pnpm --filter @landlord/web test` PASS (59 archivos, 501 tests, 4 omitidos); `pnpm test:architecture` PASS. El build aún advierte que el chunk principal supera 500 kB (3.055,12 kB sin gzip; 732,83 kB gzip).
- **Suite completa:** `pnpm test` ejecuta Shared (14 archivos, 81/81 tests PASS) y Simulation (93 archivos: 670 PASS, 21 FAIL, 21 omitidos). Se detiene en Simulation; web y arquitectura se ejecutaron aparte. Los 21 fallos se cotejaron por nombre con los 22 de [`00-baseline.md`](00-baseline.md): son los 21 restantes tras la corrección documentada de la expectativa S0.5 en FASE 01. No hay un fallo nuevo de simulación en este cotejo. El test de sedes de 60 seeds volvió a agotar su timeout bajo carga.
- **Lint:** `pnpm lint` FAIL con 63 errores en 20 archivos, el mismo total registrado por FASE 00. El test ajustado de `phase2.test.ts` pasa ESLint focalizado; no se amplió la deuda de lint.
- **Expectativa de colateral:** la prueba antes llamada “liquidates an empty rival parcel…” exigía que la IA intentara vender una parcela hipotecada y fallara con `SELL_COLLATERAL_LOCKED`. FASE 10 filtra legalmente ese suelo como no vendible; se cambió sólo el nombre/expectativa del test para comprobar `reserve_liquidity`, cero fallos de IA, titularidad conservada y determinismo. El caso focalizado y el archivo completo pasan salvo la reparación histórica de `phase2.test.ts`.
- **Snapshots y estado canónico:** el benchmark determinista y sus continuaciones pasan; el ensayo de FASE 12 restauró caja, inventario e identidad del inmueble. Siguen fallando tres comparaciones de `canonical-state.test.ts` y una integración save/load, todas presentes en la matriz histórica; por ello no se declara cerrado el contrato canónico global.
- **Benchmark headless de simulación:** `pnpm benchmark` PASS, cuatro semillas, cinco repeticiones por semilla y 20.000 ticks medidos por corrida (20 corridas; duración 250,91 s). Media de tick por corrida: 0,477–0,494 ms; p95: 0,739–0,794 ms; p99: 2,404–2,620 ms. Son mediciones de referencia de esta máquina, sin límite de aceptación fijado.
- **Benchmark Chromium:** `BROWSER_BENCHMARK_WARMUP_MS=5000 BROWSER_BENCHMARK_MS=60000 BROWSER_ONLY=chromium pnpm benchmark:browser` PASS. 2.076 frames; p50 28,4 ms, p95 36,8 ms, p99 42,3 ms, máximo 89,1 ms; 18 tareas largas (p95 319 ms); p95 de proyección 37,5 ms y de comando worker 109,1 ms. Cero errores de página/operación, cola máxima 5, 22 continuaciones sin divergencia y 3/3 save/load. Heap observado: 188 MB usado / 254 MB asignado en las dos muestras. La ejecución es headless y de 60 s; no representa GPU de producción.
- **Balance:** [`11-playable-balance.md`](11-playable-balance.md) y dataset de 96 filas: `delegated_balanced` obtiene más patrimonio en 24/24 emparejamientos; `passive` y `maintained` no generan ocupación en este horizonte. El rival construye cero instalaciones productivas en las 96 campañas; 50 cierres rivales caen en el proxy de inactividad económica. No se cambiaron umbrales, rentas o precios para alterar el resultado.
- **Partida real:** [`12-browser-playtest.md`](12-browser-playtest.md) registra 22 capturas y 77 heartbeats durante 43 min 55 s hasta el cierre de 24 meses. El navegador no tuvo errores de página ni solicitudes fallidas durante el escenario; se ejecutaron compra, construcción, ocupación, producción, save/load, pausas, consultas, ordenanza, marcador y continuación. La seed 1 termina con victoria rival (0 ocupaciones propias frente a 6 rivales en el marcador); no es un resultado balanceado.

## Defectos y riesgos pendientes

- Los 21 fallos de simulación que persisten incluyen estado canónico/save-load, interacción táctica por huella, timeout de sedes, mercado, cadencia de movimiento, reparación, atribución de sabotaje, topología/tejido, acería multiparcela y daño táctico. La lista nominal final está en [`artifacts/fase13-gate-2026-12-12/simulation-suite-summary.txt`](artifacts/fase13-gate-2026-12-12/simulation-suite-summary.txt). Sus causas y prioridades siguen según la clasificación de FASE 00; la coincidencia nominal no equivale a deuda resuelta.
- `pnpm lint` sigue bloqueado por los 63 errores preexistentes; su inventario está en FASE 00. Typecheck y build pasan.
- Existe señal de dominancia de estrategia y falta de producción rival en la matriz; ampliar seeds/horizonte y añadir control de producción antes de aceptar balance.
- En Chromium, el p95 de frame y las tareas largas exceden una experiencia sostenida de 60 FPS. El benchmark headless no atribuye causalidad a GPU y requiere repetición en hardware gráfico real.
- Las discrepancias canónicas impiden declarar igualdad completa de snapshots para todo el motor, aunque el flujo concreto de UI de FASE 12 conservó los campos comparados tras cargar.

## Clasificación explícita para el gate

Los 21 fallos son **excepciones históricas abiertas para el avance condicional de desarrollo**: cada caso de la corrida final coincide nominalmente con una fila de FASE 00 y no apareció un caso nuevo. Esto justifica no bloquear el trabajo funcional/gráfico siguiente; no justifica marcar esos casos como resueltos ni la suite como verde. Se consideran **bloqueantes para un GO de estabilidad completa o una release** hasta corregirlos o aportar una excepción técnica aprobada con evidencia.

- 4 divergencias de estado canónico/save-load: bloquean declarar intacta la persistencia global.
- 3 interacciones tácticas por huella, 3 de cadencia de movimiento y 1 de daño táctico: bloquean aceptar esos comportamientos en escenarios afectados.
- 3 pruebas de acería multiparcela, 1 de reparación, 1 de asignación de mercado, 1 de atribución de sabotaje, 1 de conservación de ticks/digestos, 1 de topología vial y 1 de tejido urbano: permanecen como defectos/reproducibilidad histórica sin causa raíz cerrada.
- 1 búsqueda de sede válida en 60 seeds supera el timeout del test completo bajo carga; la causa concreta (límite de tiempo o generación) sigue abierta. No se clasifica como falso positivo.

Los 63 errores de lint también quedan como excepción heredada para este gate condicional y bloquean declarar verde el gate de calidad estática. El build y el typecheck pasan; el lint focalizado del único test ajustado pasa.

## Validación humana de V.d

El checklist sigue `PENDING HUMAN PLAYTEST`; no hay sesión de una persona registrada. La automatización de FASE 12 cubre un solo distrito y no valida comprensión, fricción, diversión, navegación humana por los nueve distritos, todos los servicios municipales, selección de edificios múltiples ni los escenarios tácticos/interdistritales del checklist. Capturas, smokes y bots no cierran esos criterios.

## Decisiones arquitectónicas

No se modifica ADR ni decisión de arquitectura en FASE 13. La fase sólo consolida evidencia; mantiene la simulación separada del render, el estado autoritativo en el motor y la regla de FASE 10 que excluye de venta suelo con colateral vigente. D-113 y D-114 conservan el alcance registrado.

## Evidencias

- Baseline y matriz nominal: [`00-baseline.md`](00-baseline.md), [`01-baseline-failures.md`](01-baseline-failures.md).
- Matriz de balance: [`11-playable-balance.md`](11-playable-balance.md) y [`fase11-competitiveness-2026-12-12.json`](artifacts/fase11-competitiveness-2026-12-12.json), SHA-256 `74859fb137dbd991939926ec24dac2629ca6f4e6ce7f209a2ef6d21063432d85`.
- Playtest y capturas: [`12-browser-playtest.md`](12-browser-playtest.md), [`playtest.json`](artifacts/fase12-playtest-2026-12-12/playtest.json), SHA-256 `3dd4a39b16c28f60355911a9c947888742ace62027e3c24e2406106367a7287a`.
- Corrida final de simulación, benchmark de simulación y resultado Chromium: [`artifacts/fase13-gate-2026-12-12/`](artifacts/fase13-gate-2026-12-12/). El dataset de benchmark contiene las 20 repeticiones medidas.
- V.d: [`vd-final-playtest-checklist.md`](../vd-final-playtest-checklist.md), pendiente de persona.

## Siguiente fase recomendada

Continuar desarrollo bajo `CONDITIONAL GO`, priorizando una iteración de balance rival/jugador y la clasificación/corrección por grupos de los fallos históricos con causa reproducida. Programar aparte el playtest humano V.d y el benchmark gráfico con GPU; no declarar V.d cerrado ni el producto listo para release hasta revisar esas evidencias.
