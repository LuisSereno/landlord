# WP4.15-V15.7 — Gate final de gameplay y doble representación

Fecha: 2026-12-13
Estado: **CONDITIONAL GO para continuar desarrollo; NO GO para release o promoción**

## Decisión

El núcleo puede continuar en desarrollo: V15.2 pasa su suite y el piloto V15.6 demuestra que ambas
vistas consumen la misma proyección y sesión. Esta evidencia no cubre toda la aceptación funcional,
visual ni de rendimiento requerida para release. La campaña de nueve distritos de V15.5 no pudo
completar la asignación de una cuadrilla fuera de su distrito, varias acciones económicas siguen sin
verificación de playtest y el barrio World3D usa geometría proxy.

La aceptación humana V.d queda **PENDING HUMAN ACCEPTANCE**. No se declaran aprobadas la legibilidad,
la calidad artística, la usabilidad integral ni el balance competitivo. World3D sigue experimental,
2.5D sigue como vista predeterminada y los recursos con licencia `not_stated` se mantienen fuera de
cualquier distribución sin autorización suficiente.

## Matriz de gates

| Área | Estado | Evidencia y límite |
| --- | --- | --- |
| V15.2 rebaseline | PASS | Diez cambios de digest conciliados y reproducibles; sólo se cambiaron los valores `expected`. Suite de simulación 694 PASS/21 omitidas, shared 81 PASS, snapshots/canonicalización 35 PASS, lint, typecheck y arquitectura. Commit local `be4291c37f6887d2bd36512ead58461ff44f4faa`. Ver [02R](02r-digest-reconciliation.md). |
| V15.5 gameplay | CONDITIONAL | Playtest de un distrito completa 24 meses, compra, construcción, ocupación, guardado/restauración, cierre y continuación. El recorrido de nueve distritos se detiene por falta de traslado de cuadrilla en la UI. Préstamos/garantías, seguro/mantenimiento, pausa productiva y exportación/importación no quedaron verificados. Una seed no decide el balance. Ver [05](05-gameplay-acceptance.md). |
| V15.6 doble vista | CONDITIONAL | Selección y compra compartidas, diez alternancias, pausa/reanudación, proyección estable en pausa, guardado/restauración y fallback WebGL pasan en un barrio. El estado canónico completo no se comparó byte a byte; el heap varía y la muestra de frame time dura cuatro segundos. World3D son proxies. Ver [06D](06d-dual-renderer-gate.md). |
| Suite completa y herramientas | PASS | `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm test:architecture`, `pnpm build` y `pnpm art:binaries:check` pasan. Detalle de conteos y alcance en la sección de validación. |
| Aceptación humana V.d | PENDIENTE | No hay revisión humana real; automatización y capturas no la sustituyen. |
| Release / promoción World3D | NO GO | Falta cerrar limitaciones del playtest, revisión V.d, fidelidad visual y evidencia de rendimiento/retención de mayor duración. No promover assets con licencia insuficiente. |

## V15.5 — playtest integral

El recorrido automatizado de un distrito con seed 1 termina la campaña de 24 meses, muestra el
marcador y permite continuar. No presenta errores de página ni solicitudes fallidas de runtime tras
el arranque. Se completan compra, construcción, ocupación y guardado/restauración. El heap JS observado
varió entre 239 y 386 MB; no es una medida de RSS/PSS ni de memoria GPU.

En la ciudad de nueve distritos, el motor rechaza correctamente la asignación cuando la cuadrilla
está en otro distrito; la obra y el rechazo quedan visibles en la evidencia. La UI no tiene una
acción de traslado, por lo que este recorrido no alcanza la producción. La restricción no se ocultó
ni se introdujo una transferencia artificial.

Al mes 24, con una única seed/estrategia, el patrimonio observado es 14.381 u. para el jugador y
43.241 u. para el rival. El rival termina con 32 parcelas, seis unidades ocupadas y deuda de 600 u.
Este resultado aislado no demuestra dominancia, irracionalidad ni balance global. Los flujos no
ejercitados y la lista de revisión humana están registrados en el acta V15.5.

## V15.6 — alternancia 2.5D ↔ World3D

El piloto fija el primer barrio observado durante la sesión. La alternancia es estado efímero de UI;
no crea otra sesión ni modifica snapshots o comandos de simulación. Se mantiene una vista activa a la
vez y el cambio a un distrito diferente vuelve a 2.5D. El smoke headed confirma selección de parcela
y edificio, compra compartida, diez ciclos, pausa y reanudación, guardado/restauración y fallback si
WebGL no está disponible.

La muestra de cuatro segundos por modo produjo:

| Vista | Frames | p50 | p95 | p99 | Máximo |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2.5D | 219 | 16,7 ms | 33,2 ms | 50,0 ms | 116,6 ms |
| World3D | 241 | 16,7 ms | 16,8 ms | 16,8 ms | 16,8 ms |

Es una sola seed en Chromium headed sobre Intel UHD Graphics CML GT2, no un benchmark de release ni
una medida del peor barrio. Las lecturas de heap después de alternar y forzar GC fueron variables;
no permiten afirmar ausencia de retención. No se ejercitó pérdida de contexto una vez creado el
renderer. Las 3.891 mallas son geometría proxy y no constituyen una dirección artística aprobada.

## Validación técnica

- `pnpm test`: PASS. Shared 81; simulation 694 PASS/21 omitidas; web 507 PASS/4 omitidas. Suite
  completa ejecutada después de los cambios de V15.5/V15.6.
- `pnpm lint`: PASS.
- `pnpm typecheck`: PASS.
- `pnpm test:architecture`: PASS, incluida la fixture negativa de arquitectura.
- `pnpm build`: PASS. Bundle principal 3.242,99 kB (791,05 kB gzip); chunk diferido del piloto
  8,96 kB (3,57 kB gzip). Sigue el aviso de bundle principal mayor a 500 kB.
- `pnpm art:binaries:check`: PASS, 2.081 archivos, 704.521.209 bytes, archivo máximo 1.048.576
  bytes; se mantienen las excepciones nominales autorizadas y el límite de 1 MiB.
- Smoke V15.6 headed: PASS, informe `artifacts/qa-playtest/wp4-15-v15/06-pilot/world3d-district-smoke.json`, SHA-256 `f362b142c165f49771d48c10e0a8ad643f00fedc5fb987eb921d8f2d5a0e6b75` (artefacto local ignorado por Git).

## Siguiente trabajo

1. Resolver o delimitar como deuda de producto el traslado de cuadrillas entre distritos y repetir el
   recorrido de nueve distritos sin inyectar estado.
2. Completar los flujos de préstamo/garantía, seguro/mantenimiento, pausa productiva y
   exportación/importación en el playtest.
3. Obtener una revisión humana V.d real. Mantener sin distribuir recursos `not_stated` mientras no
   haya autorización suficiente.
4. Antes de promover World3D, revisar arte y legibilidad humana, muestrear barrios representativos,
   perfilar memoria durante una sesión prolongada y probar recuperación de pérdida de contexto.

No se hizo push ni merge. Esta decisión autoriza continuar desarrollo controlado y no autoriza una
release ni la promoción de World3D.
