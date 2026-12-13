# WP4.15-V15.2R — reconciliación de los diez digests

Fecha: 2026-12-13  
Rama: `wip/organization-headquarters`  
HEAD inicial/final: `1acf0ebba19ad7ac34c75e9cba70d08eca01399c`  
Estado: **BLOCKED — revisión del rebaseline pendiente**

## Alcance y protección del árbol

Se trabajó sobre el HEAD indicado, sin restaurar commits antiguos. `firebase-debug.log` ya estaba
modificado al inicio y se preservó sin editar ni incluir en cambios. La búsqueda histórica y las
capturas de estado se hicieron en worktrees temporales. No se modificaron reglas, constantes
económicas, aserciones ni digests esperados. V15.5 y V15.6 no se ejecutaron.

## R0 — línea base reproducida

`pnpm typecheck` pasa. La suite integral de simulación termina con **1 archivo fallido, 80 aprobados,
12 omitidos; 1 prueba fallida, 690 aprobadas y 21 omitidas**. El único fallo es la aserción agregada de
`tick-conservation.test.ts`. Una segunda ejecución focal reproduce los mismos diez valores.

| Caso | Esperado D-112 | HEAD `1acf0eb` |
| --- | --- | --- |
| scenario:seed-1:1200 | `d36b41b78635b0cf` | `0ebd6eddf7fd45bf` |
| scenario:seed-7:1200 | `8f008b6f49e1c36a` | `da57d49380f0aa6c` |
| scenario:seed-42:1200 | `ead95b5f7e996b66` | `d911f5c05c3ebcc1` |
| scenario:seed-1:36000 | `1c2a97dc74e021b2` | `bb8e695a00d967e3` |
| city:50-parcels:1300-ticks | `982f1fd288642161` | `b444b97fffd98fae` |
| city:50-parcels:month-boundary | `bfaf344eaeafbf60` | `d629aa4b0099782e` |
| city:200-parcels:month-boundary | `a61bc555f8cb26db` | `441c68494b833a74` |
| city:50-parcels:fire-cascade | `9921bd1ae8a93e5e` | `0095fa69254f6c01` |
| city:200-parcels:fire-cascade | `c572ca0de8b80ff1` | `61e7b0dcc74fb30d` |
| city:800-parcels:fire-cascade | `7ce9c1743ce980c0` | `d72bf28c2d1c4ed8` |

Logs: `artifacts/qa-playtest/wp4-15-v15/02r/typecheck.log`, `simulation-full.log`,
`tick-conservation-repeat.log`. El resultado integral deja V15.2 en FAIL mientras no se resuelva la
aserción.

## R1 — controles históricos y causas

El último control verificado que pasa los diez casos es `f7f628e` (D-112, generador v5). Su test
focal pasa 1/1 en un worktree aislado. Un `git bisect` entre ese control y el HEAD actual identifica
`54c1b0e` como primer commit que hace fallar el test.

### Causa A: estado de retorno a sede D-110

`54c1b0e` añade a `tacticalTick` la regla que mantiene `state = "moving"` mientras un agente tiene
`task.kind === "return_to_base"`. El contrato de D-110 requiere que el regreso físico continúe hasta
la sede. En ese commit fallan únicamente los dos digests de límite mensual. El control de su padre
`b0ccba5` y `54c1b0e` parte de estados iniciales idénticos; al terminar, las únicas 14 diferencias son
`.agents[1..7,9..15].state`. Caja, inventarios, edificios, obras, facilities, tenants, incidentes,
transacciones y parcelas son idénticos. Es un cambio intencionado de estado de agente, sin deriva
económica; el digest cubre el estado canónico completo, no sólo economía.

### Causa B: geometría inicial del generador v6

El commit posterior `5a4fb40` cambia el generador y las fixtures de ciudad de v5 a v6. En ese commit,
con los valores esperados D-112 todavía presentes, fallan ya los diez casos. D-092 documenta que v6
parcela primero la manzana y limita cada reserva pública a un cuarto de ésta; los restos vuelven al
mercado. La prueba focal de v6 y las suites `game-setup.test.ts`, `district-generation.test.ts` y
`city-seeds.test.ts` pasan (30/30). Para las seeds de estos escenarios, el recuento inicial pasa de
719/703/713 a 851/839/834 parcelas; en las ciudades sintéticas, pasa de 668/818/1418 a 776/926/1526.
Balances e inventarios iniciales se conservan; cambian la geometría, los sitios y los valores de
mercado. Esto explica una superficie canónica nueva y varios resultados de partida, pero no autoriza
por sí solo a firmar los diez hashes.

