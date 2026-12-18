# Estado vigente para agentes

Actualizado: 2026-12-14. Leer este archivo antes de la historia extensa de `PROJECT-STATE.md`.

## WP4.15-V18 — ciclo técnico V14–V18 cerrado con límites

- V18.1 alternó 2.5D/World3D 60 veces durante 30,67 min, sin errores ni peticiones fallidas. Tras GC explícita, los `Phaser.Game`, texturas y wrappers GL destruidos no permanecen vivos; Phaser sí conserva/reutiliza canvases libres de su pool global. La PSS renderer alcanza una meseta alta de 1.267–1.378 MiB tras el calentamiento. No es una certificación general ni mide VRAM.
- V18.2 reutiliza una sola imagen del suelo de gameplay en montajes frescos (32 MiB). La referencia 1× tuvo 3.033 ms de mediana de retorno; el código final, 1.221 ms (−59,7 %) a 1× y 1.254 ms a 4×. Los 7 retornos finales tuvieron hash RGBA idéntico al pintado sin caché; 1×/4× reales y cero errores. Acta: [V18.2](../docs/execution/phase-4/wp4-15-v18/02-ground-cache-and-speed.md). La PSS alta y VRAM sin medir siguen como límites; no se afirma ausencia general de fugas.
- La captura original V18.1 conserva su metadato erróneo `[1,4]` pese a muestras sólo 1×. El arnés corregido registró velocidad 1× o 4× y la etiqueta del control en cada muestra. El core loop real pasó 15 pasos sin errores; ocho vistas contextuales y un par día/noche amplían V.d, pero la aceptación humana sigue pendiente.
- [Gate final V18.5](../docs/execution/phase-4/wp4-15-v18/03-final-gate.md): ciclo de estabilización cerrado con CONDITIONAL GO sólo para desarrollo, NO GO para distribución. Gate C conserva seis errores de derechos; balance 3/36 condicionado. 2.5D sigue por defecto y World3D experimental. No se abre otra fase general de hardening.
- V18.2 comenzó en `wip/organization-headquarters` sobre `492ea14`, limpio y ya sincronizado con origin por el commit externo `se sube todo`; los cambios de V18.2 están locales, sin push ni merge de este cierre.

## WP4.15-V17 — cierre histórico y evidencia vigente

- V17.0 fija HEAD inicial `f8c19fc` y conserva tres archivos ajenos. Lint, typecheck, arquitectura, build, shared 81, web 511/4 skip y simulation 703/22 skip pasan; presupuesto binario 2.081 y referencias runtime 1.902/1.902 pasan. Acta: [V17.0](../docs/execution/phase-4/wp4-15-v17/00-baseline.md).
- V17.1 explica la mayor parte del 3/36: `passive` configura ocupación manual, pero el guion no contrata inquilinos y termina sin rentas en 18/18. `delegated_balanced` reduce la brecha media y gana 3/18; ambas organizaciones usan la misma función de patrimonio. Sin defecto económico demostrado, no se cambian reglas. Balance CONDITIONAL; datos de 36 filas y límites en [V17.1](../docs/execution/phase-4/wp4-15-v17/01-competitive-balance.md).
- V17.2 midió PSS por proceso en Chromium headed: 2.5D 30 min 1.174→1.031 MiB; World3D continuo 30 min 901→806 MiB entre minutos 1 y 29; alternancia 30 min 1.161→1.741 MiB. Una traza aislada de 5,21 min reprodujo 1.177→1.694 MiB en diez cambios; tres pausas >1,5 s empiezan ~0,43 s después de volver a 2.5D. El renderer concentra el aumento; causa y liberación de recursos no demostradas. [V17.2](../docs/execution/phase-4/wp4-15-v17/02-memory-and-frame-stalls.md).
- V17.3 amplía el guard a dos atlas UI y a 61 recursos del kit ilustrado. Los hashes de fuentes y archivos se verifican; `section-board.webp` tenía un SHA-256 incorrecto en metadata y se corrigió. El guard ahora falla de forma explícita por licencia/derechos ausentes en los tres conjuntos. `public/` copia también recursos de QA al build; Gate C BLOCKED. Acta: [V17.3](../docs/execution/phase-4/wp4-15-v17/03-license-provenance.md).
- V17.4 pasó dos recorridos headed de 50 ciclos World3D, con selección estable y sin errores de página/red; el timeout histórico no se reprodujo ni se explicó. [V17.4](../docs/execution/phase-4/wp4-15-v17/04-world3d-selection-stability.md).
- V17.5 tiene inventario técnico de 21 escenas y un par pausado 2.5D/World3D del mismo tick/proyección. Faltan panorámica, centro, plaza, vegetación, suelo público, noche y fin de campaña; varias son parciales. Aceptación artística humana PENDING. [V17.5](../docs/execution/phase-4/wp4-15-v17/05-visual-acceptance.md).
- V17.6 reparó el arnés opt-in de gameplay con contratos actuales: PASS de diez obras privadas, renta y snapshot determinista. Los cuatro opt-in web de mundo completo también pasan. Suite final: shared 81 PASS; web 511 PASS/4 skip; simulación 703 PASS/22 skip; snapshot/canonical focal 24 PASS; benchmark limitado de una seed/repetición PASS. Los E2E económicos y de traslado pasan; el primer traslado falló por esperar texto efímero y pasó al comprobar la proyección autoritativa. Smoke UX: 27 pasos PASS. World3D permanece experimental y desactivado por defecto. Gate V17: NO GO para release. Sin push ni merge.

## WP4.15-V16 — avance

- V16.0 PASS en `fce9586`: lint, typecheck, arquitectura, build y suites shared/web/simulation pasan
  (81/81, 507/511, 694/715). La corrida completa de simulación tardó 655,77 s según Vitest.
- V16.1A confirma `TransferCrew` en dominio. V16.1B rechaza cuadrillas asignadas, en tarea o
  regresando a sede. V16.1C integra comando Worker, proyección de destino/ETA privada a la organización
  propia y controles de traslado en Cartera. V16.1D pasa en Playwright: inicio de nueve distritos,
  save/load en tránsito, llegada, compra, obra, asignación y progreso conservado. V16.2A también
  pasa: préstamo con garantía, balance neutro, snapshot y primera cuota; la programación a mitad
  de mes quedó corregida. V16.2B pasa en UI: prima inicial/recurrente al cierre, desgaste diferido,
  reparación de 450 u. con avance y cierre por técnico, y save/load de balance y póliza. Se
  corrigieron también el calendario de primas y la obra de reparación sin progreso. V16.2C pasa:
  planta construida por UI, ciclo +2 cemento/−80 u., pausa sin cambios durante 120 ticks,
  reanudación, save/load en ambos estados y exportación. V16.2D importa ese archivo desde portada,
  conserva estado y continúa el siguiente ciclo con el mismo resultado.
