# WP4.15-V15.2R — reconciliación de los diez digests

Fecha: 2026-12-13  
Rama: `wip/organization-headquarters`  
HEAD inicial R0: `1acf0ebba19ad7ac34c75e9cba70d08eca01399c`
HEAD de corrección R2: `1cc65bb`
Commit local de rebaseline: se registra en CURRENT-STATE después de crearlo.

Estado: **BLOCKED — revisión del rebaseline pendiente**

## Alcance y protección del árbol

Se trabajó sobre el HEAD indicado, sin restaurar commits antiguos. `firebase-debug.log` ya estaba
modificado al inicio y se preservó sin editar ni incluir en cambios. La búsqueda histórica y las
capturas de estado se hicieron en worktrees temporales. R0/R1 no modificaron lógica, aserciones ni
digests; en R2 se aplicó la corrección del controlador rival descrita abajo, sin alterar constantes
económicas ni expectativas de tests. V15.5 y V15.6 no se ejecutaron.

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
| city 50 fire cascade | En v6 (`5a4fb40`) no aparecen las dos mejoras rivales. En `054b8bc` siguen ausentes; desde `ed9e3d7` aparecen `building_upgrade` de 2600 en tick 1200 y 1700 en tick 2400. La caja rival cae 4300; consume 4 ladrillos, 2 cementos y 2 aceros. Cambia también el desplazamiento de hogares | Cambio funcional de selección legal de tenants/acciones rivales, distinto de v6. Auditoría económica abajo: débitos legales y contabilizados, pero las dos obras quedan sin progreso ni capacidad productiva adicional |
| city 200 fire cascade | Sin variación de caja/inventario; cambia en un hogar el resultado entre disponible/contratado/desplazado | Efecto de juego; no monetario, pendiente de aceptación junto al nuevo estado del mundo |
| city 800 fire cascade | Ya en v6 sobreviven 2 edificios adicionales: 12→14 operativos y 617→615 ruinas; no cambia caja. En HEAD varía además un estado de tenant | Efecto no monetario de geometría/servicios y evolución rival; su resultado de fuego no figura como expectativa aprobada |

No se ejecutó una serialización por tick. Los primeros eventos económicos están en el propio estado:
compras rivales en tick 1200 para la carrera de 36000 ticks; mejoras rivales en ticks 1200 y 2400 en
city 50 fire cascade. Los controles `5a4fb40`, `054b8bc` y `ed9e3d7` separan los cambios de
generación y selección de tenants sin recorrer todos los ticks.

Resumen estructural recursivo: `artifacts/qa-playtest/wp4-15-v15/02r/structural-summary.txt`.
Snapshots de controles intermedios: `artifacts/qa-playtest/wp4-15-v15/02r/controls/`.

## R2 — auditoría económica de las mejoras rivales

Se compararon los snapshots inicial y final de `rival-ed9e3d7/city-50-fire-cascade` con el control
`rival-054b8bc`, además del flujo de comandos vigente en `commands.ts` y `systems.ts`.

| Control | Evidencia | Resultado |
| --- | --- | --- |
| Legalidad | `UpgradeBuilding` verifica que el edificio existe, pertenece al actor, no está ya mejorado ni tiene otra mejora activa, hay capacidad de cuadrilla disponible, existe el inventario requerido y `debit` acepta el coste. Las referencias son la acería `building_00000004` (2600 u., tick 1200) y la ladrillera `building_00000014` (1700 u., tick 2400), ambas propiedad rival. | Ambas órdenes son aceptadas por el sistema normal; no se observa bypass de propiedad o coste. |
| Caja y reserva | Saldo inicial rival: 5.000.000 u.; perfil `conservative`, reserva del 30 %. Tras los débitos queda en 4.997.400 y 4.995.700 u. La reserva calculada es aproximadamente 1.500.000 u.; ambos gastos dejan caja muy por encima. | Financiadas con caja disponible. Sin préstamo nuevo, saldo negativo ni ruptura de reserva. |
| Materiales | Inventario inicial: 8 cemento, 16 ladrillos, 6 acero. Final: 6, 12, 4. Cada obra reserva 1 cemento, 2 ladrillos y 1 acero en `resourcesReserved`. | Se restan del inventario y quedan asignados a las dos obras: 2, 4 y 2 unidades respectivamente. No se observa descuadre material. |
| Asiento y activo | Hay dos transacciones debit por `building_upgrade` que suman 4.300 u. y dos construction sites que apuntan a esos edificios. Al tick 3000 ambos sites siguen en progreso 0, con `assignedCrewIds: []`; los edificios tienen `upgraded: false`, nivel 1 y las instalaciones conservan `upgradePercent: 100`. | Caja y registro de gasto concilian con las órdenes; no hay todavía activo mejorado ni mayor producción que compense el gasto. |
| Repetición/racionalidad | La segunda orden apunta a otro edificio, no repite el mismo objetivo. El filtro de la IA excluye edificios que ya tienen obra activa. Sin embargo, la rama de `UpgradeBuilding` no asigna cuadrilla: el despacho automático de `AssignCrewToWorkOrder` sólo está en la rama `StartConstruction`. La mejora consume y bloquea materiales, pero no progresa; en este escenario ambos edificios acaban como ruinas por el incendio. | No hay un bucle de reintento sobre el mismo activo, pero sí dos inversiones improductivas acumuladas. No se puede aprobar este resultado como comportamiento económico razonable. |

