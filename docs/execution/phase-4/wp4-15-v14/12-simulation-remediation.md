# V14.12 — Remediación de simulación

**Estado: BLOCKED/PARCIAL.** Se resolvieron 14 fallos por normalización de snapshot, fixtures
incompatibles o expectativas incompletas. La suite integral no queda verde: persisten seis fallos
de geometría, digests y colocación de acería. El timeout de la barrida de sedes pasa al repetirla
aislada con su límite ampliado.

## Baseline y resultado integral

- Baseline de esta fase: 670 PASS, 21 FAIL y 21 omitidos, en 93 archivos.
- Repetición integral tras las correcciones: 684 PASS, 7 FAIL y 21 omitidos, duración 723,50 s.
- El test de 60 semillas de sedes excedió 120 s bajo contención (133,01 s de trabajo observado),
  pero pasa aislado en 76,71 s. Se elevó sólo el límite Vitest a 180 s, sin tocar sus asserts; la
  repetición aislada pasó. La suite completa no se volvió a ejecutar con ese nuevo límite.
- Cada corrección funcional o de fixture se probó en su archivo/caso focal antes del commit.
  No se eliminaron pruebas, no se añadieron skips y no se tocaron constantes económicas.

## Causas corregidas

| Grupo | Evidencia y cambio | Commit |
|---|---|---|
| Estado canónico / snapshot | Los agentes históricos omiten `atBase` y `returningToBase`; al restaurar, ambos flags toman `false`. La canonicalización ahora normaliza esos campos opcionales, igual que el snapshot. Pasaron los tres casos canónicos y el cruce de distrito/economía save-load. | `8870840` |
| Fixtures tácticos de movimiento | Los agentes preparados manualmente para moverse/sabotear seguían marcados `atBase`; el motor los devolvía a su base. Las fixtures declaran el estado fuera de base. | `2f97059`, `564b56f`, `e4aa763`, `c51fed8` |
| Interacción de obra | La fixture de huella sólo daba dos posiciones válidas a una cuadrilla de tres; se amplió la huella de prueba. | `f091e54` |
| Mercado D-106 | La prueba esperaba una fusión, aunque el punto fijo documentado requiere fusionar también un segundo residual no accionable. La expectativa ahora comprueba ambos pasos y el resultado final. | `a3bf080` |
| Reparación temporizada | El test avanzaba exactamente 48 h desde mitad de un ciclo; quedaba a 94/96 de progreso. Da margen hasta completar el siguiente ciclo, sin cambiar la regla de reparación. | `20cfa94` |
| Tiempo de prueba de sedes | La barrida determinista de 60 seeds pasa aislada; bajo el coste conjunto excede el timeout previo. Límite del test elevado de 120 a 180 s. | `218129f` |

Los seis casos restantes son:

1. `road-topology.test.ts`: `mercado_del_norte/1` produce 10 componentes de parcela frente a 9 bloques.
2. `tick-conservation.test.ts`: los diez digests de referencia difieren. D-096 y D-104 documentan
   cambios históricos de forma canónica/tejido; D-113 ya clasifica parte del delta como deuda previa.
   No se regeneraron hashes ni se atribuyó la causa restante sin control suficiente.
3. `urban-fabric.test.ts`: el flood-fill devuelve 21 celdas más que el conjunto esperado. No se
   alteró la expectativa ni la geometría del generador sin localizar qué reserva explica esas celdas.
4. `vd7a-multiparcel.test.ts` (caso L): el fixture de parcelas sintéticas recibe
   `NO_BUILDABLE_ENVELOPE` al validar la huella de la acería.
5. El test de IA afirma que el rival construye una acería en ese fixture; no aparece un site y la
   aserción posterior falla al leerlo. El `lastAction` indica `build_production`, pero el comando no
   creó la obra; queda abierta la discrepancia entre selección física del site y colocación real.
6. El test de seed 2026 toma el primer triplete físicamente compatible, pero `StartConstruction`
   rechaza su huella con `NO_BUILDABLE_ENVELOPE`. No se cambió la geometría generada ni el contrato
   multi-parcela para forzar aceptación.

Los diez digests concretos y las diferencias de celdas están preservados en
`/tmp/v14-12-simulation-remediation.log`; el log no se añade al repositorio. La corrida integral
registró 7 fallos porque todavía usaba el límite de 120 s del caso de sedes. Con el timeout nuevo,
ese caso se verificó aparte; los otros ocho tests del archivo fueron omitidos por el filtro focalizado
y no se presentan como verificados en esa segunda ejecución.

## Decisión

No se declara resuelta la deuda histórica ni se acepta como baseline verde. Los fallos de geometría
y colocación requieren aislar si los contratos de generación, flood-fill y selección de site deben
cambiar; los hashes requieren reconstruir el control canónico que D-096/D-104 ya documentan. Se
continúa con V14.13 y V14.14, manteniendo el gate de simulación en **FAIL** hasta cerrar esos casos.

`firebase-debug.log` permaneció fuera del stage y de todos los commits.