- Actas: [V16.0 baseline](../docs/execution/phase-4/wp4-15-v16/00-baseline.md) y
  [auditoría V16.1A](../docs/execution/phase-4/wp4-15-v16/01a-transfer-audit.md),
  [dominio V16.1B](../docs/execution/phase-4/wp4-15-v16/01b-transfer-domain.md) y
  [UI V16.1C](../docs/execution/phase-4/wp4-15-v16/01c-transfer-ui.md),
  [E2E V16.1D](../docs/execution/phase-4/wp4-15-v16/01d-transfer-e2e.md),
  [préstamos V16.2A](../docs/execution/phase-4/wp4-15-v16/02a-loans-e2e.md) y
  [seguros/mantenimiento V16.2B](../docs/execution/phase-4/wp4-15-v16/02b-insurance-maintenance.md),
  [producción V16.2C](../docs/execution/phase-4/wp4-15-v16/02c-production-e2e.md) y
  [exportación/importación V16.2D](../docs/execution/phase-4/wp4-15-v16/02d-export-import-e2e.md).
  La matriz V16.2E repitió los cuatro E2E económicos en secuencia; todos pasan. Acta:
  [gate económico](../docs/execution/phase-4/wp4-15-v16/02-economic-gate.md).
- V16.3 ejecutó 36 campañas de 24 meses (1/3/9 distritos, seeds 1/42/2026, ambas políticas
  rivales y `passive`/`delegated_balanced` para jugador), con hitos 1/6/12/18/24 y replay
  determinista; invariantes 0. Sólo 3/36 comparaciones favorecen al jugador en patrimonio. Las
  campañas no ejercitan operaciones industriales ni traslado remoto, y la renta se basa en el ledger
  de hasta 500 transacciones. Acta y límites en
  [V16.3](../docs/execution/phase-4/wp4-15-v16/03-competitive-balance.md); JSON local en
  `artifacts/qa-playtest/wp4-15-v16/03-campaigns/campaign-matrix.json`.
- V16.4 ejecutó referencia 2.5D de 30,17 min y alternancia 2.5D/World3D de 60,18 min en Chromium headed sobre Intel UHD, ciudad de nueve barrios y 1280×900 DPR1. Son 119 cambios de vista, cinco cambios de distrito, save/load correcto, 1×/4× y cero errores/peticiones fallidas. Percentiles por minuto p50/p95 ordinarios rondan 16,7/16,8 ms, pero hubo máximos de tarea/frame >1,5 s y PSS de procesos Chromium subió de 340 MiB a 1.829 MiB. Sin atribución concluyente a fuga ni a World3D: V16.4 CONDITIONAL; no se optimizó sin causa identificada. World3D permanece experimental. Acta:
  [V16.4](../docs/execution/phase-4/wp4-15-v16/04-renderer-stability.md); datos locales en `artifacts/qa-playtest/wp4-15-v16/04-render/`.
- V16.5 deja un paquete parcial de capturas reales de traslado, obra multiparcela, producción y ambas vistas del barrio piloto. Falta ciudad completa, centro cívico, suelo público, fin de campaña y contexto de barrios poblados; no está listo para declarar aceptación visual. Checklist V.d y estado **PENDING HUMAN** en [V16.5](../docs/execution/phase-4/wp4-15-v16/05-human-acceptance.md).
- V16.6 vuelve a pasar lint, typecheck, arquitectura, build, shared (81), web (511 PASS/4 skip) y simulation (703 PASS/22 skip). Repite E2E multidistrito y económico, smoke multiparcela, snapshot/canonical (12), 36 campañas y World3D 50 ciclos; el benchmark browser corto es SwiftShader headless. Decisión global: CONDITIONAL GO sólo para desarrollo; no release. Gate C BLOCKED: dos manifiestos de recursos bajo `apps/web/public/assets/ui/` declaran `not_stated`, fuera del alcance de `art:licenses:check`. Gate V.d humano PENDING. Acta: [V16.6](../docs/execution/phase-4/wp4-15-v16/06-final-gate.md).
- El árbol ya tenía dos JPG de golden y `firebase-debug.log` modificados; se preservan fuera de los
  commits V16. La rama sigue sin push ni merge. V.d humano y promoción World3D siguen pendientes.


## WP4.15-V15 — V15.0 baseline (2026-12-12)

- Baseline local: rama `wip/organization-headquarters`, HEAD `d44d3b50877dad1cdb87453e74e4d2900695c744`; `firebase-debug.log` ya estaba modificado y se preservó. Phaser 4.3.0 está fijado.
- Lint, arquitectura, typecheck, build, shared (81) y web (506; 4 omitidas) pasan. Simulación integral reproduce 685 PASS, 6 FAIL, 21 omitidas. Los fallos son mercado_del_norte/1, diez digests de tick-conservation en una aserción, urban-fabric y tres casos steelworks; no se tocaron reglas ni goldens.
- `smoke:vd-ux` pasa el flujo individual hasta colocación/cancelación/confirmación y se bloquea esperando `Elegir ubicación para 2 solares` en `scripts/vd-ux-smoke.mjs:546`. Capturas nuevas están en `artifacts/qa-playtest/wp4-15-v15/00-baseline/`; los goldens trackeados se restauraron.
- Referencias de arte 1.902/1.902 PASS. El presupuesto sigue FAIL por cuatro PNG mayores de 1 MiB. El entorno expone Intel UHD Graphics acelerada vía Mesa; V15.4 debe verificar el renderer de navegador y medirla.
- Acta: [V15.0 baseline](../docs/execution/phase-4/wp4-15-v15/00-baseline.md). Siguiente: V15.1A, reproducir y separar capa de UI/proyección/dominio antes de corregir.

### V15.1 — smoke multiparcela (2026-12-12)

- Causa del bloqueo V14 reproducida: el smoke esperaba `Elegir ubicación para 2 solares` antes de iniciar el ensamblado. El contrato de UI ofrece primero `Añadir 1 solar`; el control final aparece tras completar el conjunto. El helper también ocultaba fallos de acuse de compra.
- `pnpm smoke:vd-ux`: PASS, 27 pasos, 0 errores de página. Confirmó dos compras, selección de los mismos dos IDs únicos, 8 ubicaciones legales sobre la unión de 10 celdas, cancelación y ausencia de tick técnico en el mensaje de éxito. La acería de tres parcelas quedó sin probar en navegador: 0/3 comprables con la caja disponible.
- 28 tests web focalizados y el caso de simulación `guardar y cargar conserva parcelIds` PASS. Build PASS. No se alteró economía ni estado de dominio.
- Capturas locales 2/2 y 8 alternativas en `artifacts/qa-playtest/wp4-15-v15/01-multiparcel/`; los goldens trackeados se restauraron.
- La interpretación de V14.14 que vinculó el timeout de UX a geometría no se confirma para este bloqueo; V14.12 conserva sus fallos de acería independientes. Acta: [V15.1](../docs/execution/phase-4/wp4-15-v15/01-multiparcel-fix.md).
- Commits `9b43984`, `89e9972`; siguiente: V15.2A sobre los seis tests de simulación fallidos.

## WP4.15-V.14 — Phaser/World3D