El límite de evidencia importa: esto demuestra la conducta en el corte reproducido de 3000 ticks, no que
toda selección legal de tenant produzca este patrón en cualquier seed. Las pruebas existentes focales
de `rival-tenant-selection.test.ts` y del ciclo de mejora de fábrica pasan (6 pruebas, 39 omitidas por
el filtro); cubren la selección y la mecánica de completar una mejora con trabajo asignado, pero no el
enlace entre la decisión autónoma `expand_production` y la asignación de cuadrilla.

### Corrección R2 aplicada

La causa funcional se localizó en la selección y asignación del rival: se elegía la fábrica por ID sin
comprobar si había una cuadrilla rival libre en su distrito; además, tras aceptar `UpgradeBuilding`,
el sistema sólo despachaba cuadrilla para `StartConstruction`. La orden de mejora podía así debitar
caja y reservar materiales para una obra que el rival no podía atender físicamente (D-088).

En `systems.ts`, la IA ahora sólo considera mejoras si dispone de una cuadrilla libre, viva, no viajando
y físicamente en el distrito de la fábrica; una vez aceptada la mejora, despacha esa cuadrilla al site.
No se cambian costes, reservas, comandos de dominio ni digests esperados. En una ciudad sintética en el
distrito rival, la prueba confirma que una mejora autónoma se inicia con cuadrilla asignada. En el
control `city-50-fire-cascade`, las fábricas rivales están en `district_00000004` y sus cuadrillas en
`district_00000006`; tras 3000 ticks no se inicia ninguna mejora ni aparece débito `building_upgrade`.

Pruebas post-fix: las dos regresiones focales de `factions.test.ts` pasan (2/2; 21 filtradas), y
`pnpm --filter @landlord/simulation typecheck` pasa. `tick-conservation.test.ts` se vuelve a ejecutar
sin alterar expectations y falla únicamente en la aserción agregada de los diez digests; el log está
en `artifacts/qa-playtest/wp4-15-v15/02r/post-r2-fix/tick-conservation.log`. Los nuevos resultados
canónicos observados en el árbol de trabajo son:

| Caso | Esperado D-112 (sin cambios) | Árbol post-R2 (código corregido) |
| --- | --- | --- |
| scenario:seed-1:1200 | `d36b41b78635b0cf` | `0ebd6eddf7fd45bf` |
| scenario:seed-7:1200 | `8f008b6f49e1c36a` | `da57d49380f0aa6c` |
| scenario:seed-42:1200 | `ead95b5f7e996b66` | `d911f5c05c3ebcc1` |
| scenario:seed-1:36000 | `1c2a97dc74e021b2` | `bb8e695a00d967e3` |
| city:50-parcels:1300-ticks | `982f1fd288642161` | `27438f376e7fc1a5` |
| city:50-parcels:month-boundary | `bfaf344eaeafbf60` | `37576db65b2b5c4e` |
| city:200-parcels:month-boundary | `a61bc555f8cb26db` | `441c68494b833a74` |
| city:50-parcels:fire-cascade | `9921bd1ae8a93e5e` | `ac1a44103ab77417` |
| city:200-parcels:fire-cascade | `c572ca0de8b80ff1` | `d9992185e6d91849` |
| city:800-parcels:fire-cascade | `7ce9c1743ce980c0` | `ee0325b4f3f2aab4` |