## Diferencias de economía y gameplay observadas

Se compararon los estados canónicos iniciales/finales de `f7f628e`, `5a4fb40` y `1acf0eb`; el control
adicional de `ed9e3d7` separa la modificación posterior de la IA rival. Los JSON completos quedan en
`artifacts/qa-playtest/wp4-15-v15/02r/{historical-f7f628e,current}`.

| Escenario | Diferencia observada | Clasificación |
| --- | --- | --- |
| Seeds 1/7/42 a 1200 ticks; city 50 a 1300 ticks | Geometría y superficie canónica distintas; saldos, inventarios y resultados económicos resumidos iguales | Efecto de generación; no económico en estos cortes |
| scenario seed 1 a 36000 | Rival termina con 2875 en v5 y 2852 en v6. Las tres compras de solares cuestan 760+763+766 en v5 y 764+774+774 en v6; la diferencia de 23 queda explicada por el precio de los solares seleccionados | Efecto económico de la nueva geometría/mercado; determinista y ligado a la regla intencionada, pero requiere aceptar explícitamente el nuevo resultado |
| city 50 fire cascade | En v6 (`5a4fb40`) no aparecen las dos mejoras rivales. En `054b8bc` siguen ausentes; desde `ed9e3d7` aparecen `building_upgrade` de 2600 en tick 1200 y 1700 en tick 2400. La caja rival cae 4300; consume 4 ladrillos, 2 cementos y 2 aceros. Cambia también el desplazamiento de hogares | Cambio funcional de selección legal de tenants/acciones rivales, distinto de v6. La ruta está localizada; falta revisión de que estas inversiones en este escenario de incendio sean el resultado deseado |
| city 200 fire cascade | Sin variación de caja/inventario; cambia en un hogar el resultado entre disponible/contratado/desplazado | Efecto de juego; no monetario, pendiente de aceptación junto al nuevo estado del mundo |
| city 800 fire cascade | Ya en v6 sobreviven 2 edificios adicionales: 12→14 operativos y 617→615 ruinas; no cambia caja. En HEAD varía además un estado de tenant | Efecto no monetario de geometría/servicios y evolución rival; su resultado de fuego no figura como expectativa aprobada |

No se ejecutó una serialización por tick. Los primeros eventos económicos están en el propio estado:
compras rivales en tick 1200 para la carrera de 36000 ticks; mejoras rivales en ticks 1200 y 2400 en
city 50 fire cascade. Los controles `5a4fb40`, `054b8bc` y `ed9e3d7` separan los cambios de
generación y selección de tenants sin recorrer todos los ticks.

Resumen estructural recursivo: `artifacts/qa-playtest/wp4-15-v15/02r/structural-summary.txt`.
Snapshots de controles intermedios: `artifacts/qa-playtest/wp4-15-v15/02r/controls/`.

## R2 — propuesta y bloqueo

No hay una corrección de regresión que revierta la regla D-110 sin romper el retorno físico decidido.
La evidencia propone revisar dos decisiones antes de un rebaseline: (1) aceptar el nuevo estado
`moving` y actualizar los dos casos de límite mensual por la causa D-110; (2) aceptar la geometría v6
y sus precios, supervivencia en incendios y otros resultados, junto con el comportamiento rival de
`ed9e3d7`, para aprobar los hashes actuales. Es necesario tratar y documentar esas causas por
separado; no se modificó ningún golden en esta intervención.

## R3/R4 — pendientes

Como R2 requiere revisión explícita, no se ejecutaron las pruebas post-rebaseline de R3, no se creó
commit y el gate no puede declararse PASS. V15.5 y V15.6 permanecen bloqueadas y sin ejecutar. La
aceptación humana de V.d también permanece pendiente. El árbol de trabajo conserva únicamente esta
documentación nueva/actualizada y la modificación preexistente de `firebase-debug.log`; HEAD sigue en
`1acf0eb`.