- V14.00 baseline en `docs/execution/phase-4/wp4-15-v14/00-baseline-phaser421.md`: typecheck/build/web pasan; simulación 670/21/21, lint 63/20. Bench headless Chromium 60 s: frame p95 36,4 ms; no certifica GPU.
- El smoke de Art Lab quedó reconciliado en V14.04.0 con el runtime manifests y vuelve a pasar (17 edificios, 22 personajes, 8 estados de comparación, 60 sprites densos). El smoke core-loop y el golden visual siguen fallando por contratos/selectores anteriores al upgrade. Las capturas del Vite preexistente no tienen HEAD verificable; baseline visual parcial.
- V14.01 fijó Phaser `4.3.0` en package y lockfile. Typecheck, tests web (501/4 omitidos), build y arranque WebGL pasan. Bundle principal crece 6,0 % (7,8 % gzip); revisar esa regresión en V14.10. Acta: `docs/execution/phase-4/wp4-15-v14/01-upgrade-phaser430.md`.
- V14.02 verifica en runtime pan, zoom anclado, cuatro escalas, selección de parcela y ficha de Ayuntamiento; 55 tests focalizados pasan. Falta picking de agentes/espacios públicos y límites de cámara; las capturas V14.00 del Vite preexistente no valen como golden. Acta: `docs/execution/phase-4/wp4-15-v14/02-camera-picking-compatibility.md`.
- V14.03 compara render con/sin SDF en cuatro zooms; la diferencia es <0,1 %, sin artefactos, con 501 tests web y build PASS. SDF queda activo por defecto. Acta: `docs/execution/phase-4/wp4-15-v14/03-sdf-compatibility.md`.
- V14.04.0 actualiza el smoke de Art Lab para reflejar los manifests presentes y cuenta texturas Blender sólo después de crearlas; `pnpm smoke:art-lab` pasa. Commit separado de la implementación World3D.
- V14.04 implementa un laboratorio World3D optativo dentro de Art Lab. `pnpm typecheck`, `pnpm build` y `pnpm smoke:art-lab` pasan; tres aperturas/cierres y fallback sin WebGL pasan. Geometría proxy QA, no afecta gameplay. Acta: `docs/execution/phase-4/wp4-15-v14/04-world3d-lab.md`.
- V14.05 conecta el visor optativo a edificios/equipamientos del inspector desde la proyección; Chromium confirma Ayuntamiento `building_90003003`, caja estable, lifecycle 3/3 y picking de mapa tras cerrar. Build, typecheck, lint focalizado, ambos smokes y arquitectura pasan. Captura proxy revisada; sin modelo 3D aprobado. Acta: `docs/execution/phase-4/wp4-15-v14/05-world3d-integration.md`.
- V14.06 revisa capturas reales 2.5D por distrito, estado, zoom y HUD oculto, además de goldens de campaña desarrollada. Identifica grosor de selección variable con zoom como corrección inmediata; terrenos vacantes y escala huella/sprite requieren decisiones separadas. World3D sigue siendo visor proxy QA. Acta: `docs/execution/phase-4/wp4-15-v14/06-visual-audit.md`.
- V14.07 normaliza el ancho de contornos seleccionados por zoom; comparación 1440×900 en la misma celda a cuatro escalas, helper probado, 60 tests focalizados, typecheck/build/lint focalizado y smoke World3D pasan. Sin cambio en picking o economía. Acta: `docs/execution/phase-4/wp4-15-v14/07-overlays-and-selection.md`.
- V14.08 compara día/noche en el mapa real; entorno cambia de forma visible y caja se conserva, pero el equipamiento seleccionado en la nueva partida no muestra una fachada que permita validar luz nocturna. Golden nocturno previo no es pareja controlada. Sin cambio de render; bloqueada mejora de iluminación y se continúa fase independiente. Acta: `docs/execution/phase-4/wp4-15-v14/08-lighting-environment.md`.
- V14.09 revisa actividad visual y compatibilidad espacial; 45 pruebas pasan y 4 se omiten. No se reproduce colisión ni discontinuidad; no se ajusta densidad de vegetación sin comparación visual controlada. Acta: `docs/execution/phase-4/wp4-15-v14/09-urban-life.md`.
- V14.10 mide tres ejecuciones headless por modo: p95 mediano 40,0 ms con World3D apagado y 70,3 ms encendido; heap usado 199/212 MB. Frente a la medición única 4.2.1 (36,4 ms) el modo apagado queda +9,9 %. No se optimiza sin GPU representativa; el laboratorio sigue QA optativo. Acta: `docs/execution/phase-4/wp4-15-v14/10-render-performance.md`.
- V14.11 corrige 50 errores en 16 fuentes versionadas, en seis commits; `pnpm lint` y arquitectura pasan. Los 13 errores restantes pertenecen a cuatro archivos de sesión local ignorados por Git, preservados intactos y excluidos de ESLint; la deuda completa queda parcial. Acta: `docs/execution/phase-4/wp4-15-v14/11-lint-remediation.md`.
- Siguiente: V14.12, reproducir los fallos de simulación y corregir causas raíz por grupos.

## Cierre FASE 13 — Gameplay & Runtime Stability Gate

- Recomendación: **CONDITIONAL GO** para seguir desarrollo funcional/gráfico; no para release ni
  cierre de V.d. El playtest humano sigue pendiente.
- Typecheck/build, tests web (501), arquitectura, benchmark de simulación y benchmark Chromium
  acotado pasan; lint mantiene 63 errores/20 archivos. La suite integral se ejecuta completa y su
  lista final de fallos se compara con FASE 00 en el acta, sin afirmar suite verde.
- La campaña de FASE 12 completa 24 meses sin error del navegador, pero seed 1 termina con victoria
  rival. La matriz FASE 11 muestra dominancia de estrategia y producción rival ausente; balance no
  aceptado.
- FASE 13 ajusta sólo el nombre/expectativa de un test financiero para reflejar que la IA no vende
  una parcela con colateral activo; regla FASE 10 sin cambios. No se registra una ADR nueva.
- Detalle, métricas y pendientes en
  [acta FASE 13](../docs/execution/phase-4/wp-gameplay-stability/13-gate-decision.md).

## Baseline Gameplay Stability (FASE 00, 2026-12-12)

- Rama/HEAD coinciden con `wip/organization-headquarters` / `3ffbc491`. Typecheck, build,
  tests web (490) y el check de arquitectura pasan. Las 27 pruebas dirigidas D-113/D-114 también
  pasan; lint reporta 63 errores en 20 archivos.
- La suite por defecto reproduce 22 fallos de simulation (647 pasan, 20 omitidos), mismo total
  que D-113. La [matriz nominal y los límites de atribución](../docs/execution/phase-4/wp-gameplay-stability/00-baseline.md)
  registran la evidencia. Esta coincidencia no cierra las causas raíz.
- D-113 (cadencia/coalescencia Worker/UI), `ReleaseCrew`, `SetProductionPaused` y cierre de campaña
  pasan sus pruebas focalizadas. El test completo tardó casi 20 min; benchmark, balance y navegador
  real siguen separados y sin ejecutar en FASE 00.
- FASE 01 aisló una expectativa S0.5 obsoleta tras D-110: al liberar mantenimiento, el agente debe
  regresar a su sede. El test ahora comprueba `return_to_base` y `returningToBase`; no cambian reglas
  del motor. Los siete tests de ciclo de vida pasan y los archivos del contrato de retorno pasan en
  ambos órdenes para los casos seleccionados.