### Conciliación canónica/económica post-R2

Se regeneraron los diez snapshots completos desde el árbol corregido, incluyendo los estados iniciales,
y se compararon con `historical-f7f628e`, `controls/v6-5a4fb40` y los snapshots R0 de `current`.
Dos capturas independientes del árbol corregido son byte a byte idénticas. Los cambios estructurales
comunes proceden del generador v6: los recuentos iniciales pasan de 719/703/713 a 851/839/834
parcelas en las tres seeds; y de 668/818/1418 a 776/926/1526 en las ciudades sintéticas. Cambian
`world`, `phase2.parcels` y sus superficies derivadas. En los dos cierres mensuales, el control
`b0ccba5`→`54c1b0e` aísla además 14 campos `agents[].state` de retorno a sede; saldos, transacciones,
inventarios y obras no cambian por D-110.

| Caso | Hash D-112 → post-R2 | Campos/diferencia restante y conciliación |
| --- | --- | --- |
| scenario:seed-1:1200 | `d36b41b78635b0cf` → `0ebd6eddf7fd45bf` | V6: geometría/superficie canónica. Sin transacciones ni diferencias de balances, inventario, deuda u obras en el corte. |
| scenario:seed-7:1200 | `8f008b6f49e1c36a` → `da57d49380f0aa6c` | Igual: V6 cambia `world`/parcelas; economía y obras sin diferencias. |
| scenario:seed-42:1200 | `ead95b5f7e996b66` → `d911f5c05c3ebcc1` | Igual: V6 cambia `world`/parcelas; economía y obras sin diferencias. |
| scenario:seed-1:36000 | `1c2a97dc74e021b2` → `bb8e695a00d967e3` | V6 modifica precios de las tres compras rivales: 760+763+766 → 764+774+774 u. (+23 u. total). Caja rival 2875→2852; tres parcelas, seis obras concluidas, inventario final y deuda iguales; compras y débitos pasan por comandos/ledger normales. |
| city:50-parcels:1300-ticks | `982f1fd288642161` → `27438f376e7fc1a5` | V6 más decisión rival: se elimina una mejora de 2600 u. sin cuadrilla; la acción final compra una parcela por 763 y paga 12 de impuesto. Balance rival 4.997.200→4.999.025; materiales de mejora quedan disponibles; la parcela y ambos asientos fiscales/de compra concilian. Sin deuda. |
| city:50-parcels:month-boundary | `bfaf344eaeafbf60` → `37576db65b2b5c4e` | V6 más bloqueo de la mejora sin cuadrilla: desaparece el débito de 2600 u. y se conservan 1 cemento, 2 ladrillos y 1 acero que antes reservaba. El balance rival sube exactamente 2600; inventario/obras concilian; no cambia la deuda. D-110 sólo añade los estados de agente ya aislados. |
| city:200-parcels:month-boundary | `a61bc555f8cb26db` → `441c68494b833a74` | V6 y D-110 cambian superficie/estado de agentes; balances, deuda, inventario, transacciones y resultados productivos finales concilian sin delta económico. Las obras sin asignar ya estaban en la fixture inicial y no aumentan. |
| city:50-parcels:fire-cascade | `9921bd1ae8a93e5e` → `ac1a44103ab77417` | La pareja de mejoras improductivas de 2600+1700 u. no se inicia. En su lugar el rival compra parcela (763+12 de impuesto) e inicia una construcción (3000) con cuadrilla `crew_00000003`, progreso 4/obra activa al corte. Balance: 5.000.000→4.996.225; reserva de materiales: 4 cemento, 8 ladrillos y 2 acero, exactamente los consumidos por la obra; sin préstamo. Propiedad, transacciones, site y asignación concilian. |
| city:200-parcels:fire-cascade | `c572ca0de8b80ff1` → `d9992185e6d91849` | V6 y selección rival: compra de parcela 763+12 de impuesto (balance 5.000.000→4.999.225). El intento de obra rechazado con `CREW_UNAVAILABLE` no crea site ni debita coste; las tres obras rivales sin cuadrilla del corte estaban presentes en la fixture inicial. Cuatro préstamos existentes conservan principal; sin materiales artificiales. |
| city:800-parcels:fire-cascade | `7ce9c1743ce980c0` → `ee0325b4f3f2aab4` | V6 cambia el resultado del incendio: 12→14 edificios operativos y 617→615 ruinas. La acción rival añade compra de parcela 763+12 de impuesto; caja pasa de 4.999.355 a 4.998.580 contando 645 u. de operaciones productivas previas. 21 préstamos conservan principal, inventario no cambia y las 19 obras rivales sin cuadrilla ya estaban en la fixture inicial. |

