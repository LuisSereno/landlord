# WP4.15-V15.2A — diagnóstico de fallos de simulación

Fecha: 2026-12-12  
Rama: `wip/organization-headquarters`

## Línea base

La línea base V15.0 registró seis fallos reproducibles: una conectividad de parcelas de distrito, una partición de suelo urbano, diez digests de conservación y tres casos de acería multi-parcela. No se modificó la lógica de simulación durante el diagnóstico inicial.

## Causas verificadas y corrección

| Área | Evidencia | Causa | Acción |
| --- | --- | --- | --- |
| Topología de distrito | `road-topology.test.ts`, perfil `mercado_del_norte`, seed 1: 9 manzanas y 10 componentes al contar sólo parcelas | La reserva de espacio público ocupa celdas dentro de una manzana; al omitirlas, una parcela puede parecer partida aunque la manzana autoritativa siga conectada | Corregido: la conectividad usa parcelas y reservas públicas |
| Partición urbana | `urban-fabric.test.ts`: 21 celdas de diferencia, todas reservas municipales | El contrato de `validateUrbanFabric` permite que una reserva siga en `block.cells`, pero no en parcelas privadas | Corregido: se compara por separado suelo privado y reserva pública dentro de manzanas |
| Digests | `tick-conservation.test.ts` conserva expectativa D-112 (2026-11-25); el test focal sigue mostrando los diez desajustes | Quitar temporalmente la normalización de `atBase`/`returningToBase` deja iguales los cuatro casos `scenario` y mueve sólo los seis hashes `city`; por tanto esa normalización no explica el delta completo. El historial disponible no acredita la diferencia económica histórica | Sin regenerar: causa no atribuida y la política V15 prohíbe firmar goldens a ciegas |
| Acería sintética/rival | El fixture original usaba tres rectángulos 4×4 en fila; la huella 4×3 no podía tocar las tres parcelas | Geometría de fixture incompatible con `requiredParcelCellGroups` | Corregido: tres bandas 2×5 permiten un envelope 4×3 que participa de las tres; pasan el caso L y la selección rival |
| Acería generada | El test elegía el primer conjunto físicamente comprable; no garantizaba candidatos legales | `enumeratePurchasableDevelopmentSites` separa adquisición catastral de disponibilidad de colocación (D-106/D-097) | Corregido en el test: se selecciona una terna con candidatos autoritativos; seeds 1, 42 y 2026 pasan |

## Verificación parcial

Tras ajustar las dos invariantes de tejido, la ejecución focalizada de `road-topology.test.ts` y `urban-fabric.test.ts` pasó: 2 pruebas, 15 omitidas por filtro, 10.89 s. No se cambió código de producción.

La prueba focal de `tick-conservation.test.ts` tardó 20.01 s y confirmó los diez desajustes. Las cuatro carreras `scenario` conservaron exactamente su digest al retirar temporalmente la normalización canónica de flags de agente; los seis escenarios `city` cambiaron a otros valores. Se restauró la implementación canónica vigente. Ese control demuestra que la normalización no basta para atribuir el conjunto completo de diferencias.

En `vd7a-multiparcel.test.ts`, dos ejecuciones focales pasaron el caso L, el rival de tres parcelas y las tres seeds naturales (cinco casos en total). La terna generada se filtra mediante `enumerateDevelopmentPlacementCandidates`; el comando sigue validando y construyendo con el mismo conjunto canónico.

## Suite completa y corrección del fixture rival

La ejecución completa de `pnpm --filter @landlord/simulation test` duró 703,90 s y terminó con 2 archivos fallidos, 79 aprobados y 12 omitidos; 689 pruebas pasaron y 21 fueron omitidas (712 totales). Fallaron el digest (una aserción con diez diferencias) y el escenario «sin la tercera parcela el rival elige un proyecto válido de dos parcelas».

La segunda falla se reprodujo aisladamente. El test conservaba dos franjas de 2×5 celdas, que daban un site catastral de 4×5 pero ninguno de los footprints de dos parcelas cabía después de aplicar retranqueos (`NO_BUILDABLE_ENVELOPE`). La IA encontraba el site y despachaba la construcción, pero el motor la rechazaba. Se corrigió sólo la geometría sintética de ese caso: dos parcelas contiguas de 5×5 con frente, suficientes para un footprint legal. Sin cambiar expectativas ni lógica de producción, `vd7a-multiparcel.test.ts` completo pasa: 33/33 pruebas.

El gate de la suite completa permanece **FAIL** por los diez digests sin atribución suficiente. La ejecución integral ocurrió antes de la corrección aislada del fixture; las 33 pruebas de multiparcela se reejecutaron después y pasaron. No se repitió la suite de ~12 minutos, pues el cambio posterior sólo toca ese fixture y su archivo focal quedó verde.

## Siguiente paso

Resolver la atribución de los diez digests con un control histórico válido antes de decidir si hay un cambio económico o sólo debe conservarse esta deuda de baseline. Después repetir el conjunto completo de simulación para obtener un resultado integral sobre el estado final.

## Actualización 02R — 2026-12-13

El control histórico y la atribución ya se completaron: `f7f628e` pasa; el primer fallo aparece en
`54c1b0e` por el estado `moving` de agentes que regresan a su sede (dos digests, sin cambio
económico). `5a4fb40` cambia a generación v6 y desplaza los diez hashes. La comparación también
localizó cambios económicos posteriores en las compras de solares y las mejoras rivales. R2
verifica que las dos mejoras rivales (4.300 u.) respetan propiedad, caja, reserva e inventario, pero
quedaban sin cuadrilla ni capacidad mejorada al tick 3000. Se corrigió la selección para exigir una
cuadrilla local libre y asignarla al site; pasan dos pruebas focales nuevas y typecheck. La prueba
focal vuelve a fallar en los diez digests (expectativas intactas), con nuevos valores post-fix
registrados en 02R. No se actualizaron los valores esperados; falta revisión explícita del rebaseline.
R0 suite completa: 1 archivo/1 prueba fallida por los diez digests. V15.2 sigue
**BLOCKED**; V15.5/V15.6 no se ejecutaron. Detalle y evidencia: [02R reconciliación](02r-digest-reconciliation.md).

## Cierre R2/R3 — 2026-12-13

La revisión condicional autorizó el rebaseline después de conciliar por escenario los diez estados,
las causas V6/D-110/decisiones rivales y sus efectos contables. El acta [02R](02r-digest-reconciliation.md)
registra cada hash anterior/nuevo. La prueba de fallo de asignación confirma que una obra aceptada
permanece abierta y contabilizada, con código y motivo visibles. Se actualizaron exclusivamente los
diez valores esperados. La suite de simulación pasa 694 pruebas (21 omitidas), la suite shared 81,
snapshots/canonicalización 35, lint, arquitectura y typecheck pasan. V15.2 queda **PASS**; V15.5 es el
siguiente gate. V15.6, aceptación humana V.d y restricciones de distribución por licencia se mantienen
como gates separados.