- Los otros 21 fallos de FASE 00 siguen abiertos e individualizados en la matriz; no se alteraron
  fixtures ni digests. Evidencia en
  [acta FASE 01](../docs/execution/phase-4/wp-gameplay-stability/01-baseline-failures.md).
- FASE 02 instrumenta la partida jugable en Chromium con una seed fija y compra de parcela. En una
  verificación de 6 s, el ritmo observado fue 19,86/79,20/157,66 ticks/s a 1×/4×/8×; en 4× y 8×
  hubo coalescencia de proyecciones, ya drenada tras pausar. No se midió soak ni interacción HUD
  durante la ventana. Instrumento, límites y procedimiento en
  [acta FASE 02](../docs/execution/phase-4/wp-gameplay-stability/02-browser-observability.md).
- FASE 03 confirmó que el cliente retiene un único payload visual pendiente y coalesce una ráfaga al
  tick más reciente; las respuestas correlacionadas de compra, guardado, cambio de distrito y error
  sobreviven a la ráfaga. Se corrigió un callback `setTimeout` que podía entregar proyección después
  de destruir el cliente. No se añadió contrapresión de protocolo. Suites Worker/client: 21/21 en
  ambos órdenes. Evidencia y límites en
  [acta FASE 03](../docs/execution/phase-4/wp-gameplay-stability/03-worker-backpressure.md).
- FASE 04 comparó ventanas activas de 30 s en Chromium headless: 19,94/79,81/159,29/318,01 ticks/s
  para 1×/4×/8×/16× (99,38–99,76 % nominal). La prueba de runtime conserva ticks y estado canónico
  al comparar tandas con avances de un tick; el p95 de trabajo del callback llega a 57,6 ms en 16×.
  La visibilidad oculta no se logró reproducir y queda abierta; no se atribuye al juego ninguna
  afirmación de throttling de fondo. Evidencia en
  [acta FASE 04](../docs/execution/phase-4/wp-gameplay-stability/04-effective-speed.md).
- FASE 05 muestra en el HUD la velocidad solicitada y, sólo con desviación sostenida ≥15 %, la
  tasa observada sobre métricas cada 20 ticks. Órdenes presentan «en cola» hasta `RequestSucceeded`
  con tick o `RequestFailed`; Chromium comprobó pausa, reanudación, rechazo, guardado/restauración y
  arranque limpio tras reload. La tasa es una observación temporal de sesión, no estado persistente.
  Pruebas focalizadas: 20/20 PASS. Evidencia y límites en
  [acta FASE 05](../docs/execution/phase-4/wp-gameplay-stability/05-runtime-feedback.md).
- FASE 06 unifica `financials.equity` y el score de campaña en `calculateOrganizationValuation`:
  caja + inventario al precio efectivo + suelo a mercado + mejoras completas por condición, menos
  deuda viva. Las obras abiertas no se revalúan; ruina conserva suelo y pierde valor de mejora. El
  desglose es aditivo/opcional en la proyección, sin migración de snapshots; rival sólo se calcula
  al cierre. 23 pruebas focalizadas pasan. Tres diferencias de canonicalización/snapshot siguen
  como baseline de FASE 00. Detalle en
  [acta FASE 06](../docs/execution/phase-4/wp-gameplay-stability/06-canonical-valuation.md).
- FASE 07 confirma que el marcador se revela sólo al tick 864.000 (fin del mes 24), usa la
  valoración canónica y permite continuar sin parar la simulación. La UI separa importes de
  recuentos; la prueba cubre victoria, derrota, empate y cierre de pantalla. Según el ritmo medido
  en FASE 04, el cierre tarda ~12 h a 1×, 3 h a 4×, 90 min a 8× o 45 min a 16×; los 24 meses no
  cambian. Al cargar una campaña terminada vuelve a aparecer el resultado porque su cierre es local
  a la UI y no persistido. 8 pruebas focales, lint y typecheck pasan; no hubo aceptación visual
  humana. Evidencia en [acta FASE 07](../docs/execution/phase-4/wp-gameplay-stability/07-campaign-result.md).
- FASE 08 reproduce que la selección rival inspecciona sólo la primera vacante por ID: un taller
  incompatible puede ocultar un hogar libre compatible con una vivienda posterior. El motor añade
  diagnóstico interno de vacantes (sin oferta, incompatible, compatible, no operativo), elegibilidad
  diaria/cooldown y rechazo del dispatcher en `lastFailureCode`; la proyección completa no publica
  el motivo ni la acción rival. La fase no cambia demanda, balance ni algoritmo de selección. 18
  pruebas de diagnóstico/proyección, 25 de diagnóstico/facciones, lint y typecheck pasan. Ver
  [acta FASE 08](../docs/execution/phase-4/wp-gameplay-stability/08-rival-vacancy-diagnosis.md).
- FASE 09 sustituye la búsqueda en la primera vacante por parejas legales edificio/tenant ordenadas
  por ID. Comprueba operativo, capacidad, contrato libre, preferencia, distrito y presupuesto al
  `askingRentFor` vigente; `AssignTenant` sigue pasando por el dispatcher. La prueba ocupa la segunda
  vivienda cuando el primer taller es incompatible y reproduce el resultado para mapas invertidos
  y perfiles conservador/expansionista. Presupuesto/distrito insuficientes o demanda incompatible
  dejan las vacantes intactas, sin crear hogares ni caja. Selección/diagnóstico: 10 pruebas PASS;
  dos pruebas adicionales de memoria/determinismo, lint y typecheck. Ver
  [acta FASE 09](../docs/execution/phase-4/wp-gameplay-stability/09-rival-tenant-selection.md).
- FASE 10 midió una campaña natural de seed 17 a seis cierres: la vacancia cayó de 100 % en M1
  a 0 % en M2 y el rival cerró M6 con 2.398 u. y deuda viva 600 u.; no hubo coste de producción
  recurrente. En un estrés reproducible con 100 % de vacancia, sin tenant legal y suelo ocioso tras
  dos cierres, antes iniciaba otra obra y caía de 4.000 a 1.000 u. Ahora suspende expansión y vende
  con `SellParcel` por el 85 % de mercado (una vez/mes), sólo si no hay pareja elegible ni reparación
  necesaria. El dispatcher conserva el precio real, dos perfiles mantienen edificios/vacantes y no
  se crean caja ni tenants. Seed 17 normal conserva sus seis cierres; cuatro pruebas, lint y
  typecheck pasan. Ver
  [acta FASE 10](../docs/execution/phase-4/wp-gameplay-stability/10-rival-economic-adaptation.md).
- FASE 11 ejecutó 96 campañas deterministas de seis meses: cuatro seeds, perfiles de ciudad de 1/3/9
  distritos, dos perfiles rivales y cuatro estrategias del jugador. `delegated_balanced` tuvo mayor
  patrimonio en los 24 pares; `delegated_deferred` también produjo rentas y ocupación. `passive` y
  `maintained` no ocuparon unidades en esta matriz. No hubo impagos ni violaciones de invariantes;
  el rival no construyó instalaciones productivas. 50/96 cierres rivales no tuvieron renta ni
  transacción económica en el último mes, proxy que no demuestra bloqueo de IA. Dataset, hash y
  límites en [acta FASE 11](../docs/execution/phase-4/wp-gameplay-stability/11-playable-balance.md)
  y su JSON reproducible. No se cambiaron parámetros de balance.