La tabla de R2 no contiene cambios sin asiento: las variaciones de efectivo se reconstruyen con las
transacciones indicadas, balances de apertura/cierre y los costes de producción; deuda/principal y
reservas de liquidez se preservan. En los casos de fuego no se atribuye al controlador una obra creada
por fixture ni se presenta una orden rechazada como inversión aceptada. El fallo de asignación real
tras aceptar una orden se conserva como site sin cuadrilla y queda explícito en `lastFailureCode` y
`lastReason`; el test focal lo fuerza con una ruta imposible y verifica coste/materiales/site.

Las diez expectativas se cambiaron exclusivamente en `tick-conservation.test.ts`, sin tocar las
definiciones de escenarios ni sus aserciones. Los valores nuevos pasaron dos ejecuciones focales
independientes; la suite completa y los gates R3 quedan registrados abajo.

La suite integral post-fix termina con **1 archivo fallido, 80 aprobados y 12 omitidos; 1 prueba
fallida, 692 aprobadas y 21 omitidas**. El único fallo es la aserción de los diez digests. El nuevo
test de ciudad grande y los dos tests R2 focales pasan; el digest reproduce los mismos diez valores
en la ejecución aislada y en la suite integral. `pnpm --filter @landlord/simulation lint`,
`pnpm --filter @landlord/simulation typecheck`, `pnpm test:architecture` y `git diff --check` pasan.
Logs: `artifacts/qa-playtest/wp4-15-v15/02r/post-r2-fix/simulation-full-final.log` y
`artifacts/qa-playtest/wp4-15-v15/02r/post-r2-fix/rival-upgrade-staffing.log`.

## R2/R3 — decisión y validación del rebaseline

La comparación por escenario no dejó diferencias funcionales o económicas sin explicación. Se
conserva D-110; la IA no inicia mejora sin cuadrilla local disponible. El despacho posterior comprueba
su resultado: si una orden ya aceptada no puede asignarse, deja el site abierto sin cuadrilla y sus
reservas intactas, registra el código en `lastFailureCode` y el motivo en `lastReason`; no presenta
la inversión como completada. Un test fuerza el fallo de ruta (`INVALID_AGENT_ACTION`) y confirma site,
coste y materiales reservados. Las órdenes rechazadas por `CREW_UNAVAILABLE` no crean site ni generan
débito.

Con la autorización condicional del responsable, se actualizaron únicamente los diez literales
`expected` de `tick-conservation.test.ts`. No cambiaron escenarios, duración, helpers ni aserciones.
Los diez valores se reprodujeron byte a byte en dos capturas independientes y el test focal pasó en
dos ejecuciones independientes.

R3 final: `pnpm --filter @landlord/simulation test` **PASS** (740,15 s; 81 archivos aprobados, 12 omitidos;
694 pruebas aprobadas, 21 omitidas). `pnpm --filter @landlord/shared test` PASS (14 archivos, 81
pruebas); snapshots/integridad/estado canónico PASS (4 archivos, 35 pruebas); casos de staffing R2
PASS (3); `pnpm lint`, `pnpm typecheck`, `pnpm test:architecture` y `git diff --check` PASS.
El chequeo global `pnpm format:check` informa 60 archivos preexistentes sin formato Prettier; la
comprobación focal de los archivos cambiados sólo marca en `systems.ts` dos rangos preexistentes, no
tocados por este cambio. No se aplicó formateo masivo.

**V15.2 PASS**, sujeto a la aceptación humana V.d que sigue pendiente. Commit local de rebaseline y
acta: se registra en el estado del proyecto después de crear el commit. No se hizo push ni merge.
V15.5 y V15.6 pasan a ser los siguientes gates; V.d no se declara aprobado.