- FASE 12 ejecutó UI real con seed 1, ciudad de un distrito, rival expansivo y 12.000 u.: compra,
  vivienda, cuadrilla, ocupación, planta de cemento, Finanzas, consulta rival, pausa/velocidad,
  save/load y consultas de ciudad. Cerró 24 meses a 16× en 43:55; 77 heartbeats respondieron al
  HUD (mediana 3,75 s), heap Chromium 304–386 MB, cero page errors y cero fallos de red posteriores
  al arranque. El rival superó al jugador; no se alteró balance. El guardado conservó caja,
  inventario e inmueble, y el reloj reanudó automáticamente 36 ticks antes de pausar. Evidencia
  JSON y capturas en [acta FASE 12](../docs/execution/phase-4/wp-gameplay-stability/12-browser-playtest.md).

## Movimiento ambiental del mapa (2026-12-11)

- Coches en circulación y paseos de ciudadanos/profesionales se derivan de la geometría observada
  y se animan en Phaser. La pausa congela la fase; la velocidad visual sigue 1×/2×/4× y queda
  limitada a 4× para 8×/16×. Aparcamientos de edificios y patios permanecen estáticos;
  cuadrillas y economía siguen bajo el reloj autoritativo. Sin cambio de snapshot ni `GameState`.
- Pruebas focalizadas de rutas, carriles, obstáculos, pausa y tres distritos generados pasan.
  Chromium verificó coches y peatón moviéndose en un barrio, pausa estable y cambio de vista
  de Barrio del Umbral a Patios Centrales con 4→2 coches móviles y cero errores de página.
  Captura y SHA en `docs/art/WORLD-VISUAL-FOUNDATION.md` §7. Patios Centrales no proyecta
  espacios públicos ni profesionales al inicio, por lo que allí no hay peatón ambiental.
- FPS observados en Chromium headless con rasterizador de software: 5–6; no hay comparación
  equivalente previa para atribuir un cambio al movimiento. Próximo paso: revisión visual humana
  y medición comparativa de rendimiento en un navegador con GPU.

## Configuración de partida (2026-12-09)

- Generador v6: los equipamientos, parques y plazas reservan como máximo un cuarto de su manzana;
  la superficie restante se ofrece como parcelas privadas. En partidas de 1 y 3 barrios se
  completa el programa municipal; todos los tamaños garantizan una colocación legal inicial para
  cada tipo privado o fallan explícitamente tras reintentos deterministas. Cinco semillas por
  tamaño y 51 pruebas focalizadas pasan; una partida v5 real se restauró y reserializó conservando
  su geometría. Captura Chromium de 1 barrio: 7 edificios, 2 espacios públicos, sprites cargados,
  sin errores de página. Ver enmiendas D-088/D-092.

- Ajuste visual verificado en Chromium: portada con emblema de ciudad y cuatro ayudas `?` de
  sección; HUD de Día claro con Cartera legible. La franja técnica del worker se oculta al
  iniciar y cargar. Typecheck y lint focalizado pasan; los smokes que buscan literalmente el
  antiguo mensaje del worker requieren actualizar su selector.

- La portada exige iniciar explícitamente; Inicio rápido usa 1 barrio, 12 000 u., seed 1 y rival
  prudente. El arranque manual ofrece 1/3/6/9/12 barrios, caja, seed y rival prudente/expansivo.
- El HUD distingue Guardar local, Exportar JSON y Restaurar. Chromium verificó inicio, guardado,
  descarga y restauración de 1 y 3 barrios. Pendientes: balance del barrio único compartido con
  el rival y rendimiento prolongado.
- El HUD descarga un SnapshotV3 JSON. La portada importa un archivo descargado o un slot local
  y ofrece continuar o copiar seed, perfil, caja y rival para crear otra partida. Los metadatos
  nuevos son opcionales para restaurar guardados v3 anteriores.
- Verificados typecheck, build, lint focalizado, pruebas de generación/restore/proyección 6/9/12 y navegación Chromium
  de portada, inicio rápido, 9 zonas, descarga, importación y continuación de 12 zonas sin errores
  de página. Pendientes: balance y rendimiento de partidas largas en cada tamaño, aceptación
  visual humana. `pnpm smoke:vd-ux` progresa por portada, HUD, compra y catálogo, pero falla
  en el fantasma de colocación (el mismo fallo ya documentado en la verificación UI v2 anterior).
  `pnpm smoke:phase2` llega a `worker-connected` tras la nueva portada, pero el harness antiguo
  busca un botón `4×` que el HUD actual ya no muestra. Falta actualizar ese harness y repetir
  el resto de smokes de gameplay.

## Interfaz caricaturesca y mapa global (UI v2, 2026-12-01)

- La integración usa el kit original `docs/art/landlord-ui-art-kit-v1/`: 45 SVG de iconos y 16 PNG
  transparentes de personajes en runtime, con su procedencia y hashes en
  `apps/web/public/assets/ui/landlord-illustrated/v1/provenance.json`. La plantilla del usuario
  orienta el tono, sin copiar IP ajena. Los iconos conservan las botoneras; los personajes aparecen
  en hubs expandidos y en el asesor contextual de obra. Las fichas de edificio muestran la miniatura
  real del activo y el icono de sección.
- Los hubs de Gobierno, Finanzas y Cartera usan retratos con contexto semántico. Seis retratos
  independientes reemplazan recortes de atlas donde hay correspondencia; los cuatro roles sin
  equivalente conservan fallback explícito. No se convierte al rival inmobiliario en mafioso.
- El minimapa plegable muestra los nueve distritos, nombres completos en hasta tres líneas, rol
  resumido y cifras proyectadas. Ratón y teclado cambian el distrito observado mediante el selector
  existente y actualizan la proyección Phaser. El panel Ciudad conserva su análisis detallado.
- Verificación de partida real y revisión visual: nueve capturas diurnas/nocturnas a 1366×768 y
  1920×1080, con edificio y cuadrilla reales; 8 agentes proyectados, cero errores de página, mapa
  plegable, selección por ambos métodos, cierre contextual con Escape y navegación compacta a 640 px.
  Evidencia y SHA-256: `docs/art/golden/illustrated-ui-v2/manifest.json`; informe:
  `docs/art/golden/illustrated-ui-v2/IMPLEMENTATION-REPORT.md`.
- `pnpm --filter @landlord/web typecheck`, 479 pruebas y lint focalizado pasan. La compilación aún
  advierte que el bundle principal supera 500 KB. `pnpm smoke:vd-ux` sigue fallando en el paso de
  colocación (`no se ve el fantasma`), fuera de los archivos de render modificados; la secuencia de
  captura UI v2 sí completó colocación y obra. `art:binaries:check` conserva fallos de presupuesto
  en cuatro imágenes que ya estaban versionadas antes de esta tarea; ver informe.
- Sin cambios en simulación, proyección autoritativa ni guardados. La distribución comercial del
  paquete de arte necesita confirmar licencia: el kit no trae archivo de licencia separado.
  Estado: `GO VISUAL REVIEW`; aceptación estética final del usuario pendiente.

## Sedes operativas (D-110; activación visual 2026-11-26)

- El contrato vigente es `SnapshotV3`, protocolo 3 y `ViewProjectionV3`. Los guardados v2 se listan
  como incompatibles y no se migran ni se borran automáticamente.
- `headquarters` es un tipo construible para organizaciones iniciales, con variantes persistidas
  `cupola` y `courtyard`, solar de dos parcelas/16 celdas, huella 4×2, coste 4 500, recursos 4/8/2,
  trabajo 96 y cero capacidad/renta. Mantenimiento e impuestos siguen activos.
- Las bases iniciales usan los spawn anchors como local provisional. La sede terminada define entrada
  principal/de servicio; los agentes operativos regresan por A* y el grafo de gateways. Se publica
  presencia y regreso para ocultar a quienes están dentro de la base. Desde la corrección del
  2026-11-27, el avatar sigue visible durante el retorno aun cuando la obra ya no exista y el
  estado es `moving` hasta la llegada.
- La ficha de la sede funciona como centro de control de su organización para toda la ciudad:
  cartera, plantilla, mantenimiento, seguros y finanzas. `economy.organizationOverview` agrega
  activos de otros distritos; el resultado mensual usa los movimientos registrados existentes.
  La ficha de un edificio ordinario mantiene sus acciones y métricas locales, además de los
  indicadores de caja y deuda de cartera ya existentes.
- Identidades: jugador `#4DB6AC` y rival `#D97757`; el azul queda reservado al municipio.
- Las variantes `headquarters_cupola`, `headquarters_courtyard` y `cleaning_depot` quedaron aprobadas,
  promovidas en día/noche y verificadas en la ciudad Phaser real el 2026-11-26. Evidencia técnica y
  capturas: `docs/execution/phase-4/catalog-closure/05-verification.md` y
  `docs/art/world-activation-2026-11-26/manifest.json`.

## Rama y arquitectura jugable

- Rama de trabajo activa: `wip/organization-headquarters`, HEAD `9c97a4c` al 2026-12-01 (alineado con
  `origin/wip/organization-headquarters` al revisar). Los cambios recientes incluyen preflight de
  solares legales (D-097) y activación de personajes/edificios aprobados. No asumir que `main` refleja
  el código vigente ni integrar a `develop` o `main` sin revisión humana.
- Simulación TypeScript pura y determinista; Phaser/React sólo consumen `ViewProjectionV3`.
- El estado autoritativo pertenece al motor. `Math.random()` no entra en dominio.
- El MVP sigue siendo single-player: comprar terreno → producir → construir → ocupar → caja →
  competencia → riesgo → respuesta política.

## Ciudad y carreteras

- La ciudad contiene nueve distritos. La identidad espacial es siempre `districtId + cell`.
- El eje (`RoadSegment`, `map.roads.cells`) es conectividad/topología. El corredor es suelo físico
  vial derivado y no edificable; no es obstáculo de A*.
- Sólo existen `RoadTopology.derivationVersion` 2 y 4: v2 es eje de una celda; v4 persiste
  `roadSectionVariant` (`full` o `ave3`). v3 se rechaza al cargar.
- La jerarquía compartida de clases es `street < avenue < motorway`.
- La sección publicada conserva rol, perfil, eje y `laneSense`; vehículos presentacionales respetan
  `forward`/`backward` y sólo el carril `both` escoge sentido determinísticamente.

## Edificios y solar

- Hay 17 BuildingTypes: 15 baseline `runtime_exact`, `headquarters` resuelto a
  `headquarters_cupola/courtyard` y `cleaning_depot`; los tres nuevos tipos visuales están promovidos
  con seis estados, cuatro orientaciones y dos moods (432 variantes por manifiesto). Los assets
  legacy `bld_*` no son ruta de gameplay.
- Un complejo multi-parcela conserva `parcelIds` canónicos: permisos, ruina, venta, colateral,
  snapshot y proyección usan el conjunto completo.
- Si `siteRequirements.requiredParcels > 1`, cada candidata legal ocupa físicamente cada parcela
  requerida. UI, IA y autoplacement consumen el mismo enumerador.

## Personajes

- Catálogo canónico: 14 variantes Kenney, 14/14 runtime-ready. WP-CHAR-04 completó smoke 14/14 roles
  y 28/28 frames con 1.528 comprobaciones, y `batch-03` validó 504 frames con 13.894 comprobaciones,
  0 errores y 504 hashes únicos. El catálogo visual generado cubre 17/17 edificios y 14/14 personajes.
- Luis aprobó globalmente los 14 personajes y la configuración B (34 px/zoom 1×) el 2026-11-26. Los
  504 frames están promovidos en día/noche y verificados en la ciudad real; la escena usa caché
  LRU de 96 MiB y calibración por frame. La LRU protege texturas aún asignadas a sprites activos;
  si no hay grupos inactivos que expulsar, el presupuesto se trata como blando. Rocketbox permanece
  sólo como fallback legacy.

## Sistemas implementados

- Producción, alquileres, deuda, impuestos, mantenimiento, seguros, servicios, mercado de vivienda
  y empleo agregado, IA rival, facciones, reputación, política municipal y automatización.
- Facilities recorren el grafo vial; la cobertura se deriva de edificio operacional y capacidad.
- La limpieza sigue siendo radial por distrito; un depósito municipal operativo suma 6 celdas de
  radio y el baseline sin depósito permanece exacto (D-112).
- Snapshots V3, canonicalización y digests protegen determinismo; v2 no tiene migración.

## Hardening de integración (2026-11-12, rama wip/vh-world-visual-foundation)

- **D-106 cerrada.** Un solar `marketable` es accionable por la misma regla autoritativa de
  colocación que usan comando/UI/IA/automatización (`evaluateActionableSite` = contrato de solar +
  enumeración de huellas, incluida participación multi-parcela). El residuo sin jugada legal se
  fusiona con el vecino compatible de mayor borde compartido (veto morfológico del tejido, anclas
  preservadas) y se reevalúa; sin salida, queda público. La corrección provisional que reclasificaba
  todo solar sin proyecto individual quedó sustituida.
- **Gate B:** barrido de 60 seeds (`pnpm placement:reachability`): 0 solares marketable sin jugada
  legal, 0 complejos multi-parcela que no tocan todas sus parcelas, y los 9 tipos privados (incluida
  la acería) con ≥1 colocación legal ciudad-global en cada seed. `createCity` garantiza la acería
  recompone el primer distrito industrial que pueda hospedarla (`STEELWORKS_SITE_MISSING`).
- **Gate C:** aceptación vial v2/ave3/full/motorway (roles, laneSense, medianas, intersecciones,
  costuras mixtas) y auditoría de consumidores: cobertura y valor leen el corredor en v4. Corregido
  el sentido publicado de una celda de eje cubierta por un perfil mayor (conserva su sentido central).
- **Gate D:** pixel QA sobre la app real (Phaser): 27 capturas de distrito + 5 detalles + 3 contact
  sheets regeneradas y 8 capturas viales dirigidas (avenida h/v con mediana, intersección, costura
  v2↔v4, autovía de 7 vía fixture QA de presentación `?qaRoads=motorway`, etiquetado). Revisadas una a
  una; 0 pageerrors.
- **Gate E:** `pnpm gameplay:acceptance`: campaña headless con comandos reales (compra, 9 tipos
  privados + acería multi-parcela, cuadrillas con traslado, materiales, alquiler con renta, reparación,
  incendio→ruina→ClearRuin, save/load idempotente, automatización). 15 tipos en la ciudad; determinismo
  verificado. Evidencia: `docs/execution/phase-4/gameplay-acceptance.json`.
- **Gate F:** `balance:playable`, `services:balance` y `system:cost:monthly` en verde. La dominancia de
  `delegated_deferred` (16/16 por caja) y el cierre mensual fuera del presupuesto p95 de D-065 siguen
  siendo señales/deuda preexistentes, no regresiones de este hardening.
- **Deuda declarada no cerrada:** playtest humano de V.d (`PENDING HUMAN PLAYTEST`), escala del
  programa municipal bajo desarrollo extremo, orientación física no representada (P2), y el
  no-determinismo raster byte-level de Blender (V.i). Ver KNOWN-GAPS.md.

## V.d-UX.S · estados del activo sobre el mapa (2026-11-16, `develop`)

- D-107 ejecutada en `develop` (commits locales, **sin push**). Los seis estados que el mapa no
  pintaba —gravamen, atraso/impago/subasta, mejora, ocupación y vacancia, póliza vencida o ausente,
  mantenimiento atrasado— son ahora legibles con cuatro canales derivados: badge (accionable), placa
  de parcela (pasivo), marca de fachada (logro) y capa de datos (lectura masiva).
- `BuildingAssetState` sigue cerrado en cuatro valores: ningún estado nuevo es textura ni estado de
  mundo. Todo se deriva en la puerta pura `apps/web/src/ui/asset-status.ts` desde `ViewProjectionV2`;
  la escena sólo pinta, y el hover de la placa no añade capa interactiva.
- `unknown` ≠ `none` es contrato: de un activo ajeno no se infiere carga, ocupación ni cobertura.
- Tres excepciones mínimas al dominio, cada una con bug demostrado y test: E1 `CancelInsurance`
  acepta `active|lapsed` (una póliza vencida ya no es un callejón sin salida); E2 las alertas
  publican `reason` y `buildingId` (el `id` deja de ser contrato); E3 la póliza termina con el
  colapso y el contrato huérfano desaparece con el desescombro, mientras los **claims se conservan**.
  Cero migración de snapshot.
- Regla de encuadre vigente: **no se oculta un bug de dominio tras la etiqueta «presentación pura»,
  y no se inventa una regla económica para que la UI sea más cómoda.**
- El presupuesto de rendimiento del 5 % no es evaluable en FPS con rasterizador de software (~12 FPS;
  cuantún ≈ 8 %): se gatea el frame-time con brazo de control y la cola queda registrada. Ver
  `docs/execution/phase-4/vd-ux-s-asset-status-2026-11-16.md`.

## V.j · catálogo diurno completo y procedencia del grade (2026-11-18, `develop`)

- **D-108 ejecutada y publicada** (`1bdeb5d..835982c`, docs en `6d6ffad`). Cada variante del catálogo
  declara en el manifiesto runtime qué mood la horneó (`moodId`), desde la procedencia del candidato
  hasta el tipo compartido, y la promoción **aborta** si ese dato falta. El runtime sirve el lote
  diurno completo: **288 `day_civic` + 72 `day_industrial`** (ladrillera, cementera y acería), 0
  variantes sin mood, 0 PNG ausentes y 0 SHA divergentes contra disco.
- `day_industrial` es hijo de `day_civic` y baja sólo dos bandas (`near_white_trim` 0,80→0,50 y
  `facade_blue_grey_to_warm_stone` 0,72→0,60). Recorte duro medio 2,87 %→0,51 %, máximo 1,57 %,
  `compositionSignature` idéntico en las 72: es arreglo de grade, no de geometría. `market_hall` se
  queda en `day_civic` porque no recorta.
- El lote nocturno quedó íntegro (360 PNG, concat-SHA `3b5614f1…`, 407 433 618 B) y la reversión sigue
  siendo un comando: promocionar `docs/art/quality-vj/batch`.
- **Corrección de estado (2026-11-26):** `IsometricSpikeScene.setVisualMood` sí conmuta sprites.
  Los manifiestos diurno y nocturno contienen 432 variantes reales cada uno, incluidas sedes y
  depósito, y el selector vuelve a resolver la variante del mood elegido. La afirmación anterior de
  que sólo cambiaba fondo/terreno quedó obsoleta.
- Tres gates de arte siguen rojos y **no son de esta fase**: `art:external:check` (drift del golden ya
  versionado), `art:coverage:audit:check` (informe desfasado en HEAD) y `art:staging:validate`
  (procedencia de 7 fuentes originales + el PNG de spike irrecuperable). Detalle en KNOWN-GAPS.md.

## D-111 · maqueta urbana material — piloto A/B en curso (2026-11-19)

- La interfaz y el terreno alternan entre `graphic_civic` (control) y
  `material_maquette_candidate` con `?artQa=1`; el estado sólo vive en URL/DOM y no se guarda en
  `GameState`, snapshots ni `localStorage`. Cambiar de dirección no envía comandos de simulación.
- `graphic_civic` se restauró como baseline explícita. La candidata usa tokens HUD y superficies de
  terreno aislados por dirección; los controles QA no aparecen en el HUD normal.
- `pnpm art:direction:capture` captura día/noche de ambos brazos a 1440×900 y registra cámara,
  SHA-256 y errores de página en `docs/art/material-maquette-spike/ab/manifest.json`.
- `pnpm art:building-style:validate:test` prueba `night_civic`, `day_civic`, `day_industrial`, la
  herencia, overrides por banda, perfiles inexistentes, ciclos y bandas inválidas.
- Hay tres muestras versionadas del Composer (`row_house`, `mixed_tenement`, `warehouse`, seed 1010)
  y cuatro capturas A/B del terreno/HUD. Las muestras reutilizan la gramática vigente; sólo evalúan
  variación y procedencia. Falta la revisión humana en ciudad a varios zooms/estados; no hay assets ni
  efectos promovidos.

## Bloqueos y gates pendientes

- Playtest humano V.d sigue pendiente; los smokes y el gameplay automático no lo sustituyen.
- No integrar ni empujar sin revisión humana. `develop` se empujó el 2026-11-18 por orden explícita del
  responsable; `main` no se ha tocado.
- No introducir nuevas features, tráfico simulado, backend o nuevas perspectivas durante este gate.

## WP4.15-V.14 — Cierre V14.14 (2026-12-12)

- Phaser 4.3.0 está instalado. World3D sigue como laboratorio e inspector experimental optativo;
  el mapa de juego mantiene el render 2.5D. El grosor de selección ahora compensa el zoom.
- La suite web queda en 506 PASS/4 omitidas; shared 81 PASS; lint, typecheck, arquitectura y build
  pasan. El smoke del bucle de juego completa 15 pasos sin errores de página. El smoke UX avanza
  hasta la colocación multiparcela, donde la UI no ofrece acción para dos solares.
- V14.12 pasó de 670/21/21 a 684/7/21 (PASS/FAIL/omitidos); el test de 60 seeds pasa aislado con
  timeout ampliado, pero la suite completa no se repitió con ese límite. La simulación sigue FAIL.
  Ver [remediación](../docs/execution/phase-4/wp4-15-v14/12-simulation-remediation.md).
- Benchmark headless de 60 s: Chromium p95 39,9 ms sin World3D y 73,1 ms con él; Firefox p95 20/21
  ms. Ninguna métrica acredita por sí sola el rendimiento en GPU física. Tres ciclos de World3D
  no muestran aumento de heap en las muestras disponibles.
- Decisión: CONDITIONAL GO sólo para continuar desarrollo; NO GO para release/promoción. World3D
  permanece optativo, la aceptación visual humana está pendiente y el gate binario falla por cuatro
  PNG versionados sobre 1 MiB. Acta: [V14.14](../docs/execution/phase-4/wp4-15-v14/14-final-gate.md).

## WP4.15-V15 — V15.2A diagnóstico de simulación (2026-12-12)

- V15.1 corrigió el smoke multiparcela: el script inicia el ensamblado desde `Añadir N solares`,
  espera confirmación de compra y selecciona exactamente los IDs comprados. El smoke UX pasa 27
  pasos; la construcción de acería de tres parcelas no es asequible en esa partida de browser y no
  se inyectaron recursos. Commits: `9b43984`, `89e9972`, `a6d40da`.
- Dos invariantes de pruebas se alinearon con reservas públicas que continúan dentro de su manzana;
  no se alteró lógica de producción. Pasan los dos casos focalizados de topología/partición.
- Las pruebas de acería ahora usan geometría capaz de alojar la huella declarada 4×3, y las seeds
  seleccionan conjuntos con candidatos autoritativos. Pasan los casos L, rival y seeds 1/42/2026.
- `tick-conservation.test.ts`: R0 confirma un único archivo/una prueba fallida por diez digests
  deterministas. R1 atribuye dos diferencias no económicas al estado `moving` de regreso a sede
  (D-110, primer commit `54c1b0e`) y el cambio posterior de los diez a la generación v6 (`5a4fb40`);
  además se localizan resultados rivales económicos en `ed9e3d7`. R2 halló que los 4.300 u. cabían
  en caja y reserva, pero no había cuadrilla rival en el distrito: las obras no podían avanzar. El
  controlador sólo inicia mejoras con cuadrilla local libre; registra el fallo si el despacho
  posterior no puede asignar la obra, conservando el site y sus reservas. La comparación completa
  concilia los diez estados y todos los efectos económicos: compras, impuestos, construcciones,
  materiales, deuda y resultados de fuego. Tras autorización condicional se actualizaron únicamente
  los diez `expected`; escenarios y aserciones se preservaron. Dos capturas y dos pruebas de digest
  independientes reproducen los nuevos valores.
- V15.2 **PASS**: simulation 694 PASS/21 omitidas, shared 81 PASS, snapshots/canonicalización 35
  PASS, lint, typecheck, arquitectura y `git diff --check` pasan. `pnpm format:check` global señala
  60 archivos (incluye archivos no modificados y dos hunks preexistentes de `systems.ts`); no se
  aplicó formateo masivo. Commit local `be4291c37f6887d2bd36512ead58461ff44f4faa`. Acta:
  [02R](../docs/execution/phase-4/wp4-15-v15/02r-digest-reconciliation.md).
- V15.5 termina **CONDITIONAL**: el recorrido de un distrito y el cierre de campaña pasan; el
  recorrido de nueve distritos se detiene porque la UI no puede trasladar cuadrillas. Préstamos,
  garantías, seguros, mantenimiento, pausa productiva y exportación/importación no quedaron
  verificados. El resultado rival de seed 1 no permite concluir equilibrio. Ver [aceptación gameplay]
  (../docs/execution/phase-4/wp4-15-v15/05-gameplay-acceptance.md).
- V15.6 verifica funcionalmente el cambio 2.5D ↔ World3D para un barrio: selección, compra,
  persistencia de proyección en pausa, guardado/restauración, diez ciclos y fallback WebGL. Se mide
  en Chromium headed sobre Intel UHD; el muestreo corto de frame time y el heap variable no permiten
  certificar rendimiento ni ausencia de retención a largo plazo. La geometría sigue siendo proxy;
  2.5D permanece predeterminado. Ver [gate dual](../docs/execution/phase-4/wp4-15-v15/06d-dual-renderer-gate.md).
- Gate final V15.7: **CONDITIONAL GO para desarrollo, NO GO para release/promoción**. V15.2 pasa;
  V15.5 y V15.6 conservan límites explícitos y V.d requiere revisión humana real. Los recursos con
  licencia `not_stated` siguen fuera de cualquier distribución sin autorización suficiente. Ver
  [decisión final](../docs/execution/phase-4/wp4-15-v15/07-final-gate.md).
- Evidencia previa: las excepciones D-081 de los cuatro PNG y la medición headed de GPU quedaron
  cerradas en V15.3/V15.4. World3D sigue experimental y no se promociona al modo principal.
  Evidencia V15.2: [acta](../docs/execution/phase-4/wp4-15-v15/02-simulation-remediation.md).

## WP4.15-V15 — V15.3/V15.4 (2026-12-12)

- D-081 pasa tras la autorización del usuario para cuatro excepciones nominales, registradas con
  path, bytes y SHA-256. `maxBinaryBytes` sigue en 1.048.576; `pnpm art:binaries:check` pasa en
  2.081 archivos. No se reemplazaron fuentes ni se alteró licencia/promoción runtime. Acta:
  [V15.3](../docs/execution/phase-4/wp4-15-v15/03-binary-budget.md).
- Benchmark headed Chromium informa ANGLE sobre Intel UHD Graphics CML GT2, Mesa 25.2.8; aceleración
  física confirmada. Nueve corridas de 30 s: p95 mediano 17,6 ms en 2.5D, 20,7 ms World3D abierto,
  20,3 ms después de tres ciclos y cierre. Cero errores de página, fallos save/load o divergencias.
  Un outlier 2.5D de 75,3 ms queda preservado y no se atribuye al renderer.
- PSS del árbol Chrome en una medición por modo: 1.083 GB 2.5D, 1.104 GB World3D y 1.090 GB tras
  ciclos/cierre. Lecturas puntuales; no se certifica soak ni VRAM. No se aplicaron optimizaciones
  de producto. Acta: [V15.4](../docs/execution/phase-4/wp4-15-v15/04-gpu-benchmark.md).
- La suite completa inicial terminó con dos archivos fallidos antes del cierre V15.2. El fixture
  rival de dos parcelas se corrigió a dos parcelas 5×5; el archivo multiparcela pasó 33/33. La
  aserción de digests fue conciliada y rebaselined bajo autorización condicional; la verificación
  final de V15.2 y sus conteos están registrados arriba y en 02R. Este apunte conserva el resultado
  histórico previo, no el estado vigente de la suite.
