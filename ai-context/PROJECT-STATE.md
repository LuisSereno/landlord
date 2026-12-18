# Estado actual

Fecha de consolidación: 2026-12-14.

## WP4.15-V18 — cierre técnico de estabilización V14–V18 (2026-12-14)

V18.1 amplió la instrumentación opt-in y ejecutó 30,67 min/60 cambios 2.5D ↔ World3D en Chromium headed. En 30 retornos a 2.5D seguidos de GC explícita, las referencias observadas a `Phaser.Game`, objetos Texture y wrappers GL destruidos llegaron a cero; los canvases del `CanvasPool` global de Phaser permanecen como referencias reutilizables, reducidos a 1×1 cuando están libres. La PSS de renderer calentó de 93 MiB pre-game a ~1,3 GiB y osciló alrededor de una meseta alta, sin crecimiento monotónico en el tramo largo; la corrida aislada no certifica otros dispositivos ni VRAM.

La pausa de retorno quedó atribuida a `dress()` (1,17–1,35 s para 3.856 celdas). V18.2 conserva una sola imagen del suelo de gameplay entre montajes frescos, con clave que invalida cambios de plan, mood, dirección y dimensiones. En el ensayo comparable, la mediana de retorno 1× bajó de 3.033 a 1.221 ms (−59,7 %) en el código final, con hash exacto del suelo en 7/7 retornos finales a 1×/4× y cero errores. El arnés verificó las etiquetas de velocidad reales; el JSON largo V18.1 conserva su campo histórico codificado `[1,4]` aunque sus muestras fueron sólo 1×. La imagen retenida ocupa 32 MiB; PSS corta variable y VRAM sin medir limitan la inferencia de memoria.

El core loop real pasó 15 pasos sin errores; ocho capturas de cuatro familias y un par día/noche amplían la evidencia visual, sin sustituir el juicio humano. Gate C sigue bloqueado por seis errores de licencia/redistribución en tres conjuntos públicos. V.d humana sigue pendiente y la señal competitiva de 3/36 no se reejecutó ni se declara resuelta. El ciclo técnico V14–V18 queda cerrado con CONDITIONAL GO sólo para desarrollo y NO GO para release, 2.5D por defecto y World3D experimental. Evidencia y decisión: `docs/execution/phase-4/wp4-15-v18/00-scope.md`, `02-ground-cache-and-speed.md` y `03-final-gate.md`. V18.2 inició sobre `492ea14`, ya sincronizado con origin por un commit externo; este cierre no hizo push ni merge.

## WP4.15-V17 — cierre histórico de estabilización de producto

V17.0 repitió la baseline técnica sobre `f8c19fc`: lint/typecheck/arquitectura/build PASS; shared 81, web 511/4 skip y simulation 703/22 skip. La auditoría V17.1 de las 36 campañas atribuye la brecha extrema de `passive` a ocupación manual sin comandos de contratación en el guion; `delegated_balanced` reduce el déficit, pero no se demostró una regla incorrecta. No se alteró economía. V17.2 aisló una subida de PSS renderer y tres pausas >1,5 s ligadas temporalmente al retorno a 2.5D; la causa concreta sigue abierta. V17.3 amplió el guard de licencias a dos atlas UI y al kit ilustrado público; falla en seis puntos de derechos sin evidencia verificable. V17.4 pasó dos repeticiones headed de 50 ciclos World3D sin pérdida de selección; el timeout histórico no tiene causa demostrada. V17.5 conserva aceptación humana pendiente y capturas incompletas, aunque ya hay un par comparable 2.5D/World3D. V17.6 reparó el arnés opt-in de gameplay, que ahora pasa; también pasan cuatro opt-in web, 24 casos focales snapshot/canonical y benchmark limitado. La regresión final y los E2E económicos/multidistrito pasan; el primer traslado falló por una espera de texto efímero del arnés y pasó al comprobar la proyección. `smoke:vd-ux` pasó 27 pasos. Actas bajo `docs/execution/phase-4/wp4-15-v17/`; Gate C sigue BLOCKED y no hay GO de release.

## WP4.15-V16 — baseline V16.0

V16.0 registra HEAD `fce958660c8d0a66b9b6979036762877434a8267` en `wip/organization-headquarters`.
Lint, typecheck, arquitectura, build y las suites shared (81), simulation (694 PASS/21 omitidas) y
web (507 PASS/4 omitidas) pasan en la corrida actual. La auditoría localiza `TransferCrew` en el
dominio y las pruebas de traslado, pero el cliente Worker y la proyección no exponen un ciclo de
traslado visible para el jugador. V16.1A confirmó que rutas y snapshot ya existen, pero faltaba
proyectar destino/ETA. V16.1B reproduce y corrige el traslado de cuadrillas ocupadas, con 13 pruebas
focalizadas, typecheck y lint focalizado en verde. V16.1C completa cliente Worker, proyección
privada de distrito/destinos/ETA y UI en Cartera; sus pruebas focalizadas (31) y typecheck/lint pasan.
V16.1D pasó Playwright en seed 7/ciudad de nueve distritos: traslado a distrito conectado, save/load
en tránsito, llegada, compra, obra, asignación y segundo save/load con progreso 2→4/192 (avance
automático breve al reanudar). Acta/reporte: `01d-transfer-e2e.md` y
`artifacts/qa-playtest/wp4-15-v16/01d-transfer-e2e/playtest.json`. Cobertura se limita a una cuadrilla
y un distrito destino. V16.2 sigue pendiente. Actas:
`docs/execution/phase-4/wp4-15-v16/00-baseline.md`, `01a-transfer-audit.md`,
`01b-transfer-domain.md`, `01c-transfer-ui.md` y `01d-transfer-e2e.md`.

V16.2A reprodujo una cuota perdida: aceptación en tick 185 dejaba vencimiento 36.185, incompatible
con el procesador que sólo corre en cierres divisibles por 36.000. Aceptación y refinanciación ahora
apuntan al siguiente cierre; la regresión liquida en 36.000. E2E con seed 7 compró una garantía de
1.200 u., aceptó 500 u., mantuvo patrimonio/ingreso iguales, restauró Snapshot y pagó 85 u. en el
primer cierre, reduciendo el principal a 416 u. Evidencia: `02a-loans-e2e.md` y
`artifacts/qa-playtest/wp4-15-v16/02a-loans-e2e/loan-e2e.json`.

V16.2B pasa en Playwright desde UI pública: compra de seguro en tick 5.876, prima recurrente en el
cierre 36.000, mantenimiento diferido con condición 95 % y backlog 35 u.; reparación por 450 u.
completada por técnico y estado de caja/edificio/póliza conservado al cargar. Se corrigió el
calendario recurrente de primas y el sitio de reparación sin progreso. Tests `phase2.test.ts` y
`h1-footprint-interaction.test.ts` pasan (51), junto con lint, typecheck, arquitectura y build.
Evidencia: `docs/execution/phase-4/wp4-15-v16/02b-insurance-maintenance.md` y
`artifacts/qa-playtest/wp4-15-v16/02b-insurance-maintenance/insurance-maintenance-e2e.json`.
V16.2C construyó por UI una planta de cemento en dos solares, compró recursos desde Finanzas y
verificó el primer ciclo (+2 cemento/−80 u.), pausa sin cambio de ciclo, caja e inventario durante
120 ticks, reanudación, save/load pausada y activa, y SnapshotV3 exportado. V16.2D importó ese
archivo desde portada; edificios, solares, cuadrillas, caja e inventario coincidieron y el siguiente
ciclo volvió a producir +2/−80. V16.2E repitió los cuatro E2E económicos consecutivamente; PASS.
Evidencias: `02c-production-e2e.md`, `02d-export-import-e2e.md`, `02-economic-gate.md` y sus
reportes bajo `artifacts/qa-playtest/wp4-15-v16/`.

V16.3 añadió al harness jugable captura de hitos económicos y ejecutó 36 campañas de 24 meses:
ciudades de 1/3/9 distritos, seeds 1/42/2026, estrategias de jugador `passive` y
`delegated_balanced`, rivales `conservative` y `expansionist`. Cinco cierres por caso y replay exacto;
0 violaciones estructurales. El jugador lidera patrimonio en 3/36 pares. `passive` no genera rentas
en 18 casos; `delegated_balanced` sí en sus 18; el rival registra rentas en los 36. No se observan
impagos, obras abiertas al cierre ni viajes de agentes. La matriz tampoco ejecuta operaciones
industriales, y sus campañas no trasladan cuadrillas del jugador entre distritos. Sin cambios de
balance. Resultado CONDITIONAL: la diferencia competitiva queda para revisión de producto; el
ledger conserva hasta 500 transacciones, así que las sumas históricas de rentas tienen ese límite.
Acta: `docs/execution/phase-4/wp4-15-v16/03-competitive-balance.md`; JSON local:
`artifacts/qa-playtest/wp4-15-v16/03-campaigns/campaign-matrix.json`. Siguiente: V16.4, estabilidad
de render.

V16.4 ejecutó 30,17 min de referencia 2.5D y 60,18 min con 119 alternancias entre 2.5D y el piloto
World3D, cambios de distrito y restauración en mitad de la sesión a 1×/4×. Cero errores de página o
peticiones fallidas; caja y vista 2.5D se conservaron. En las muestras ordinarias, p50/p95 por minuto
fueron 16,7/16,8 ms; hubo máximos de tarea de 1.559–2.005 ms. PSS agregado de Chromium alcanzó
1.829 MiB, frente a 340 MiB iniciales, sin señal que permita atribuirlo a una fuga o a World3D.
Resultado CONDITIONAL por memoria y máximos puntuales; no se cambió código de render. No se midió
VRAM ni se probó la MX250. Acta: `docs/execution/phase-4/wp4-15-v16/04-renderer-stability.md`.
V16.5 debe preservar PENDING humano y exponer los vacíos de captura urbana.

V16.5 prepara checklist V.d con capturas reales de viaje de cuadrilla, obra remota, planta de dos
parcelas y las dos vistas del piloto. El paquete es parcial: faltan ciudad completa, centro cívico,
suelo público y fin de campaña; los barrios capturados no muestran densidad suficiente para revisar
la coherencia global. La aprobación humana sigue PENDING. Acta:
`docs/execution/phase-4/wp4-15-v16/05-human-acceptance.md`.

V16.6 final repite gates: lint/typecheck/arquitectura/build PASS; shared 81, web 511 PASS/4 omitidas,
simulation 703 PASS/22 omitidas; snapshot/canonical 12 PASS; smokes y E2E de traslado, finanzas,
producción, importación y 36 campañas PASS. La única diferencia al repetir simulation fue una
expectativa mensual rival obsoleta por la cuota alineada a cierre; se reprodujo, y se ajustó el
snapshot esperado según caja/principal liquidados, sin tocar lógica. Gate A gameplay CONDITIONAL por
competitividad, memoria/picos y aceptación humana pendiente. Gate B World3D CONDITIONAL y permanece
experimental. Gate C BLOCKED: dos manifiestos UI públicos con licencia `not_stated` no están cubiertos
por el guard de licencias runtime. Decisión: CONDITIONAL GO sólo para continuar desarrollo; NO GO
para release. Acta: `docs/execution/phase-4/wp4-15-v16/06-final-gate.md`.

## WP4.15-V.14 — estado 2026-12-12

V14.14 concluye con **CONDITIONAL GO para continuar desarrollo y NO GO para release/promoción**. Phaser
4.3, el mapa 2.5D funcional y el laboratorio World3D optativo pasan la comprobación técnica. El smoke
principal de navegador termina 15 pasos sin errores; la suite web pasa 506 (4 omitidas), shared 81,
lint, arquitectura y typecheck pasan. El benchmark Chromium p95 registra 39,9 ms apagado y 73,1 ms
encendido; es headless y no certifica GPU. Permanecen siete fallos de simulación conocidos, el smoke
de colocación multiparcela bloqueado, aceptación visual humana pendiente y cuatro PNG existentes que
exceden el presupuesto. World3D no se promueve al mapa principal. Ver
`docs/execution/phase-4/wp4-15-v14/14-final-gate.md`.

V14.00 midió la baseline de Phaser 4.2.1; el informe documenta deudas preexistentes y límites de
captura en `docs/execution/phase-4/wp4-15-v14/00-baseline-phaser421.md`. V14.01 actualizó
`@landlord/web` a Phaser 4.3.0 exacto; typecheck, 501 pruebas web (4 omitidas), build y un arranque
WebGL en Chromium headless pasan. El chunk principal aumentó de 3,055.12 a 3,239.61 kB (gzip
732.83 a 790.03 kB). No se tocó simulación. Sigue pendiente verificar la paridad de picking/cámara,
las formas SDF y los restantes estados visuales. Ver `01-upgrade-phaser430.md`.

V14.02 verificó en el preview 4.3.0 el pan, zoom anclado (error <0.34 px), selección de parcela,
ficha del Ayuntamiento e intercambio entre distritos cívico/residencial/industrial; 55 pruebas
focalizadas pasan. El runtime no presentó excepciones. Las capturas iniciales tomadas desde un
servidor Vite antiguo quedan marcadas como exploratorias, no como baseline. Ver `02-camera-picking-compatibility.md`.

V14.03 comparó SDF activado/desactivado con el mismo escenario y cuatro zooms: <0.1 % de diferencia
de píxeles (umbral por canal 12/255), sin artefactos observados. Se deja el default SDF habilitado;
build y tests web 501/501 pasan (4 omitidos). Ver `03-sdf-compatibility.md`.

V14.04 añade un prototipo Phaser World3D optativo y aislado en `/art-lab?world3d=1`: 7 mallas,
iluminación ambiental/direccional/puntual, cámara interactiva, métricas aproximadas y fallback sin
WebGL. Typecheck, build y smoke pasan; tres ciclos abren/cierran sin desbalance de lifecycle. Es
geometría proxy QA, no promoción a gameplay. Ver `04-world3d-lab.md`.

V14.05 integra el visor optativo en inspectores de edificio/equipamiento. La captura selecciona el
Ayuntamiento proyectado `building_90003003`; la maqueta deriva su bounding footprint y plantas de la
proyección. Smoke de Chromium pasa con tres ciclos, caja 12 000 u. estable, picking 2.5D recuperado,
sin errores. Es una caja proxy y no asset aprobado; sólo aparece con `?world3d=1`. Ver
`05-world3d-integration.md`.

V14.06 auditó capturas 2.5D de tres distritos, selección a cuatro zooms, estado nocturno y HUD oculto,
contrastando campañas con edificios completados y el prototipo World3D. Las tres prioridades: grosor
de contorno dependiente del zoom, vacíos dominantes que dependen del estado de campaña, y coherencia
entre huella/celda y escala/pivote del sprite. Sólo el primer hallazgo pasa a implementación en V14.07;
no se aprueba el proxy 3D ni un rediseño global de iluminación. Ver `06-visual-audit.md`.

V14.07 añade ancho de contorno inversamente proporcional al zoom y repinta al cambiar cámara. En
Chromium, la misma parcela/celda capturada a 0,5×/1×/2×/2,5× antes/después muestra grosor más
constante; 60 tests focalizados, typecheck, build y smoke World3D pasan. No se modifican geometría,
semántica ni colores. Ver `07-overlays-and-selection.md`.

V14.08 compara día/noche del mapa 2.5D (luminancia mediana del recorte 86,39→33,34; 97,57 % de
píxeles cambian >5/255) sin errores y con caja estable. No se modifica iluminación: la captura de
partida nueva no incluye sprite de fachada junto al equipamiento seleccionado; el golden nocturno
previo no comparte cámara/build para comparación. Bloqueada una mejora nueva hasta obtener pareja
controlada del mismo edificio. Ver `08-lighting-environment.md`.

V14.09 revisa rutas de actividad, decoración, calzadas y límites entre proyección/render; 45 pruebas
focalizadas pasan y 4 quedan omitidas. No se reproduce colisión ni discontinuidad. Se bloquea un
cambio visual porque la vegetación actual ya viste solares vacíos y elevar densidad sin comparativa
podría tapar parcelario/selección; la auditoría de escala/pivote sigue pendiente. Ver
`09-urban-life.md`.

V14.10 repite tres veces el benchmark headless con la fixture 2.5D y con el laboratorio World3D:
p95 medianos 40,0 ms apagado y 70,3 ms activado; heap usado 199 y 212 MB. La comparación única
Phaser 4.2.1 fue 36,4 ms p95, por lo que Phaser 4.3 apagado queda +9,9 %. Cero errores de página,
divergencias de continuación o fallos de save/load. Chromium sólo expone WebKit WebGL y no acredita
GPU; no se cambia calidad/cadencia. World3D queda QA optativo y la medición para hardware objetivo
pendiente. Ver `10-render-performance.md`.

V14.11 corrige los 50 errores ESLint de 16 archivos versionados en seis commits pequeños. `pnpm
lint` y arquitectura pasan. Se excluye del lint distribuido `artifacts/qa-playtest/**`, que está
ignorado por Git; conserva 13 errores locales en cuatro scripts, intactos. La fase queda parcial y
no afirma 63/63 reparados. Ver `11-lint-remediation.md`.

## Repositorio
- Inicializado.
- Documentación de producto: sí.
- Arquitectura propuesta: sí.
- WBS/EDT: sí.
- Plan maestro de ejecución por fases: sí.
- Plantilla de microtareas para agentes de baja ambigüedad: sí.
- Fase 0 de preparación: cerrada el 2026-10-20.
- ADRs D-046 a D-081: aceptados.
- Charter, contratos, benchmark y backlog inicial de Gate 1: listos.
- Historias del prototipo: sí.
- Riesgos: sí.
- Investigación histórica: sí.
- Investigación avanzada de dirección artística y pipeline: sí.
- Art Bible / Art Pipeline v0.1: documentadas como propuesta de preproducción; no ratificadas como ADR.
- Visual Direction Spike: cerrado el 2026-10-23; baseline `graphic_civic` aprobada, con Art Lab y
  provenance en `docs/execution/phase-2/wp2-14-visual-direction-spike-2026-10-23.md`.
- Blender 5.2.2 LTS: instalado localmente y fijado como toolchain artístico inicial (D-053).
- Librería bootstrap CC0: descargada localmente; aún no versionada en Git.
- Staging artístico local: organizado por fuentes CC0 verificadas, cuarentena de
  licencia/origen pendiente y toolchain; manifests con hashes/provenance y
  validador local disponibles. Los binarios siguen ignorados hasta decidir LFS.
- Estrategia artística self-contained / coste ~0 para Gate 2: decidida (D-054).
- Building Factory: retirada y sustituida por el catálogo de geometría de fuente real de D-098.
  Character Factory: especificación declarativa; producción visual de roles pendiente.
- Wiki para IA: sí.
- Capa funcional fiscal/urbana: documentada conceptualmente.
- Visión multiperspectiva y trayectoria vital: documentada conceptualmente.
- Modelo de identidad/roles/capabilities: documentado como restricción arquitectónica futura.

## Sistemas: implementado frente a conceptual

### Implementado (código autoritativo y pruebas)

- impuestos y tasas (propiedad, transmisión, tasa de servicios);
- presupuesto municipal con prioridad de gasto y niveles de servicio;
- permisos con identidad propia y ciclo de vida completo (emitir → publicar → consumir o vencer),
  zoning y compatibilidad de usos decididos por una sola regla (D-093);
- seguros, mantenimiento, banca, subastas e insolvencia;
- contratos públicos con licitación, fianza y ejecución;
- servicios urbanos que recorren la red por grafo de viaje, con la cobertura ligada al edificio físico
  del equipamiento y limpieza radial por distrito (D-092/D-093);
- identidad espacial `districtId + cell` y huella de edificio autoritativa para obstáculos,
  adyacencia e interacción táctica con requisito de camino real (D-093);
- empleo agregado y capacidad de alquiler;
- reputación por tres grupos con memoria y decaimiento;
- información imperfecta con expediente de estimaciones;
- IA rival con perfiles de facción, postura y memoria antirrepetición;
- concejo municipal electo, opinión por cinco ejes y transferencia presupuestaria;
- macroeventos económicos acotados con trigger propio, efectos cableados, señales y reacción de IA;
- automatización delegada de propiedad, finanzas y mantenimiento con los mismos comandos y permisos,
  y bandeja de excepciones priorizada.
- topología vial autoritativa determinista en `GameState.map.roads`, persistida como segmentos y
  proyectada como `digest + cells`; render Graphic Civic de gameplay desde esas celdas con precedencia
  road > apron > parcela > suelo base (WP4.15-V.c.2B/C, D-085).

### Parcialmente implementado

- representación visual del distrito (WP4.15-V): V.c.1, V.c.2B/C y V.c.3A/B/C están cerradas.
  Gameplay consume exclusivamente `ViewProjectionV1.map.roads.cells`; `/visual-slice` conserva su
  topología autoral como fixture independiente. V.c.2D (acceso/edificabilidad como regla de producto)
  sigue diferida; tampoco hay selección de distrito en la UI;
  V.e quedó remediada el 2026-11-02 (D-098): los 15 edificios de dominio tienen evidencia Blender
  desde geometría Kenney real publicada como candidata; el condicionamiento de estados sobre
  fuentes importadas y la promoción al runtime siguen pendientes de WP y QA del responsable;
- commuting: el empleo sigue siendo agregado, sin trayectos por agente;
- planificador de la IA: no existe; sólo cadenas inmediatas tras un `dispatch`;
- expediente de inteligencia de las facciones: diferido;
- instrumentación persistente de sesiones de Alpha (D-063): **parcialmente cerrada el 2026-10-28**.
  Existe un playtest instrumentado real de 30 minutos a 4× con informe versionado
  (`docs/execution/phase-4/playtest-30min-2026-10-28.md`) y sus P0 corregidos en `95804ee`; faltan
  cohortes con n > 1 y persistencia en producto, que quedan bajo la excepción propuesta D-087.

### Conceptual / futuro

- múltiples roles y perspectivas política/criminal/inversora/ciudadana jugables;
- historial de carrera y Career Events;
- life simulation, herencia y dinastías.

## Implementación
- Código jugable: sí, baseline vertical coherente de Gate 2 más los sistemas Alpha de WP4.3–WP4.11.
- package.json: sí, raíz y workspaces mínimos de Gate 1.
- CI: sí, checks base en GitHub Actions; desde WP4.11-H incluye lint, typecheck, tests, build,
  format y los smokes de Gate 2 y Alpha.
- assets: runtime procedural generado y versionado como data URIs (92 frames, 11 tipos de edificio,
  manifiesto `RuntimeAssetManifestV2` de 146,6 KB bajo el budget de 200 KB); no hay binarios de arte
  final ni Blender ejecutado en CI.
- backend: no.
- modelo de datos implementado: contratos shared v1 extendidos de forma aditiva, núcleo autoritativo
  headless de Gate 2, producción física localizada, proyección financiera derivada y distrito
  generado por perfil/seed con identidad de generación persistida (D-064).
- tests: sí, smokes Chromium en CI, contratos, schemas, referencias de snapshot hasta WP4.11,
  arquitectura de fronteras, bucle económico determinista con superficie canónica completa,
  generación y jugabilidad de distritos con fixtures de hash, digestos dorados de conservación del
  tick, mercado de vivienda segmentado con índice de renta, mercado laboral agregado conectado a la
  asequibilidad, presupuesto municipal con recortes, servicios urbanos sobre la red con disponibilidad
  ligada al edificio, doce city seeds canónicas, contratos con fianza, reputación con atribución,
  información imperfecta, los cinco escenarios de aceptación cross-district de V.d-H1, una campaña
  instrumentada de 24 meses con hitos y un escenario transversal de Fase 4 con save/load.

## Fase
Gate 1 aprobado `GO` el 2026-10-21; la evidencia técnica de G1-RW-01..04 quedó reunida.
Gate 2 en `GO` para producción representativa desde el 2026-10-23: el responsable confirmó la
prueba manual OK, WP2.15 está cerrado, el benchmark/smoke pasan y WP2.14 aprobó `graphic_civic`.

## WP4.15-V.h — World Visual Foundation (2026-11-05)

Rama `wip/vh-world-visual-foundation`. V.h.1-V.h.11 ejecutados y commiteados; V.h.12 (hardening de
gaps) ejecutado sobre el HEAD `546f785`. Estado:
`WP4.15-V.h — WORLD VISUAL FOUNDATION: FOUNDATION HARDENED / PIXEL REVIEW READY` pendiente de la
revisión visual del responsable (§35).

- Asset Knowledge Base: `world-asset-index.json` (4554 assets, 17 fuentes, 100 % clasificados,
  198 runtime-ready) + subcatálogos generados + biblioteca semántica de materiales.
- Dressing determinista sobre `ViewProjectionV2`: public-space (5 kinds), parcel/lot (7 tipos de
  solar), street, vehículos contextuales (9 clases runtime), actores ambientales y contextActors
  profesionales; nada en GameState.
- Perfiles de distrito (§11, 7 roles) y de edificio (§12) modulan densidad y vocabulario;
  favored/avoided se aplica conscientemente sólo a parcelDressing (los demás ejes van por densidad).
- Integración 9/9 distritos medida a nivel de MODELO presentacional: `VC9_FULLWORLD=1` →
  `full-world-integration.test.ts` (capas pobladas incluidas ambientActors+contextActors, sin
  referencias rotas, cobertura edificios/espacios, determinismo, civic≠industrial en la MISMA
  geometría). Esto NO es un render de framebuffer: el gate se denomina 9/9 DISTRICTS VISUAL MODEL
  PASS para no confundir Integración de modelo con Render de píxeles.
- Performance (§26): `docs/art/world-visual-foundation/performance.json` (atlas 69→81→161→163→166 imágenes,
  3→9 vehículos, 2726 objetos presentacionales en 8 capas, 551→292 ms generar 9 distritos).
- town_hall V7 + plaza cívica = APPROVED BASELINE (no rediseñar; D-099). En V.h se eligió
  `vf_town_hall_1006` para `town_hall`; D-109 lo sustituyó por `vf_town_hall_1000` con huella 5×3.
  `vf_town_hall_1002` se conserva como `school_block`.
  Ambas promociones pasan por `runtime-promotions.json` → `build-blender-assets.mjs --promote-approved`,
  con estado `complete` exacto, fallback procedural para los demás estados, footprint/dominio 8×4,
  orientación 45°, Graphic Civic, provenance y hash verificables.
- **V.i lotes residencial + industrial ligero + cívico (2026-11-06):** 9 edificios Composer más promovidos
  por el mismo pipeline (`runtime-promotions.json` → `--promote-approved`), seleccionados por el
  responsable sobre candidatos/tipo (`docs/art/{residential,industrial-light,civic}-catalog-vi/`):
  `row_house`←`vg_row_house_1001` (4×1), `apartment_block`←`vg_apartment_block_1002` (5×2),
  `mixed_tenement`←`vg_mixed_tenement_1001` (4×2), `workshop`←`vg_workshop_1003` (4×2),
  `warehouse`←`vg_warehouse_1002` (4×3), `clinic`←`vg_clinic_1003` (3×2),
  `police_station`←`vg_police_station_1002` (3×2), `fire_station`←`vg_fire_station_1003` (4×2),
  `market_hall`←`vg_market_hall_1000` (5×2). Con courtyard_home/town_hall/school_block el catálogo
  Composer pasa a **15/15 `runtime_exact`**. La auditoría dedicada de industrial pesado está cerrada:
  recetas identitarias obligatorias, celdas reservadas, gantry inválido corregido, supports reanclados
  y barrido determinista 3×100 integrado; sus 12 candidatos y láminas viven en
  `docs/art/industrial-heavy-catalog-vi/`. El responsable seleccionó `cement_plant`←`vg_cement_plant_1001`,
  `brickworks`←`vg_brickworks_1000` y `steelworks`←`vg_steelworks_1003`; las tres promociones usan el
  pipeline canónico y conservan únicamente el estado `complete`.
  `visual-remediation.test.ts` fija el set revisado (15) y prohíbe estados fabricados. Nota de bytes: el
  runtimeImage es copia verbatim del candidato (determinista; sha runtime == sha candidato, lo fuerza el
  test de town_hall). Se descartó optimizar/recortar el PNG porque haría el sha dependiente de la
  versión de la herramienta y rompería la promoción reproducible. El budget anti-LFS del test es 10 MB
  y el guard D-081 queda cerrado por **D-100** (2026-11-06): `maxBundleBytes` 10 MiB con bundle medido
  9.372.434 B, `attempts/` fuera del índice Git y excepciones nombradas para la evidencia QA >1 MiB
  (`pnpm art:binaries:check` verde). La palanca si aprieta sigue siendo bajar la resolución de RENDER
  en el compositor (origen determinista), no post-procesar.
- Política semántica V.i 15/15 BuildingTypes: cada tipo declaraba runtime Blender exacto / archetype
  compatible / fallback procedural semántico; nunca fallback equivocado (almacén→almacén, no
  residencial). El catálogo actual tiene 17 tipos: se añadieron `headquarters` y `cleaning_depot`.
  Estructural `blender-assets`/`building-sprites` lo verifica.
- **V.h.11 (segunda pasada, 2026-11-06):** actores del juego = avatares **Microsoft Rocketbox**
  horneados con retarget de clips idle/walk (chr_citizen/police/medical/firefighter/worker, 5/8
  clases); contextActors profesionales por colocación con `curbEdge`/`lateralOffset` (fuera de la
  calzada, V.h.12 §4); materiales 10/10 cobertura SEMÁNTICA pero 0/10 de uso en runtime (sin
  consumidor: honestidad, no cobertura declarada). Atlas 81→161 imágenes, 6 personajes (80 frames
  Rocketbox = 5×16).
- Píxel QA 9 distritos × 3 escalas + 5 detalles: automatizado con Playwright headless sobre la app
  servida (`scripts/vh-world-visual-capture.mjs` → `pixel-qa/`, `capture-manifest.json` con hashes y
  pageErrors). Evidencia de píxeles separada del modelo; queda su interpretación humana en la review.
- Gaps P1/P2 abiertos (no bloquean la fundación): actor classes profesionales sin uniforme literal y
  vehicle classes industrial/service sin miembro horneado curado (Rocketbox no codifica profesión por
  nombre); materiales stone/metal/soil/grass procedurales (sin fuente Poly Haven adquirida).

## WP4.15-V.j — Cierre de visualización completa del mundo (2026-11-09)

Rama `wip/vh-world-visual-foundation`. V.j.1–V.j.8 ejecutados, commiteados y **publicados** (push
autorizado por el responsable y ejecutado `4d6abb5..28635c0`, 2026-11-09): `5803c29` baseline congelado; `3bedb9c` orientación física;
`2a91d39`/`5178b68`/`94268c1` estados+visibilidad; `e0044cd` batch 15×6×4 + vehículos 9×4 + fix de
anclaje de daño; `31ff12f` resolución de variante + adapter; `e0d6ea5` carga por distrito + caché LRU;
`8e076df` materiales CC0 (librería 10/10); `03e7085`/`44206d3` evidencia 9×3×4 QA + ancla.

- **Estados reales** (complete/construction×3/damaged/burning) y **orientación física 0/90/180/270**
  como renders Blender reales (no sprite rotado). 360 variantes + 36 vehículos. Daño/fuego/humo
  anclados a la sección abierta real; andamio de finishing ceñido a fachada plana. Baseline `complete`
  de los 15 bit-a-bit intacto (guard `blender-assets.test.ts`).
- **Runtime**: clave de variante (tipo×estado×etapa×orientación); adapter consume orientación/estado;
  fuera fallbacks procedurales de construction/damaged/burning para los 15. Carga bajo demanda por
  distrito con caché LRU (96 MiB) + métricas `__districtAssetStats` (**D-102**: presupuesto = bytes en
  arranque/por distrito, no total servido; PNG de variante gitignored, manifiesto versionado).
- **Ambientación**: materiales CC0 Poly Haven para los 5 gaps (pavement/stone/metal/soil/grass) →
  librería semántica 10/10 con fuente real; actores profesionales Rocketbox distinguibles y vehículos
  de servicio (ya de V.h, verificados).
- **Evidencia 9×3×4** (108 capturas + 12 contact sheets, 0 errores de página) con captura QA por estado
  (override sólo de presentación, no gameplay). **Aprobada por el responsable** (2026-11-09), incluido
  el detalle del burning. Gates de cierre: typecheck, tests shared+web, composer 22/22, validadores,
  binarios y licencias (ver acta). `validate-art-staging` mantiene fallos preexistentes sólo en
  `src_original_*` (V.j.2), no regresión.

### V.j.9 — Catálogo diurno completo y procedencia del grade (2026-11-18, `develop`, empujado `1bdeb5d..835982c`)

D-105 dejó el cierre del catálogo condicionado a rehornear los PNG por familia. Ejecutado en `develop`
con orden explícita del responsable: 360 variantes diurnas (15 tipos × 6 estados × 4 orientaciones) y,
tras la revisión visual de las 72 industriales, **288 `day_civic` + 72 `day_industrial`** servidos por
el runtime (`apps/web/src/generated/runtime-building-variants.json`).

- **`day_industrial`** (hija de `day_civic`, baja sólo `near_white_trim` 0,80→0,50 y
  `facade_blue_grey_to_warm_stone` 0,72→0,60) se aplica a ladrillera, cementera y acería; `market_hall`
  se queda en `day_civic` porque no recorta. Medido en las 72: recorte duro medio 2,87 %→0,51 %, máximo
  11,19 %→1,57 %, 0 celdas por encima del 2 %; microcontraste de la zona saturada std 0,005→0,049-0,071
  con niveles 6→67-68; `compositionSignature` idéntico en 72/72, o sea arreglo de grade y no de
  geometría. `vjdind_brickworks_1000_o90.png` se reprodujo byte a byte en otro `outDir`.
- **D-108** cierra el hueco que el rehorneado destapó: un PNG no declaraba qué grade lo horneó. El
  `moodId` se resuelve en un único sitio (`render_settings.active_mood_id`), viaja a la procedencia del
  candidato, entra en `REQUIRED_METADATA_FIELDS`, lo copia la promoción (que aborta si falta) y es
  obligatorio en `BuildingVariantV1`. Los 15 candidatos legacy recibieron su registro por historia de
  Git —45 objetos en 30 ficheros, 0 líneas borradas, 15 PNG con SHA intacto—: **se registra el dato, no
  se relaja la lista**.
- Nocturno íntegro (360 PNG, concat-SHA `3b5614f1…`, 407 433 618 B) y reversión de un comando: promocionar
  `docs/art/quality-vj/batch`. Gates verdes sobre lo entregado: validador del compositor y sus 52 casos
  de mutación, geometría 300/300, `check_style_layer.py`, `check_rendered_value_ladder.py`, web 381
  passed / 4 skipped, shared 80, typechecks, `check:architecture`, prettier, `git diff --check`.
- **No cierra**: el selector Día/Noche sigue sin tocar los sprites (decisión de contrato de
  presentación, D-108 §Lo que no cierra) y los tres gates de arte rojos preexistentes. Los 24 PNG
  huérfanos `vf_town_hall_1006*` se retiraron el 2026-11-25. Detalle en KNOWN-GAPS.md.

## WP4.15-V.k — Cuadrillas como personas (2026-11-09, empujado `9bd4e94..3a32240`)

Rama `wip/vh-world-visual-foundation`, continuación directa de V.j. Pide el playtest de V.d: la gente
en obra se leía como puntos de color. Ejecutado V.k.1–V.k.4 y commiteado (`f0e590e`, `2f9501f`,
`11de230`, `e6b93b3`, `f672a5e`, `40b1974`, `4032257`, `c17f870` test SSR del panel, `da79057` D-103).
**Empujado** a `origin/wip/vh-world-visual-foundation` (punta remota `3a32240`, medido 2026-11-10 con
`git branch -r --contains da79057`). Doctrina en
`docs/engineering/adr/D-103-cuadrillas-como-avatares-rumbo-autoritativo.md` (PROPUESTA, pendiente de
ratificación del responsable).

- **Contrato** (V.k.1): la proyección publica `agents[].districtId`, `agents[].nextCell` y
  `movement.ticksPerCell`. Datos que el motor ya tenía; **ninguna** regla ni simulación nueva.
- **Lectura pura** (V.k.2/V.k.4): `apps/web/src/isometric/crew-presence.ts` es la única puerta (huella
  + 4 vecinas, estados visuales, plan de paso con rumbo calibrado contra las 4 vistas horneadas,
  progreso del tramo sin off-by-one). `crewRosterCounts` añade V.k.4 y es lo que ahora formatea el
  panel de obra: escena y panel no pueden discrepar sobre la misma proyección.
- **Escena** (V.k.3): pool `crewSprites` con un avatar Rocketbox `chr_worker` por miembro, animación e
  interpolación en tiempo de render; el cuadrado del blitter cae donde hay sprite y se conserva para
  `injured`/`dead` y para el roster sin avatar. Fix del `pageerror` de `registerImageTexture` sobre
  escena destruida y de los hooks de QA (escuchan `DESTROY`, que es lo que emite `game.destroy()`).
- **Legibilidad**: `CHARACTER_RENDER_SCALE = 28/256` + LUT de luminancia γ 1.8 aplicada al raster en
  runtime (PNG, hashes y manifiesto intactos).
- **Evidencia medida** (`artifacts/visual-slice/vk3-projection.json`, distrito `district_00000004`,
  tick 24, `ticksPerCell` 10): 8 agentes, 2 obras × cuadrilla de 3 → 6 sprites; 5 walk / 1 idle; rumbos
  d2×4 y d1×1; salud 100 en todos (la excepción herido/muerto no es observable aún en este corpus).
- **Gates de la sesión**: `pnpm typecheck` limpio; `pnpm lint` en verde (0 errores, 2 avisos
  `no-console` en tests, y `check:architecture` OK) tras cerrar en `1a1de7e` los 8 errores que el repo
  arrastraba desde V.j.7/V.j.8 en dos scripts de evidencia; Prettier limpio en los ficheros tocados;
  `crew-presence` 19/19; `ux-contracts` 8/8 (incluye el SSR de la ficha de obra); suite web
  266 passed | 4 skipped. Baseline V.j (108 capturas pixel-qa) y `runtime-assets-blender.json`
  **sin tocar**; los smokes `vd-ux`/`vd-core-loop` no se corrieron porque sobrescriben goldens
  versionados.
- **No cierra la simulación**: el workspace completo (config raíz) queda en **894 passed | 23 skipped |
  4 failed**, los cuatro en `packages/simulation`
  (`tick-conservation.test.ts:345` digesto de carreras largas, `vd7a-multiparcel.test.ts:377` huella
  que cruza la frontera catastral, `city-seeds.test.ts:115` medida por seed,
  `district-generation.test.ts:181` hashes de fixtures publicadas). Ninguno es de
  V.k: el rango `9bd4e94..HEAD` no toca la generación de distritos ni sus fixtures. Quedan para la fase
  urbana, como ya registró el audit nocturno.
- **Deuda abierta (registrada, no arreglada)**: puntos rojo/morado del blitter = roster sin avatar;
  los sprites de una cuadrilla comparten fase de animación;
  `__gameplayVisualStats`/`__districtAssetStats`/`__landlordQaRefresh` no se limpian en `destroy()`;
  falta el playtest humano (#145) y la ratificación de D-103.

## WP4.15-V.l — Sección transversal autoritativa (2026-11-10, contrato estabilizado)

Rama `wip/vh-world-visual-foundation`, encima de V.k ya publicado (`9bd4e94..3a32240`). Pide el
responsable tras el playtest de V.d: aceras, dos carriles con sentido y autovía de 7 como **dato**, no
como pintura. Doctrina en `docs/engineering/adr/D-104-seccion-transversal-autoritativa.md`: enmienda
**parcial** de D-085 §2 y D-090 §2 (marcada también en sus entradas condensadas).

**Estado autoritativo vigente (2026-11-10):** el contrato implementado es v2 para redes de eje y v4
para redes con corredor; v4 exige `roadSectionVariant: "full" | "ave3"` persistido en `RoadTopology`.
La versión 3 fue un contrato intermedio y cualquier snapshot que la contenga se rechaza con
`UnsupportedRoadTopologyError` antes de mutar el slot. Proyección, cobertura, valor del suelo y
validación urbanística resuelven la sección desde la topología persistida. Los apartados V.l.4/V.l.5
que siguen conservan el acta histórica de mediciones previas y no describen el contrato actual.

- **V.l.1 ejecutado** (sólo docs): D-104 + entrada en `DECISIONS.md` + enmiendas en D-085/D-090 + índice
  de ADR. No existía spec de V.l en el repo; las descripciones de las tareas #152–#159 eran el único
  contrato, y esta ADR lo fija por escrito.
- **Qué se mantiene**: el eje como verdad de red (`RoadSegment`, `roadSegmentId`,
  `roadCellsFromSegments`), las cuatro semánticas de D-085 §1 y la regla de que el corredor **nunca**
  entra en `blockedCells` (es el muro del A\*). Sin tráfico simulado ni nombres de calle.
- **Qué cambia**: `ROAD_PROFILES` street 3 / avenue 5 con mediana / motorway 7, roles
  carriageway/median/sidewalk, canal nuevo `map.roadSection` `.strict()`, `derivationVersion` 4 con
  lectura `2|4`, variante transversal persistida y save v2 bit a bit. La versión 3 intermedia se
  rechaza por nombre al cargar snapshots.
- **Medido para dimensionar el riesgo** (`axisPositions`, mapa 64×64): retícula de 3 líneas → 0/32/63
  (avenida 32); de 4 → 0/21/42/63 (avenida **42**, no el centro). Eje actual de 3 líneas en ambos ejes:
  375 celdas (9,2 %). Corredor de 7 sobre una línea: 448 celdas (10,9 %); sobre las tres de un eje:
  1.344 (32,8 %) → la autovía no puede aplicarse a toda la retícula.
- **STOPs registrados**: V.l.4 vuelve al responsable con **avenida-3 de respaldo** si se pierde un
  frente vial, revienta `maxBlockDepth`/`maxBlockArea` o p95 > ~20 ms; V.l.6 se detiene si un save v2 no
  reproduce su vía bit a bit; V.l.5 regenera los 10 digestos + 12 hashes en commit **sólo de hashes**
  con `parcelCount`/`blockedCellCount` como control; V.l.8 no toca `baseline-vj.json` ni pixel-qa de V.j.
- **V.l.2/V.l.3 ejecutados**: `road-cross-section.ts` (perfiles 3/5/7, roles, sentido por la derecha,
  precedencia en cruce, recorte a `[0,64)`) con 17 tests; canal `map.roadSection` `.strict()` con el
  eje y su digesto intactos. Payload medido: 22.860 B de sección / 265 segmentos frente a 2.921 B del
  eje; deuda de segmentos no mínimos aceptada por el responsable.
- **V.l.4 ejecutado tras dos STOPs**: el corredor en los 9 perfiles rompía 24/72 distritos
  (`ZONING_SHORTAGE`/`CONCENTRATION`). Salida elegida por el responsable: **corredor por perfil**
  (`DistrictProfile.roadCorridor`, entonces en 6, eje de 1 celda en 3) y **autovía por perfil**
  (`motorwayAxis` sólo en `patios_del_este`; en `ensanche_ferroviario_oeste` la autovía rompe el seed
  80 y la avenida de 5 genera 42/42 frentes). Con corredor se escribe `derivationVersion: 4` y se
  persiste `roadSectionVariant`; sin él,
  `2` y geometría/digestos idénticos a los de antes. V.l.5 recortó después esa lista de 6 a 1.
- **Gate V.l.4 en verde** (`docs/execution/phase-4/vl4-fabric-gate-2026-11-10.json`): 900 distritos,
  65.607 parcelas, 0 fallos; derivación vial p95 **5,19 ms** (STOP ~20), generación p95 323,98 ms
  (presupuesto 500), 784 al primer intento, todas las familias dentro de envelope. Costura
  inter-distrito cubierta por `road-corridor-seam.test.ts` (12 pares × 2 seeds).
- **Registro histórico V.l.5 (2026-11-10), supersedido por la estabilización v4:** con el alcance del corredor recortado por decisión del
  responsable**: regeneradas las tres mesas canónicas en commits separados sólo de valores —
  `district-fixtures.ts` (12 hashes), `city-fixtures.ts` (12 filas), `tick-conservation.test.ts`
  (10 digestos)— cada una con causa y control medidos en su propia cabecera. El motivo del recorte:
  con los seis corredores de V.l.4 las doce ciudades caen a **638–677 parcelas** y las doce fuera de
  `CITY_PARCEL_COUNT_ENVELOPE` (700..760); con `roadCorridor` sólo en `barrio_del_umbral` quedan
  **700–731** y cero fuera. La envolvente **no se tocó**: se recortó la geometría. Precio medido por
  perfil (4 seeds): −20, −20, −11,75, −11,5, −8, −6,25 parcelas; las tres recetas sin corredor, 0.
- **Registro histórico supersedido**: el mundo canónico tenía entonces **un
  distrito con corredor y cero autovías**. `motorwayAxis` se apaga en `patios_del_este` porque la
  autovía de 7 sólo se publica por el camino del corredor, y dejarla activa escribiría segmentos
  `motorway` en una red `derivationVersion: 2` — el estado inválido que D-104 promete no producir. La
  autovía en sí costaba ~1 parcela de media (dentro del ruido); lo caro es el corredor.
- **Gate V.l.5 en verde** (`docs/execution/phase-4/vl5-fabric-gate-2026-11-10.json`, 100 seeds × 9
  perfiles): 900 distritos, **72.124 parcelas**, 0 fallos; generación p50 202,12 / **p95 339,23** ms
  sobre el presupuesto de 500 que el gate afirma en p95 (el max 673,72 no está presupuestado),
  derivación vial p50 2,38 / **p95 5,04** / max 12,61 ms (< 25), intentos
  879/20/1, las nueve familias dentro de envelope.
- **Registro histórico de la suite antes del cierre v4** (medido el 2026-11-10, en el árbol con las tres
  mesas regeneradas): **11 archivos rojos, 566 passed | 19 skipped sobre 596 tests**. Uno es el
  preexistente de la lista de V.k (`vd7a-multiparcel.test.ts:388`) y tres de los cuatro preexistentes
  —`tick-conservation`, `city-seeds`, `district-generation`— quedaron verdes al regenerar sus mesas;
  **los otros diez los escribe el corredor**, no el resto de V.l: el control con la mesa de perfiles
  anterior a V.l (cero corredores) y el mismo árbol por todo lo demás da **142 passed / 1 failed
  (143)** en esos doce archivos, y ese único fallo es otra vez `vd7a-multiparcel.test.ts:388`. El
  motivo de que un solo perfil cueste diez tests es la posición: `CITY_ROSTER_SLOTS.player` es el slot
  `(0,1)` (`city.ts:371-381`), o sea que el corredor cae en el distrito del jugador. Medido sobre
  `barrio_del_umbral` seed 1: 88 parcelas, **0 sin frente** y 88 sin adyacencia al eje (distancia 2 al
  eje, 1 al corredor) — no salta el STOP de V.l.4, lo que pasa es que media suite sigue midiendo el
  acceso contra el eje. Clasificación y las tres salidas posibles, en
  `docs/engineering/adr/D-104-seccion-transversal-autoritativa.md`, sección "El coste del recorte no lo
  paga la envolvente". **El acta histórica no declaraba V.l.5 cerrada hasta que el responsable eligiera.**
- **La salida 3 está medida (2026-11-10) y abre un defecto de producción, no de tests.** Con el
  corredor sólo en `ensanche_ferroviario_oeste` (slot `(0,2)`) las doce ciudades dan **707–737 con 7 de
  margen sobre el suelo** (hoy: peor exactamente 700) y precio medio 7,42 parcelas por ciudad frente a
  13,25; ocho de los diez tests vuelven a verde. Quedan dos: `road-topology.test.ts:61`, que recorre los
  nueve perfiles y por tanto falla con **cualquier** corredor -la salida 3 sola no existe-, y
  `facility-coverage.test.ts:155`. Este último destapa que `roadCellsByDistrict`
  (`packages/simulation/src/facility-coverage.ts:262-268`) y `roadCostsByDistrict` (`:143-157`) siguen
  construyendo el suelo vial con el **eje**, así que en un distrito v3 casi ninguna parcela tiene nodo de
  acceso al grafo: medido **0/83** en `barrio_del_umbral` (seed 7) y **1/42** en
  `ensanche_ferroviario_oeste`, con cobertura de parques **0** en el distrito con corredor frente a 9–14
  sin él. Es decir: **en el mundo canónico de hoy el distrito del jugador no tiene ni parques ni
  transporte alcanzables por el grafo** -los cinco servicios de capacidad leen 0 en las tres variantes
  porque la sonda mide un estado sin parcelas desarrolladas, así que ahí no hay nada atribuido y nada
  negado-, y la clasificación "2 de celdas + 8 de evidencia" del acta era incorrecta. El fix
  (bifurcar por `derivationVersion`) medido como experimento: cero corredores **no-op** (1 failed/10
  passed), corredor en Oeste **2 failed/9 passed** -sólo `road-topology` y el preexistente `vd7a`-,
  corredor en Barrio **5 failed/6 passed**. Tabla completa, las doce filas de ciudad con la salida 3 y el
  paquete V.l.5b en el ADR; nada de esto está conmutado ni en las mesas canónicas.
- **Acta histórica del fix de isla (2026-11-10, ítem 1 de V.l.5b):** V.l.5 seguía sin cerrarse. En
  `packages/simulation/src/facility-coverage.ts` el helper `roadCellsForSegments` (`:146-159`) elige el
  suelo vial por `derivationVersion` -v3 corredor, v2 eje, el mismo precedente de
  `urban-fabric.ts:869-876`- y lo consumen `roadCostsByDistrict` (`:167`) y `roadCellsByDistrict`
  (`:283`). Suite de simulación completa, sin tocar ninguna bandera: **11 failed / 566 passed → 5 failed
  / 572 passed** (19 skipped en las dos; el `Duration` 807,50→715,13 s no es una mejora de rendimiento,
  son ficheros que abortan antes). Seis vuelven a verde: `facility-coverage`, `h1-acceptance-isolation`,
  `h1-land-value`, `h2-potential-service`, `housing-market`, `municipal-budget`. Los cuatro rojos D-104
  restantes son `road-topology.test.ts:61` y `urban-civic.test.ts:128` -los dos miden el acceso contra el
  eje, ítem 3, y el primero falla con **cualquier** corredor- y `phase2.test.ts:543` con
  `urban-services.test.ts` -evidencia canónica muestreada en la geometría vieja, se van con el ítem 2-;
  `vd7a-multiparcel.test.ts:388` sigue siendo BASELINE DEBT. **Coste medido A/B** (40 reconstrucciones
  frías del índice, misma muestra): p50 63,43→**94,99 ms**, p95 75,87→**113,86 ms**, max 89,14→166,15 ms
  por ciudad, a cambio de **+3.346 parcelas con transporte y +2.454 con parques** sobre 28.311 que antes
  no tenían ninguna; **ninguna gate temporiza la cobertura**, así que ningún presupuesto declarado se
  rompe. Y la predicción del ítem 4 **no se cumple con este fix**: `tick-conservation.test.ts` pasó
  aislado en verde, los diez digestos dorados no se mueven; lo que queda por regenerar es
  `city-fixtures.ts` y `district-fixtures.ts`, y eso es consecuencia del ítem 2.
- **V.l.5c · la barrida del corredor mixto está medida (2026-11-10) y no adopta nada.** Acta completa en
  `docs/execution/phase-4/vl5c-corredor-mixto-2026-11-10.md` (árbol `5482bcd`, dos costuras temporales
  por variable de entorno, controles publicados reproducidos exactos -cero 712–740, canónico 700–731-,
  restauración verificada por sha256 en las 52 corridas). Dos cosas: **(a) la premisa «5+3» era falsa** -
  `deriveRoadNetwork` (`packages/simulation/src/urban-fabric.ts:280-281`) ya pone `avenue` en una sola
  línea por sentido, así que la avenida de 5 ya era el eje signature; lo que come parcelas es la acera en
  todas las calles-. Se barrió el eje real: `ave` = calles al eje de 1 + avenida 5 con mediana;
  `ave3` = calles al eje + avenida 3 sin mediana. **(b) el techo de variabilidad es estructural, no de
  envolvente**: `lomas_del_umbral` y `centro_civico` dan `ZONING_SHORTAGE (mixed: 0 < 2)` con **cualquier**
  ancho y en las doce seeds, y los nueve perfiles a la vez no componen. Con el peor case sobre el suelo
  700: `full` en el slot del jugador admite **cero** acompañantes (`barrio full + oeste ave3` = 698),
  `ave` en el jugador permite 3 distritos v3 (min 702) y `ave3` permite **5** (min 701); la cartera más
  variada sin perder el look completo es `full` en `ensanche_ferroviario_oeste` + tres `ave3` = 702.
  Aditividad comprobada con diferencia 0 frente a las combinaciones medidas; **cero frentes perdidos** en
  todas las variantes que componen, así que el STOP de V.l.4 por frentes no se activa.
- **Hallazgo de producción con consecuencia directa para V.l.7: la mediana no existe.** `median` =
  **0 celdas** en los tres modos y en las 127 celdas de eje de avenida del distrito medido. La mediana de
  `ROAD_PROFILES.avenue` cae en el offset 0 -el eje-, pero esa celda lleva encima dos tramos de `avenue`
  (el largo y el de una celda) y dos de `street`: la retícula hace `street.add(key)` **antes** de añadir
  la avenida a `trunk` (`urban-fabric.ts:287-302`), o sea publica la línea de avenida dos veces.
  `resolveRole` (`packages/shared/src/road-cross-section.ts:219-223`) aplica «dos ejes que se cruzan son
  calzada» por recuento de ejes sin distinguir colineal de perpendicular, y con `axisHits >= 2` en
  127/127 la mediana nunca sobrevive. Es el elemento firma de D-104 §1 hecho presentación muerta. Las dos
  salidas tienen precio y **ninguna está ejecutada**: minimizar tramos colineales cambia `roadSegmentId`
  y los frentes (lo que V.l.2/V.l.3 prometieron no tocar) o ceñir la regla 1 a ejes de distinta
  orientación, que cambia el rol publicado y el digesto de `map.roadSection`.
- **No está medido de la barrida** (declarado en el acta): costuras inter-distrito entre vecinos de
  sección distinta -`road-corridor-seam.test.ts` sólo cubre pares homogéneos—; el canal
  `map.roadSection`, que publica **un** perfil por clase con un único `width`
  (`packages/simulation/src/projection.ts:501-521`, esquema `.strict()`), por lo que una sección mixta
  **no es expresable hoy** sin cambiar el contrato de D-104 §4 o añadir ids de perfil; la economía
  derivada (cobertura, valor del suelo, programa municipal); y ningún digesto canónico regenerado.
- **Deuda adyacente listada y NO tocada** (sitios que siguen llamando al eje donde una red v3 publicaría
  el corredor): `land-value.ts:125-128` es **producción** -bonus de avenida y distancia a vía desde el
  eje, sesgo en el suelo de un distrito v3 sin medir-, `district-generator.ts:702` (`roadCellCount`),
  `urban-morphology.ts:13`/`:33` (métricas casadas con envolventes de Fase 0: cambiarlas sería relajar un
  umbral), `system-cost.ts:276` (harness sintético), y en tests `road-topology.test.ts:44`/`:71`/`:127` y
  `urban-fabric-gate.test.ts:104`. Dos que no son deuda: `projection.ts:484` (el canal `map.roads.cells`
  **es** el eje por D-104 §2) y `urban-fabric.test.ts:42-43` / `road-corridor-seam.test.ts:65-66`, que ya
  bifurcan.
- **Control del gate cumplido y una sorpresa medida**: `ensanche_ferroviario` recupera **byte a byte**
  sus cuatro filas de V.d.4 (`401ae93`), pero `vega_del_cauce` recupera los recuentos y no el hash, y
  lo mismo ocurre con los doce `digest` de ciudad y con los diez dorados puestos a cero corredor. Las
  tres firmas señalan una **componente de forma anterior a V.l**, ya registrada como BASELINE DEBT en
  el acta de V.e (2026-11-03: `city-seeds`, `district-generation` y `tick-conservation` fallaban en
  `develop` antes de D-104). Acotado por medida que no la escribe el camino nuevo: con el corredor
  fuera, las 375/375 celdas de eje de vega y sus segmentos dueños coinciden con la fórmula de V.d.4.
- **Estado estabilizado (2026-11-10)**: la cartera mixta queda adoptada y los consumidores leen la
  sección desde `RoadTopology`, no desde la configuración mutable del perfil. Los corredores nuevos
  escriben `derivationVersion: 4` con `roadSectionVariant` obligatorio; v2 conserva el eje. La versión
  3 intermedia se rechaza por nombre durante la carga de snapshots y el slot queda intacto. Se
  mantienen los gates de generación y derivación vial existentes sin cambiar sus umbrales; la deuda
  de segmentos colineales no mínimos y la aprobación visual humana siguen fuera de este cierre.

## WP4.16-V.n — Mercado manual, solar/huella y patios de equipamientos (2026-11-18, D-109)

Ejecutado el plan del responsable del 2026-11-18 sin compatibilidad con partidas anteriores:

- **Mercado manual**: eliminada la autoocupación mensual de solicitudes `market`; vigencia exacta
  de seis meses (el pool autorado no caduca); `household` 60/6 con límite por plaza libre y
  asequible y segregación por segmento intactos. Panel de contrato con explicación de satisfacción
  derivada de la proyección; hub con plazas asequibles, solicitudes por segmento, plazos y causa de
  escasez. Commits `acc0d33` (mercado) y `3a8eb63` (contratos de solar).
- **Solar vs huella**: `siteFootprint`/`siteCells` separan el solar reservado de la huella física en
  los seis equipamientos (8×4→5×3, 7×2→5×1, 3×2→2×1 ×2, 4×2→3×1, 5×2→4×1), elegidos por el mismo
  enumerador D-097 según frente vial. Enmienda explícita a D-099 (town_hall V7). Generador v4;
  fix de colisión de ids públicos tras fusión D-106; fixtures de distrito/ciudad y los diez digestos
  dorados regenerados por medición (arrastaban BASELINE DEBT desde V.e, 2026-11-03).
- **Patios y fauna**: catálogo declarativo de patios con acceso peatonal, plaza de vehículo y props
  temáticos; vehículos de equipamientos dentro del patio; tres props originales nuevos (zona de
  juegos, puesto de mercado, asta) con procedencia registrada; gorriones urbanos 1–2 en patios
  válidos y fauna mayor sólo en vacantes/periferia. Commit `6169122`.
- **Arte**: gramáticas de los seis equipamientos reescritas a la huella nueva conservando identidad
  (friso grand 7→5 por frente de 12 m); rehorneado día/noche con `moodId` en curso de promoción.
- **Presupuesto D-101**: la base `2018fbd` ya excedía el bundle en 233.877 B con 17 violaciones por
  archivo preexistentes (`blender-day/`, `day-candidates/`); medición final tras la promoción en el
  acta de cierre.
- **Deuda que NO cierra esta fase**: playtest humano V.d; fallos preexistentes de acería
  multi-parcela y market-actionability (merged 2 vs 1 en fixture sintético); deuda P2 de orientación
  física sin frames laterales.

## Próximo objetivo

Fase 0 de V.d ejecutada el 2026-10-28
(`docs/execution/phase-4/fase-0-vd-baseline-2026-10-28.md`). Baseline medido en esta sesión, no
heredado: lint, typecheck, tests, build, smoke Alpha, benchmark, coste por sistema, benchmark vial y
balance jugable en verde, con el cierre mensual de 800 parcelas aún fuera del presupuesto p95 de
D-065 (p95 maduro 40,5 ms) y `pre-vd-baseline` etiquetado. El smoke Alpha **estaba rojo en `95804ee`**
por una aserción que codificaba 260 en vez de la puja por defecto del 92 %; corregido.

**Fase 0 de V.d quedó cerrada el 2026-10-28.** El corpus morfológico está entregado:
`tools/urban-benchmark` trabaja sobre extractos regionales de Geofabrik (Merseyside, Greater
Manchester, País Vasco, Pennsylvania), así que no depende de la API pública de Overpass; 28/28
ventanas, 0 degeneradas, con SHA-256 de los cuatro extractos y atribución ODbL en
`docs/urban-benchmark/provenance-v1.json`. Sólo se versionan agregados: ni geometría OSM ni los
`.pbf` descargados entran en el repositorio, y una guarda en `check-architecture` impide que el
runtime importe la herramienta. El responsable aprobó los envelopes y ratificó D-087…D-092 en lo que
reflejan el plan, autorizando explícitamente `SnapshotV2` sin compatibilidad con saves v1.

**V.d.0 está cerrada el 2026-10-28** (`docs/execution/phase-4/vd0-ciudad-multidistrito-2026-10-28.md`).
`GameState` vive sobre un `WorldState` con ciudad, doce gateways y nueve distritos; `SnapshotV2` y el
protocolo v2 son los únicos aceptados y un guardado v1 se rechaza por nombre, se lista como
incompatible y sólo se borra a petición. Los agentes y las estructuras técnicas llevan `districtId`,
el trabajo exige presencia en el distrito del objetivo y `TransferCrew`/`TransferAgent` mueven gente
por el grafo de ciudad con duración determinista y sin coste monetario. La proyección es
`ViewProjectionV2`: distrito observado, resumen público de los nueve y mapa/parcelas/edificios sólo
del observado, con la caja intacta al cambiar de vista. React ofrece la cuadrícula 3×3 y el smoke
Alpha la recorre. El gate está verde en sus seis criterios con evidencia en tests.

Consecuencias registradas: los perfiles de facción convergen porque el rival opera en un solo
distrito (vuelve en V.d.2), la opinión municipal se satura con ocho distritos sin stock (V.d.2 la
pondera por población efectiva) y `centro_civico` necesitó tolerancias más anchas para no romper la
generación. El coste del cierre mensual con nueve distritos es el riesgo abierto número uno y se
mide antes de V.d.1.

**V.d.1 está cerrada el 2026-10-28**
(`docs/execution/phase-4/vd1-red-vial-manzanas-parcelacion-2026-10-28.md`, código `0418a5d`). La
parcela deja de ser un punto: el generador traza la red desde `RoadAnchor[]`, forma manzanas por flood
fill, las parte con callejones deterministas si exceden el envelope y subdivide por frentes con BFS
multi-fuente. `RoadTopology` mantiene `topologyVersion: 1` y sube `derivationVersion` a 2; `Parcel`
gana `blockId`, `cells`, `anchorCell`, `roadFrontages` y `disposition`, y el snapshot persiste
manzanas y reservas públicas. Evidencia del gate: 100 city seeds / 900 distritos, 81.266 parcelas, 0
fallos; generación p95 169,86 ms (< 300), derivación vial p95 2,83 ms (≤ 25) y cada receta dentro de
su envelope morfológico (`docs/execution/phase-4/vd1-fabric-gate.json`). El cierre mensual maduro
sube a p95 34,62 ms y sigue fuera del presupuesto de D-065: V.d.2 debe introducir los índices
derivados y re-medir. Los saves v2 anteriores a V.d.1 se rechazan por nombre y no se migran.

**V.d.2 está cerrada el 2026-10-28**
(`docs/execution/phase-4/vd2-composicion-urbana-2026-10-28.md`). `Parcel` deja de tener `zoning` y
`buildingId`: cada parcela lleva un `DevelopmentCode` y sus `currentUses`; cada edificio y obra lleva
distrito, huella autocolocada, orientación, plantas y forma. Una parcela admite varios edificios
terminados pero una sola obra activa. Los índices de edificios por parcela, por distrito, huellas y
parcelas por bloque se reconstruyen y no se persisten. Vivienda y empleo tienen mercado/puestos por
distrito con fallback de ciudad, la elección pondera población efectiva, las facciones miden manzanas
y frentes compartidos y la automatización no traslada agentes: deja una excepción. El ciclo
comprar → permiso → construir → ocupar → cobrar está verde en los nueve distritos; los saves v2
anteriores se rechazan por nombre. El cierre mensual sigue en p95 ~34,3 ms y es deuda de rendimiento
para V.d.3/V.d.4.

**V.d.3 está cerrada el 2026-10-29**
(`docs/execution/phase-4/vd3-ciudad-civica-2026-10-29.md`). La ciudad nace con el programa municipal
exacto de §4.4: 14 equipamientos (ayuntamiento, 3 escuelas, 3 clínicas, 2 comisarías, 2 parques de
bomberos y 3 mercados), 7 espacios públicos (1 plaza y 6 parques), 14 parcelas públicas y 14
edificios municipales. El generador reserva manzanas enteras antes de subdividir, exige frente vial y
falla el intento si el programa no cabe; las parcelas públicas son intransferibles, no admiten
garantía ni obra empresarial y los espacios públicos son reservas reales, no decoración. La
proyección y el inspector muestran función, capacidad, operador, edificios, parcelas y celdas de
acceso para la cobertura futura. El barrido de 900 distritos sigue verde (73.289 parcelas, generación
p95 169,54 ms, red p95 2,65 ms) con techos de mezcla ajustados a la baja tras medir los máximos
reales. La cobertura por grafo, la saturación de capacidad y el mantenimiento municipal quedan como
deuda de V.d.5.

**V.d.4 está cerrada el 2026-10-29**
(`docs/execution/phase-4/vd4-densidad-skyline-valor-2026-10-29.md`). `Parcel` separa
`baseLandValue` y `marketValue`: el score entero del suelo combina centralidad, comercio, amenidades,
frente, código, servicios, industria, aislamiento y seed, el valor se mueve como máximo un 5 % por
cierre y compras/garantías/impuestos/balance leen el mercado. El bloque de viviendas sube a cinco
plantas y el ensayo `corridor_density_trial` permite +1 planta y +100 FAR en corredores; el permiso
congela el derecho adquirido y su expiración no invalida activos. La autocolocación prefiere frente
principal y continuidad, y el inspector/overlay publican el desglose. Gates: valor reproducible y
sumado, bandas distintas, servicios mueven el valor, 64 campañas jugables sin dominancia, 900
distritos con generación p95 221,58 ms y cierre mensual maduro p95 50,35 ms (deuda de rendimiento
para V.d.5).

**V.d.5 está cerrada el 2026-10-29**
(`docs/execution/phase-4/vd5-servicios-espaciales-2026-10-29.md`). La cobertura de equipamientos se
calcula sobre un grafo de celdas viales con avenidas coste 1, calles 2 y gateways con el coste del
perfil; la demanda se asigna a la facility alcanzable de menor coste, la capacidad se satura y el
nivel presupuestario multiplica la capacidad efectiva. Seguridad y transporte dejan de ser radiales;
bomberos reduce la progresión del fuego y salud acorta la recuperación con helpers únicos;
educación, mercado y parques alimentan vivienda y valor. La proyección publica cobertura por parcela,
saturación por facility y overlays de servicios. 376 tests de simulación verdes, cierre maduro p95
43,30 ms y 64 campañas jugables sin dominancia. El arranque frío del grafo (~312 ms una vez) queda
como deuda de carga para V.d.6.

**V.d.6 está cerrada el 2026-10-29**
(`docs/execution/phase-4/vd6-presentacion-dressing-2026-10-29.md`). El adapter pinta parcelas
multi-cell y resuelve picking por cualquier celda a un único `ParcelId`; la factoría añade seis
formas cívicas originales y el manifiesto V1 queda en 145 KB. La capa de mapa incorpora uso, código
urbanístico y rol urbano, y seis capturas golden documentan centro cívico, HUD oculto, residencial,
industria, valor y densidad. Web 92 tests, build y smoke verdes. Queda como deuda de Beta el
`RuntimeAssetManifestV2` con orientaciones de edificios asimétricos y huella de dominio explícita.

**V.d-H1 (hardening de integridad urbana) está ejecutada el 2026-10-29, pero V.d NO está cerrada**
(`docs/execution/phase-4/vd-h1-urban-integrity-hardening-2026-10-29.md`, D-093). Sobre `95e8937` se
corrigen los diez hallazgos que dejó el salto de un distrito a la ciudad 3×3 —H1-01 identidad espacial
por distrito, H1-02 huella autoritativa, H1-03 contrato de permiso, H1-04 compatibilidad de usos,
H1-05 disponibilidad ligada al edificio, H1-06 limpieza por distrito, H1-07 selección multi-edificio
en UI, H1-08 ocupación visual sobre `geometryCells`, H1-09 valor del suelo con servicios y densidad
vigentes, H1-10 aceptación de extremo a extremo—, cada uno con su test de regresión verificado contra
el código previo. Se añaden además las doce city seeds canónicas (§2.1), la campaña instrumentada de
24 meses con hitos (§2.2), el smoke del núcleo en navegador (§2.3) y `RuntimeAssetManifestV2` (§3, que
cierra la deuda que V.d.6 declaró arriba).

Los diez digestos dorados se regeneran cuatro veces, siempre atribuidos por medida y sin tocar seeds,
constantes económicas ni límites morfológicos. Los gates de §4 quedan verdes y mejoran el baseline:
generación p95 198,24 ms, red p95 2,27 ms, cierre maduro p50 35,41 ms, soak estable. **Lo que impide
cerrar la fase:** no se ha jugado la partida humana de §2.4
(`docs/execution/phase-4/vd-final-playtest-checklist.md`, `PENDING HUMAN PLAYTEST`) —el smoke
automatizado no lo sustituye—, y quedan dos hallazgos de balance medidos y no parcheados: 100 de ~709
parcelas comercializables con cobertura de seguridad con 12 de 14 equipamientos saturados, y
`delegated_deferred` ganando en 16/16 seeds, comportamiento reproducido idéntico en `95e8937`, es
decir preexistente a H1.

**V.d-H2 (cierre de presentación y servicios municipales) está ejecutada el 2026-10-30, pero V.d
sigue sin cerrarse** (`docs/execution/phase-4/vd-h2-presentation-service-closure-2026-10-30.md`,
D-094, con aclaración documental en D-093 §7 por H2-11). Sobre `3f3c707` se cierran las tres
inconsistencias que H1 dejó latentes y una reconciliación documental: (a) la proyección y el
renderer representan ahora el footprint físico real de cada edificio y obra (H2-01), con
`ViewProjectionV2.economy.buildings[]` publicando `districtId`, `footprintCells`, `orientation`,
`floors` y `form`, y con el scene recorriendo las colecciones directamente en lugar de resolver
por `parcel.buildingId === building.id`; (b) la demanda de servicios municipales sigue el
desarrollo urbano, no el censo catastral (H2-05), la asignación es greedy determinista
capacity-aware (H2-06), la capacidad se calibra por servicio (H2-07) sobre las doce seeds
canónicas y los cuatro escenarios 25/50/75 % (H2-08), la respuesta al presupuesto modula
unidades no cohortes (H2-09) y las parcelas vacantes exponen servicio potencial sin reservar
slot (H2-10); y (c) el bundle procedural cubre los 15 tipos de dominio (H2-02), `row_house`,
`apartment_block`, `mixed_tenement` y `warehouse` tienen silueta propia y un test estructural
derivado de `BUILDING_DEFINITIONS` lo fuerza. `Building.orientation` (física) y
`allowedOrientations` (azimut) quedan explícitamente separados, sin conectar hasta que exista
arte lateral: deuda visual P2 declarada (H2-03). Un solo digesto dorado cambia, atribuido en H2-05
(Voronoi sobre 200 desarroladas vs 716 marketables); H2-06…H2-10 conservan los diez bit a bit.

**V.d-H2.1 (corrección posterior a la auditoría de H2) está ejecutada el 2026-10-30 sobre
`b750fb3`; V.d sigue sin cerrarse.** Cuatro puntos, ningún feature nuevo: (H2.1-01) el informe de
facilities dejaba de mezclar magnitudes — `demand` era cuenca Voronoi y `served` capacidad
consumida con spill-in, y el tercer campo `coveragePercent = served/demand` no era una cobertura
(podía superar el 100 con spill-in y el Zod del renderer lo acotaba, así que la proyección se
rechazaba o se truncaba); publica `firstChoiceDemand` / `effectiveCapacity` / `served` /
`utilizationPercent` (0..100 contra la capacidad) y `saturated` significa «sin hueco libre», no
«la cuenca es mayor que el cupo»: una facility apagada ya no se confunde con una saturada. La
proyección llama al bloque `serviceMetrics` y el inspector web enuncia las cuatro cifras.
(H2.1-02) los solares **vacantes** se tasan por cobertura potencial y los desarrollados por la
real, sin tocar la demanda activa (sigue en 0 para vacantes), sin nuevos pesos en
`transport + security + cleaning`, sin reservar hueco y sin mover `civicAmenities`; cambia un
digesto dorado (`city:200-parcels:month-boundary`) atribuido revirtiendo sólo esa línea —los diez
recuperan su valor— y con diff hoja a hoja: 90 diferencias, todas `marketValue` de parcelas sin
edificio privado, cero en las 157 desarrolladas, en las cinco cajas y en el resto de observables.
(H2.1-03) la evidencia de balance etiquetaba `capacityUnitParcels` con el scalar global 25; pasa a
`demandUnitsPerCapacityFor(service)` (75/75/25/17/25) y la corrida nueva se guarda en
`docs/execution/phase-4/vd-h21-service-final.json` sin pisar la evidencia de H2 — ninguna capacidad
se tocó para cambiar la evidencia —. (H2.1-04) el acta de H2 decía «push: no» y «HEAD final:
c7a6281»: se registra el estado real — H2 se empujó a `origin/develop` (`3f3c707..b750fb3`) tras
autorización explícita, el HEAD de cierre de la fase es `b750fb3` (un acta no puede contener su
propio SHA) y durante H2.1 el remoto avanzó dos commits de documentación propios, así que
**`develop` local y remoto están divergidos desde `b750fb3`**; la integración es decisión del
responsable y esta fase no empuja nada.

**Rendimiento de H2.1 — el disparador de 60 ms queda sin resolver.** Cuatro corridas de
`system:cost` sobre los árboles de H2.1 dan `mature p95` 51,12 · 61,76 · 66,92 · 68,21 ms (mediana
64,34). La regla del plan («si mature p95 ≥ 60 ms, estado final BLOCKED») se incumple en 3 de 4
corridas; el mismo disparador ya se incumplió en la segunda corrida archivada de H2 (63,85 ms) con
el acta registrando 55,61 ms del mismo código, porque el `p95` del harness se calcula sobre 24
muestras maduras y equivale a la segunda muestra mayor. La tendencia central no empeoró (media
44,92-47,99 · p50 40,47-46,61 frente a 48,17/46,13 de H2) y la única obra nueva dentro del cierre
está medida y optimizada de forma exacta y neutra (`074aaa2`: 0,73 → 0,46 ms por cierre, ~1 %; los
diez digestos dorados sin cambio). **No se abrió un refactor de rendimiento para recuperar los
44 ms de H1: el plan lo prohíbe y no hay regresión demostrable.** Estado literal de la fase según
§5: `BLOCKED` por rendimiento hasta que el responsable decida cómo se mide ese umbral.

**V.d-UX (interfaz jugable, UX contextual y vocabulario visual) está ejecutada el 2026-10-30
sobre `1bce442`; V.d sigue sin cerrarse.** La especificación
`docs/execution/phase-4/vd-ux-playable-interface-spec.md` se implementa en su integridad
(acta `vd-ux-playable-interface-2026-10-30.md`, D-095): `App.tsx` pasa de 1 912 a 539 líneas con
la sesión en `session/use-game-session.ts` y quince módulos en `ui/`; el panel lateral permanente
desaparece (HUD compacto + viewport dominante + panel contextual que abre la selección o un hub y
cierra con ×/Escape); paneles por entidad (parcela con catálogo primero si está vacía, edificio con
pestañas, obra, rival, equipamiento) y hubs Gobierno/Finanzas/Cartera/Ciudad sin inventar banco
físico; registro `UiIcon` de 51 símbolos SVG internos, iconos de material y `BuildingThumbnail`
15/15 derivada del `RuntimeAssetManifestV2` que dibuja la escena; catálogo de construcción por
tarjetas con motivo exacto de bloqueo; campana con categorías, severidad y navegación al origen, e
indicadores de mundo en Phaser (12 máximo, pooling por firma, ocultos en zoom lejano salvo los
críticos); ayuda contextual desde un `helpCatalog` único; lenguaje sin ticks, IDs ni enums
(calendario en la proyección, formateadores centrales); onboarding derivado del estado; toolbar de
overlays con leyenda y vista normal, y el overlay de servicios pinta cobertura potencial en solares
vacíos. `pnpm smoke:vd-ux` (19 pasos) genera y valida 13 capturas revisadas una a una; `smoke:alpha`
y `smoke:vd-core-loop` siguen verdes tras adaptarse a los hubs. **No se añadió ninguna regla de
simulación** y los gates de coste y conservación se mantienen.

**V.d-UX.S (lenguaje visual de los estados invisibles del activo) está ejecutada el 2026-11-16 sobre
`develop`, partiendo de `586bfbd`; 13 commits locales, `develop` no se ha empujado.** D-107 fija la
regla: los seis estados que el mapa no pintaba se hacen visibles con **cuatro canales derivados** —badge
(accionable), placa de parcela (pasivo persistente), marca de fachada (logro) y capa de datos (lectura
masiva)— con gramática forma = severidad, glifo = causa, color = familia; `BuildingAssetState` sigue
cerrado en cuatro valores y ningún estado nuevo es textura ni estado de mundo. Todo se deriva en la
puerta única `ui/asset-status.ts` desde `ViewProjectionV2` (`unknown` ≠ `none` para activos ajenos), el
color se resuelve desde un `Record` exhaustivo (`ui/overlay-color.ts`) y los glifos salen de un registro
**serializable** (55 iconos convertidos byte a byte con fixture dorado + 3 nuevos; `react-dom/server`
rechazado por medida). La placa no crea `Zone`: hover por hit-test manual y click que atraviesa a la
parcela. Routing de pestaña reactivo con token monotónico y helper puro.

La consigna «cero cambios en simulation» se sustituyó por la regla de encuadre de D-107 —no se oculta
un bug de dominio tras la etiqueta «presentación pura», y no se inventa una regla económica para que la
UI sea más cómoda—, con tres excepciones mínimas verificadas: **E1** `CancelInsurance` acepta
`active|lapsed` (una póliza vencida era un callejón sin salida; `cancelled` pasa a significar «contrato
terminado»), **E2** las alertas publican `reason` tipado y `buildingId` (el `id` deja de ser contrato),
**E3** la póliza termina en el mismo tick del colapso y el contrato huérfano desaparece con el
desescombro, porque `insuranceExpense` inflaba el gasto previsto con primas de ruinas; los **claims se
conservan**. La auditoría S0.5 encontró y corrigió además el backlog huérfano y la tarea de mantenimiento
que dejaba a un técnico **permanentemente no reasignable** sobre un edificio inexistente. Cero migración
de snapshot. Los 7 invariantes del ciclo de vida están en `insurance-lifecycle.test.ts` y la cadena
completa `active → claim → colapso → ruina → sin prima → clear_ruin → claim intacto` es un solo escenario
determinista.

Atribución medida, no supuesta: el delta de E3 se confina a los tres digestos `fire-cascade` (los siete
restantes idénticos byte a byte) y S0.5 no movió ninguno. Los valores comprometidos en `GOLDEN_CASES`
**no se regeneraron**: ya derivaban desde 2026-11-03 por deuda de baseline (0/10 recuperados neutralizando
el censo de inquilinos), y regenerarlos mezclaría una deriva sin explicar con el delta atribuido.
Evidencia: `pnpm smoke:vd-ux-status` (14 pasos, 45 aserciones, 0 errores de página, 11 capturas en
`docs/art/golden/vd-ux-status/`) más el nivel B con `runScenario` real. El rendimiento se midió con brazo
de control sobre la misma ciudad: 0 % en frame-time p50/p95 y +46 GameObjects exactos; el presupuesto del
5 % en FPS **no es evaluable** con rasterizador de software a ~11 FPS (cuantún ≈ 9 %) y pasa al playtest
humano con GPU. Acta `docs/execution/phase-4/vd-ux-s-asset-status-2026-11-16.md`, ADR
`docs/engineering/adr/D-107-estados-de-activo-como-presentacion.md`, spec ampliada en §9.1–9.5 y §14.1.
**V.d sigue abierta: playtest humano pendiente y gate de features cerrado.**

**V.d-7A (dominio multi-parcela) está ejecutada el 2026-10-30 sobre la rama local
`wip/vd7-multiparcel-domain`, partiendo de `1afa0c8`; `develop` no se ha tocado.** Cierra el
contrato `parcelIds` en `Building`, `ConstructionSite`, `Permit`, `StartConstruction` y
`RequestPermit` (D-096): conjunto canónico sin duplicados, mismo distrito y código, unión 4-conexa
por borde, área combinada y ocupación; `siteRequirements` con nave/ladrillera/cementera 2 y acería
3; huella sobre la unión; permisos ligados al conjunto exacto; completion/upgrade/repair/ClearRuin
heredan el conjunto; la ruina reserva todas las parcelas; venta individual bloqueada; colateral
prorrateado exacto `floor(C/n)` + resto canónico; snapshot V2 con `parcelIds` (la forma anterior se
rechaza); proyección y worker envían el conjunto; IA rival y `findDevelopmentSite` eligen sites
válidos y la automatización hereda el solar al reparar. Los diez golden digests y las doce medidas
de ciudad cambian sólo por superficie canónica, atribuido normalizando `parcelIds`→`parcelId`
(los diez recuperan sus valores previos) y con contraprueba `requiredParcels=1` en
`scenario:seed-1:36000` (mismo digesto, cajas y edificios). Tests A–T, índices, colateral, IA y
automatización en verde; gates y build se registran en el acta
`docs/execution/phase-4/vd7a-multiparcel-domain-2026-10-30.md`. **V.d-7B visual (límites de
parcela, frente vial, selección semántica, picking, tooltip portal, lenguaje de facilities, smoke
visual) sigue pendiente; V.d no se cierra y el playtest humano sigue `PENDING HUMAN PLAYTEST`.**
La aceptación sobre tejido generado separa el site físico compatible del comprable sin dueño y del
site propiedad de una organización antes de ejecutar el flujo real `BuyParcel`; no cambia los
números de capacidad física ni el generador.
La auditoría V.d-7A.1 confirmó que las doce seeds canónicas producen múltiples tripletes industriales
contiguos compatibles con la acería; no existe deuda de alcance de generación.
de contenido/generación.

**V.d-7C (colocación interactiva de proyectos) está ejecutada el 2026-11-02 sobre la rama local
`wip/vd7c-interactive-development-placement`, partiendo de `b6ff2cd` (el árbol funcional de `974cc42`
más la documentación de la fase); `develop` no se ha tocado.** El baseline lo eligió el responsable
después de registrar que `wip/vd7b-spatial-visual-integrity@f70f3bf` se autorregistra como
`BLOCKED — no apto para revisión visual humana` y de que ningún acta aprueba V.d-7B. D-097 queda
ACEPTADA con la forma de comando `placementId` opcional (acta
`docs/execution/phase-4/vd7c-interactive-development-placement-2026-11-02.md`):
`enumerateFootprintCandidates` es la única fuente de huellas legales y `chooseFootprint` toma la
primera, así que la autocolocación anterior y la elección del jugador son el mismo cálculo —verificado
por diferencial contra el `footprints.ts` de `b6ff2cd` en más de 2 000 combinaciones y en unions de 2 y
3 parcelas, con los diez digestos dorados y `canonical-state` intactos—. `StartConstruction` revalida
la identidad antes de tocar cuadrillas, materiales o caja y rechaza un candidato obsoleto con
`PLACEMENT_NO_LONGER_VALID` sin reasignar huella. `GetDevelopmentPlacementCandidates` es petición
técnica de sólo lectura (no avanza tick, no toca el PRNG, no emite permisos, no deja estado canónico)
y responde 24 candidatas por página con el total real. La UI añade `PendingPlacement` transitorio,
capa Phaser propia con fantasma del asset real y numeración de candidatas, controles
Anterior/Siguiente/Rotar/Confirmar/Cancelar con ratón y teclado, y explicación legible cuando no hay
huella legal. La obra se dibuja por etapas derivadas del progreso y las cuadrillas con la posición y el
estado que ya proyecta el dominio; el recinto de propiedad (`property-grounds`) es presentación
determinista sin efecto en gameplay. Gates: lint, typecheck, format, suite completa, build,
`smoke:alpha`, `smoke:vd-core-loop` y `smoke:vd-ux` (25 pasos, 0 errores de página) en verde, más
`art:assets:check` y `art:binaries:check`. **V.d-7B sigue sin certificar y V.d no se cierra: el
playtest humano sigue `PENDING HUMAN PLAYTEST`. V.d-7C **no se declara `READY FOR HUMAN PLAYTEST`**:
el criterio de la fase exige P1 = 0 y su acta registra dos P1 (FPS preexistente agravado por la
unión de tres parcelas y línea V.d-7B sin integrar). El tercero, las tres capturas de evidencia que no
enseñaban su caso, se cerró el 2026-11-02 con la corrida dedicada `pnpm vd7c:evidence:followup` y la
sonda `pnpm placement:reachability`, que además documenta que el panel «cero candidatas» no es
alcanzable en la ciudad entregada. La aceptación de esa deuda y la apertura del playtest corresponden
al responsable.**' 

**Incidencia del entorno registrada:** a mitad de la batería de gates el ejecutor de `pnpm`
12.11.2 comenzó a fallar todo spawn con `Input/output error (os error 5)`. Causa raíz encontrada
en V.d-UX: hay entradas de `PATH` en un SSD externo desconectado (`/media/luis/CacheSSD/...`) y una
`/snap/bin` rota; al recorrer el `PATH`, `execvp` devuelve `EIO` en vez de `ENOENT`. Con un `PATH`
saneado vuelven a funcionar tanto `pnpm` como `git` lanzado desde Node. Los gates se repitieron dos
veces: por invocación directa de los mismos binarios, y con los comandos `pnpm` oficiales bajo el
`PATH` limpio; ambos registros están en el acta de V.d-UX.

**Lo que impide cerrar la fase sigue siendo el playtest humano de §2.4** más el hallazgo P1 de
escala municipal bajo desarrollo extremo: con la banda nueva el 75 % de desarrollo da
55 % de cobertura en security, fire, health y market y 56 % en education —tensión real dentro de
la banda 45-80 %—. Subir ese techo exigiría decisiones de producto (más facilities, cohortes
más grandes) que D-094 no autoriza. `delegated_deferred` dominante, cold graph hitch, snapshots
pre-H1, arte final cívico y la representación visual de la orientación física siguen como deuda
declarada.

WP4.15-V.c.2C-H y V.c.3A/B/C están cerrados: lint, contratos, harnesses, documentación y el 404 de
favicon quedan corregidos; las T e intersecciones publicadas reciben pasos de peatones discretos,
derivados de la máscara vial real; el dressing estático añade farolas, semáforos sólo en
intersecciones completas, bancos, papeleras y vehículos aparcados deterministas. No reabrir el
derivador ni la arquitectura vial: `ROAD_TOPOLOGY_CORE = PASS` y `GRAPHIC_CIVIC_ROADS = PASS`.

Fase 3 cerrada con `GO CONTROLLED ALPHA`. Bajo la excepción D-063 (2026-10-23) el responsable
adelanta la producción de contenido de Fase 4 sin la medición de sesiones reales que exigía
WP3.15; la instrumentación persistente de cohortes/seed queda diferida y debe ejecutarse antes
del cierre de Alpha (WP4.16). La prueba manual del responsable se conserva como evidencia
cualitativa; la medición cuantitativa de 30–60 minutos sigue pendiente para balance financiero.
Los WPs de Fase 4 se ejecutan incrementalmente con plan y checks por WP. WP4.1 (distritos y
generación reproducible) quedó cerrado el 2026-10-23 bajo D-064: perfiles data-driven, anclas
autoradas, expansión procedural, jugabilidad validada, fixtures con hash e inspector de seeds.
WP4.2 (Simulation LOD) quedó cerrado el 2026-10-23 bajo D-065: sistemas del tick nombrados y
medibles, harness de coste por sistema y escala, diez digestos dorados de conservación, crecimiento
sublineal de barrio a ciudad (exponente 0,74 en la media) y LOD agregado documentado pero latente,
porque ningún sistema excede los umbrales en la ciudad máxima que permite el mapa de 64×64.
WP4.3 (oferta y demanda de vivienda) quedó cerrado el 2026-10-23 bajo D-066: demanda segmentada,
deseabilidad por parcela, vacancia y movilidad, índice de renta descubierto por vacancia y acotado,
y conservación observable de toda la evidencia económica anterior.
WP4.4 (empleo y actividad económica) quedó cerrado el 2026-10-23 bajo D-067: mercado laboral
agregado con puestos por planta operativa, índice salarial acotado y propagado al ingreso por
segmento y al presupuesto de renta de los hogares de mercado.
WP4.5 (presupuesto municipal) quedó cerrado el 2026-10-23 bajo D-068: el municipio paga con su caja
real en orden de prioridad, registra descubierto y niveles de servicio, y el recorte reduce la
deseabilidad del barrio.
WP4.6 (servicios urbanos y accesibilidad) quedó cerrado el 2026-10-23 bajo D-069 con el overlay de
mapa diferido a WP4.15: tres servicios con cobertura radial, radio que se satura al crecer, efectos
en accesibilidad, seguridad y calidad, y tasa por unidad ocupada.
WP4.7 (contratos públicos) quedó cerrado el 2026-10-23 bajo D-070: el municipio licita por calendario,
adjudica al menor postor con fianza del 10 % que se conserva, ejecuta con reintento si la tesorería no
alcanza y deja contadores de cumplimiento; la IA rival compite con el mismo comando.
WP4.8 (reputación multidimensional) quedó cerrado el 2026-10-24 bajo D-071: tres grupos con efecto
propio —vecinos, gobierno y banca— valoran de forma opuesta el mismo hecho, la memoria es de 16 hechos
acotados por organización y sólo decae la opinión.
WP4.9 (información imperfecta) quedó cerrado el 2026-10-24 bajo D-072: los accesos público, propio,
inferido y privado se declaran en un registro central, el expediente pertenece a un observador y las
estimaciones se compran con caja, con error declarado y precisión que envejece; ningún digesto dorado se
mueve porque el ruido sale de un arroyo de PRNG separado.
WP4.10 (IA estratégica y facciones) quedó cerrado el 2026-10-24 bajo D-073: dos perfiles con objetivos,
umbrales y puja propios —el conservador reproduce los números históricos, así que la comparación entre
campañas es medible—, posturas que sólo nacen de encuentros reales (sabotaje, desbanco, licitación competida y
roce territorial con la trama a una o dos celdas), memoria de doce acciones en ventana de tres meses y
antirrepetición que escala de −60 al segundo rechazo a salir del menú al tercero. La campaña headless cambió el
diseño: sólo penalizar dejaba al rival con 101 acciones fallidas en doce meses; con la supresión cierra con 12
y 190 ciclos cortados. Ninguna postura ni perfil sale hacia la proyección y siete observables privados del
jugador no mueven la decisión del rival.
WP4.11 (política y elecciones iniciales) quedó cerrado el 2026-10-24 bajo D-074: concejo ficticio de nueve
escaños con legislatura de seis meses y debate dos meses después, cinco ejes de opinión (vivienda, empleo,
seguridad, servicios, impuestos) calculados cada mes desde subsistemas que ya existían y saliencia por segmento
como dato. La transferencia institucional es triple y sobre reglas existentes: el partido que gobierna decide el
orden de recorte del presupuesto, el concejo intenta imponer su propia ordenanza —posponiendo el debate si otra
ley ocupa la mesa, para no borrar nunca una decisión comprada por la jugadora— y su alineamiento modula ±25 puntos
la probabilidad del `LobbyPolicy`. Son tres plataformas exclusivamente datos y ningún candidato, con nomenclatura
ficticia vigilada por prueba. La aceptación está medida: en la campaña de dos años el gobierno alterna con el
estado social (Liga → Suelo Común → Liga → Suelo Común) y con 0 y 50 de influencia la participación, los escaños y
el gobernante salen idénticos; el sistema no mueve ni un saldo. `politics` es el primer agregado de Fase 4 que
entra en `canonicalizeState`, lo que obliga a regenerar los diez digestos dorados —verificado: ocho recuperan su
valor de WP4.10 quitando el bloque y los dos cruces de mes lo recuperan neutralizando la transferencia—.
**WP4.11-H (hardening de sistemas Alpha) quedó cerrado el 2026-10-25 bajo D-075**, antes de WP4.12. Paga la
deuda transversal de WP4.2–WP4.11: el censo electoral sólo admite residentes efectivos (available y
displaced no votan), la tasa de servicios entra en el ánimo fiscal mediante el mismo helper puro que la
cobra (sin doble cobro), `canonicalizeState` cubre los once agregados que faltaban con orden estable y
save/load produce la misma cadena, las referencias de contratos/reputación/inteligencia/facciones se
validan al restaurar, el benchmark mensual mide de verdad el cierre, `lastReason`/`lastAction` del rival
salen de la proyección, la oferta pública y el encargo de inteligencia son jugables de punta a punta, la UI
municipal usa las cuatro categorías reales y muestra el concejo, una ley activa no se re-sortea y la
duración de ordenanzas es única. Los diez digestos se regeneraron con atribución: la serialización
canónica anterior sobre los mismos estados recupera exactamente los diez valores de WP4.11. El cierre
mensual de 800 parcelas domina el coste y cruza el presupuesto p95 de D-065; LOD no se
implementa y la optimización de vivienda queda como deuda medida.
**WP4.11-H.1 (follow-up de corrección) quedó cerrado el 2026-10-25 bajo D-076** sobre el baseline
auditado `83cc25a`, antes de WP4.12 y sin añadir gameplay: `WithdrawPolicy` sólo retira propuestas porque
la ley activa es municipal y caduca sola; el sabotaje no detectado deja de manchar al atacante
(`publiclyAttributedOrganizationId` manda para la reputación, `causedByOrganizationId` es verdad del
motor); el snapshot valida el *tipo* de organización en los roles de empresa; `canonicalizeState` suelta
`clock.runState` y `clock.speed` y guardar corriendo a 4x carga canónicamente igual; los tests de
canonicalización mutan entidades reales; el panel de hacienda muestra la tasa prevista
(`serviceFeeDueNextSettlement`) en vez del acumulado que siempre vale 0; y D-065 se reescribe —cruzar el
disparador de 5 ms abre remediación obligatoria (medir, optimizar exacto, y sólo después LOD)— con el
cierre medido como distribución, hoy sobre 8 layouts × 3 posiciones sintéticas del reloj (p50 ~28 ms,
máximo ~38 ms frente a un tick ordinario de p95 ~0,08 ms; `housing` concentra ~69 %). **Esa distribución
es PROVISIONAL**: no es una campaña longitudinal, así que las muestras de mes 2 y 3 no han vivido el
cierre anterior y llegan sin historia de préstamos, buscadores ni stock acumulado. D-071, el acta de WP4.8
y el resumen de Fase 4 quedan anotados como parcialmente obsoletos donde aún prometían `banks +1` por
desalojo, con la tabla vigente apuntando a `REPUTATION_POLICY.facts`. Antes de WP4.13: (1) reescribir
`measureMonthlyCloses` como campaña longitudinal por semilla, (2) volver a medir, (3) optimizar
`placeSearchers` (`runHousingMarket`) exacto, (4) re-medir, y sólo si sigue fuera, LOD. WP4.12 no debe
añadir trabajo nuevo al cierre sin volver a medir, ahora entendido como "medir longitudinalmente".
**WP4.12 (macroeventos económicos) quedó cerrado el 2026-10-25 bajo D-077** tras reapertura por
auditoría: seis tipos (escasez de materiales, recesión, migración, boom constructivo, crisis de
vivienda, falta de mano de obra) con duración en meses del juego, cota de un evento por tipo (máximo
seis) y modifiers aditivos escalados por intensidad. Trigger mensual determinista con PRNG propio
derivado de la seed y decorrelacionado del económico; el arroyo vive en el snapshot y en el estado
canónico. Los seis modifiers tienen consumidor central: materiales (mercado, arranque de obra y
proyección), renta (`askingRentFor`), demanda y señal de vacancia del mercado de vivienda, deriva
salarial y esfuerzo de obra —nunca un coste en caja artificial—. La IA rival sesga su utilidad por
familia de objetivos con información pública; la proyección publica eventos, intensidad, ventana y
modifiers agregados. Persistencia aditiva con derivación desde la seed para partidas anteriores y diez
digestos regenerados con atribución de superficie. Benchmark longitudinal con A/B
`natural | none | representative | max`, desglose mes 1 / meses 2-3 / maduros 4+ y muestra por cierre
con su carga. El siguiente es la optimización de `placeSearchers` y después WP4.13 (Gameplay LOD y
delegación).
**La optimización exacta de `placeSearchers` quedó hecha el 2026-10-25** (acta
`docs/execution/phase-4/place-searchers-optimization-2026-10-25.md`): los diez digestos no cambian, la
mediana del cierre de vivienda baja de 19,40 a 18,15 ms y la cola del cierre completo mejora hasta un
25 % en los escenarios cargados, pero la media apenas se mueve porque `buildStock` (O(edificios²))
domina el cierre con 17,6 ms de mediana por sí solo. Ese es el siguiente candidato exacto antes de
evaluar LOD.
**WP4.13 (automatización, delegación y LOD mínimo) quedó cerrado el 2026-10-25 bajo D-078**: gestores
diarios de propiedad, finanzas y mantenimiento que emiten los mismos comandos y permisos que la
jugadora (`AssignTenant`, `RequestLoan`+`AcceptLoanOffer`, `RepairBuilding`+`AssignCrewToWorkOrder`),
acotados por día; bandeja priorizada sobre el canal `alerts` existente, ampliado con seguros;
`automation.routineTaskCount` y desglose interno por tipo. Medición en 50/200/800 parcelas: 6/28/121
interacciones manuales frente a 0 del jugador con gestor. Sin LOD nuevo (la deuda de `buildStock`
sigue abierta) y sin `ControlContext` (no hay consumidor). Los diez digestos se regeneran por
superficie. El siguiente es WP4.14 (herramientas internas y balance).
**WP4.14 (herramientas internas y balance) quedó cerrado el 2026-10-25 bajo D-079**: `measureBalance`
(quiebras, vacancia y movilidad, concentración con cuota y HHI, deuda, presupuesto y fila por
organización), `detectInvariantViolations` (cajas, inventarios, tenencia, referencias, préstamos,
automatización, macroeventos y servicios), validador permanente de catálogos, inspector de estado
opt-in (`pnpm state:inspect`) y campaña de balance con seeds registradas
(`pnpm balance:campaign`, 8 semillas × 12 meses × 200 parcelas × 4 estrategias) versionada en
`docs/balance/alpha-baseline-v1.json` y validada por test. Hallazgo: la delegación con mantenimiento
diferido gana caja a la pasiva en 8/8 semillas y elimina la vacancia medida; el mantenimiento
equilibrado queda dominado en caja (31,84 % de vacancia frente a 3,13 %, más coste), registrado como
bandera de balance para tuning posterior, no como invariante rota. El siguiente es WP4.15 (pipeline
artístico y escalado de contenido).
**Revisión del 2026-10-25 (auditoría externa de WP4.14)**: ese dataset **no era una baseline de balance
de gameplay**. La campaña construía el mundo con `createScaledCity`, un arnés de carga que inyecta
5 000 000 de caja y regala parcelas, edificios, inquilinos, préstamos y cuadrillas; con esa caja
`financeCashFloor` no se activa nunca y las cajas finales quedan en 4,8–5,0 millones frente a los 12 000
de la partida real. Se renombra a `docs/balance/synthetic-city-balance-v1.json`
(`worldKind: "synthetic_load_harness"`, conservado como test de esfuerzo) y se añade la baseline jugable
`docs/balance/playable-alpha-baseline-v1.json` (`pnpm balance:playable`): `createInitialState(seed)`,
16 semillas × 12 meses × 4 estrategias ejecutadas **sólo con comandos reales** del jugador, políticas
por `SetMaintenancePolicy`/`SetAutomationPolicy`, rutina de crecimiento idéntica para las cuatro,
`commandAudit` por tipo y determinismo verificado; 62-68 s. Con datos jugables **ninguna estrategia
domina** (ganadoras por semilla: `passive` 8, `delegated_deferred` 5, `maintained` 2,
`delegated_balanced` 1; comparaciones 6/16, 4/16 y 3/16) y el "mantenimiento equilibrado dominado"
queda rebajado a **señal fuerte para investigar**: pierde caja en 12 de 16 semillas pero termina con más
suelo, más edificios y más valor de catálogo. `scripts/build-balance-dataset.mjs` genera los dos
datasets y `balance-dataset.test.ts` valida los dos archivos.
**WP4.15 (pipeline artístico y escalado de contenido) quedó cerrado el 2026-10-25 bajo D-080**:
contrato runtime de assets v1 en shared (edificios con huella, pivote y cuatro estados; personajes con
4/8 direcciones e `idle`/`walk`; hashes y provenance), factoría procedural determinista con 68 SVG en
data URIs (manifiesto de 106 KB, sin binarios ni LFS), integración de edificios en Phaser con pivote y
depth desde metadatos, galería y animación de personajes en el Art Lab, validación de esquema/hashes/
budgets en CI, captura visual con baseline SHA-256 y perfil de 400 sprites a 60 FPS DOM. El arte final
Blender conserva el mismo contrato; la integración de personajes en la escena jugable y el atlas
raster quedan diferidos con decisión registrada. Los smokes de juego siguen verdes con sprites y sus
cajas no se mueven.
**WP4.15-H (endurecimiento pre-cierre, auditoría del 2026-10-25) quedó cerrado el 2026-10-25 bajo
D-081**, sin deshacer commits: `effectiveConstructionWorkRequired` unifica el esfuerzo de obra entre
`StartConstruction` y la proyección; el test de carga de WP4.13 mide diez días reales tras la
maduración; `buildStock` pasa de O(edificios²) a índice espacial de buckets exacto (17,6 → 2,70 ms de
mediana, digestos intactos) y el cierre mensual baja a 15,5–18,9 ms de media según modo macro, aún
fuera del presupuesto p95 y sin hotspot único; la huella participa en depth y posición
(`depthForAsset`/`footprintCenter`) y cada dirección camina con sus propios frames
(`animationFrameFor`); la ruta Blender queda demostrada de extremo a extremo para un edificio y una
variante de personaje (`tools/art-pipeline/blender/runtime_asset.py` +
`scripts/build-blender-assets.mjs`, bundle verificado por `art:blender:check` y consumido por Phaser);
atlas/texture packing y Git LFS se reclasifican como requisitos de Beta con criterio de reapertura
medido y presupuesto de binarios con guarda en CI (`art:binaries:check`); el perfil denso se mide en
Phaser de verdad (400 sprites, cambio de frame y scroll, 60 FPS de mediana) y la regresión visual se
conserva local-only por la inestabilidad del pixel-diff cross-environment; CI usa smoke estructural,
integridad Blender y presupuesto de binarios. Acta en
`docs/execution/phase-4/wp4-15-hardening-2026-10-25.md`.
**WP4.15-H.1 (cámara y Art Lab QA) está implementado el 2026-10-26 bajo D-082 y verificado localmente**: picking mediante la transformación de cámara de Phaser, pan escalado por zoom, zoom anclado al cursor, manifest Blender importable en `src/generated` (PNG en `public`), Art Lab como Asset QA y regresión browser integrada en el smoke Alpha. La simulación no cambia; WP4.16 sigue cerrado hasta completar la verificación CI remota.
**WP4.16 (robustez y cierre alpha) sigue en NO-GO hasta esta revisión y ahora tiene su precondición de
`buildStock` cumplida**; la decisión de LOD agregado con su benchmark posterior forma parte de su
alcance, junto al playtest instrumentado diferido por D-063.

El baseline económico actual cubre calendario
económico (30 minutos reales = un mes a 1×), mercado frente a producción propia, dos cuadrillas
asignables, edificios multiunidad, presupuesto y satisfacción de inquilinos, mantenimiento, rival
público con datos privados ocultos, licitación pública con fianza, reputación por grupos con hechos
registrados, expediente de inteligencia con estimaciones, facciones con memoria y relaciones, concejo municipal
electo que recorta el presupuesto y legisla solo, política
incierta y riesgo con cooldown y conservación de dinero.

El desglose operativo se encuentra en `docs/execution/`. El núcleo determinista, Worker,
snapshot v1, IndexedDB, escena/picking, flujo vertical, benchmark y soak headless están
cerrados. El retest browser carga 500 agentes y 100 estructuras en Worker y Phaser, mide
comandos/backlog/proyección/save-load y cubre 10 minutos a 10 Hz en Firefox y Chromium. Ambos
cumplen los umbrales. Gate 2 queda habilitado. D-055 resuelve el punto `events`/snapshots: los
eventos normales son efímeros, mientras que la memoria histórica se materializará en registros
específicos cuando una regla lo necesite.

El baseline ya valida en código y smoke de navegador: render isométrico/picking, Worker,
tick fijo, seed/PRNG, determinismo, save/load y el primer flujo de producto. Debe seguir midiendo
en sesiones de 30–60 minutos que el ritmo y los trade-offs son comprensibles y sostenibles; la
primera confirmación manual fue OK, pero no incluyó registro cuantitativo.
El HUD incluye un diagnóstico efímero de comandos, transporte y métricas del Worker para que
los playtests puedan identificar rechazos repetidos sin persistir datos no autoritativos.
La comprobación manual básica de esa instrumentación quedó cerrada sin errores ni rechazos;
no reemplaza la validación de producto de Gate 2 ni demuestra todavía agentes funcionales.
La captura de la implementación anterior confirmó una vista técnica. WP2.11 usa una base
map-céntrica con panel operativo superpuesto/plegable, HUD jerarquizado, inspector contextual y
estados legibles; está lista para servir de pantalla representativa a WP2.14 según D-058.

El rework de auditoría quedó implementado bajo D-060. La suite automatizada cubre 100 pruebas,
además de tres benchmarks opt-in; el smoke de producción recorre materiales, producción, compra,
obra, asignación de dos cuadrillas, ocupación, mejora, política, save, reload real, load, rival y
ruta ilegal. Esto cierra la preparación técnica del playtest, no su evidencia humana prolongada.

## Restricciones arquitectónicas que Gate 1 debe respetar

Aunque no implemente multiperspectiva:
- evitar player == company;
- comandos con actor explícito cuando proceda;
- ownership independiente del control;
- organizaciones independientes;
- no hardcodear playerIsMayor/playerIsCriminal;
- no asumir información universal.

## Scope Gate 1

Incluido:
- mapa mínimo;
- cámara;
- interacción;
- simulation core;
- persistencia técnica;
- profiling.

Excluido:
- fiscalidad avanzada;
- banca;
- seguros;
- playable politician;
- playable criminal;
- citizen life simulation;
- ageing/family/dynasty;
- elections;
- multiplayer;
- LLM;
- mundo procedural amplio;
- backend complejo;
- contenido masivo.

## Pregunta de éxito
¿Puede una simulación determinista, desacoplada del render y no acoplada a una única organización del jugador, ejecutarse en navegador con rendimiento suficiente para escalar al prototipo?

## Última ratificación técnica (2026-11-10)

La cartera visual adoptada es la opción 3 de V.l.5c: `full` en `ensanche_ferroviario_oeste`, `ave3`
en `vega_del_cauce`, `mercado_del_norte` y `patios_del_este`, y eje v2 en `barrio_del_umbral`.
La variante vive en `DistrictProfile.roadSectionVariant`; generación, proyección, cobertura de
facilities y valor del suelo usan el mismo resolver. Fixtures de distrito/ciudad y pruebas de seams
quedan regeneradas. La mediana queda fuera de esta entrega.

## Sedes operativas de organización (2026-11-19, D-110)

Se implementó `headquarters` como tipo construible para las dos compañías iniciales. Ambas arquitecturas
(`cupola` y `courtyard`) comparten huella 4×2, solar de dos parcelas contiguas con mínimo 16 celdas,
coste 4 500, materiales 4 cemento / 8 ladrillo / 2 acero y 96 unidades de trabajo. No generan renta ni
aceptan inquilinos; conservan mantenimiento e impuestos. El estado de base provisional/operativa,
variante, accesos, presencia y retorno se guarda en snapshot v3 y se publica en `ViewProjectionV3`.
Los agentes regresan automáticamente tras cerrar una obra o una acción operativa; los retornos usan el
grafo interdistrital y A*. La IA rival puede iniciar la sede con el mismo comando económico y urbanístico.

La búsqueda de solares comprobó 60 seeds para legalidad y acceso en los dos distritos iniciales.
Los PNG de `docs/art/organization-headquarters/concepts/` son referencias generadas, no sprites finales.
La geometría del Building Composer, capturas de gameplay, presupuesto y promoción de ambas variantes
siguen como gate artístico pendiente; el adapter las selecciona por el ID persistido y usa un
fallback procedural semántico de sede, no una vivienda ajena. Véase D-110.


## Spike visual D-111 (2026-11-19)

Se corrigieron las gramáticas piloto del Building Composer y se comparan perfiles `graphic_civic` y PBR con igual semilla y geometría. `row_house` tiene cuatro accesos; `mixed_tenement` exige acceso comercial con toldo; `warehouse` es un solo volumen de bandas con cuatro huecos de carga frontales de 2×3 m. La persiana a escala de camión sigue pendiente. Geometry Nodes mantiene las ocho posiciones medidas, pero no justifica adopción por coste. Kenney Modular Buildings fue evaluado en staging CC0 y no resuelve puertas de carga; Quaternius Ultimate Buildings sigue sin evaluar porque la descarga oficial excedió cuota. Evidencia en `docs/art/material-maquette-spike/`; contexto urbano día/noche y revisión humana completan el gate. No se promueven sprites ni se alteran simulación o saves por D-111.

## Ampliación de fuentes visuales locales (2026-11-20)

Seis packs distintos recibidos en `blender_artist/` fueron trasladados al staging CC0 y registrados
con hash íntegro de árbol, licencia, URL y clasificación en `world-asset-index.json` (1.941 archivos
visuales candidatos). Kenney City Kit Roads era un duplicado exacto de los 487 archivos ya presentes.
Building Kit, Mini Characters, Modular Buildings, Retro Textures Fantasy, Retro Urban Kit y
Quaternius Ultimate Buildings quedan disponibles para curaduría, sin promoción a runtime y sin
escala asumida. Retro Urban ofrece una pieza `wall-a-garage` que merece la próxima prueba del
`warehouse`; el propietario aceptó CC0 para Ultimate Buildings según la ficha específica y se
retiró su bloqueo de licencia. La curaduría y validación técnica siguen pendientes. Véase
`docs/art/NEW-SOURCE-PACKS-2026-11-20.md`.

Ejecución posterior del piloto: Ultimate Buildings CC0 se midió en sus 102 modelos FBX y Blend;
el importador del Composer admite ahora `.blend` porque conserva el enlace al atlas que FBX pierde.
`unitScale=2` se apoya en puertas de 1,82–1,94 m y edificio de cuatro plantas de 10,30 m. Hay un
balcón y una puerta doble Quaternius seleccionados para una receta experimental de `mixed_tenement`;
la nueva silueta usa cubierta plana. Sigue pendiente
la revisión visual humana y no se promueve ningún sprite al runtime. Inventario y pruebas en
`docs/art/new-assets-integration/`.

## Cierre de catálogo previo a WP4.16 (2026-11-25)

- Cierre estático local `c563c62`: catálogo visual 17/17, 26/102 estados, allowlist binaria
  reconciliada y 18 archivos de la matriz de sede obsoleta retirados. Sin push.
- Los enlaces `phase-1b` retirados apuntan al ledger; `pnpm art:docs:links:check` protege los
  Markdown del cierre. El procedimiento de PNG locales vive en `docs/art/ART-PIPELINE.md` §44,
  está limitado a una máquina con staging preparado y no promueve runtime.

- Inventario congelado en `docs/execution/phase-4/catalog-closure/00-inventory-2026-11-25.md`:
  14 personajes definidos, 5 prototipos Kenney y 9 sin producir; 15 edificios runtime y dos sedes
  Composer sin promover.
- Depuración local commits `51f3260` y `116b6e0`: 642 archivos versionados retirados, 24 PNG
  `vf_town_hall_1006*` y otros 630 PNG runtime huérfanos borrados, jobs `qa_mini_*` retirados. La
  guarda `art:runtime-references:check` pasa 1.173/1.173 archivos, 0 ausentes, 0 huérfanos y 0 hashes
  divergentes.
- D-CHAR-01…06 fija Kenney como familia canónica, 34 px/zoom 1× como referencia provisional y la
  aprobación humana antes de runtime. WP-CHAR-04 completa el smoke 14/14 roles y 28/28 frames
  (1.528 comprobaciones, 0 errores/advertencias); el catálogo generado declara 17/17 edificios y
  14/14 personajes. La comparación B/D densa recomienda B; el batch de 504 frames sigue pendiente
  de aprobación humana.
- Revisión visual local `smoke-15`: trabajador B naranja y agentes de seguridad con mayor contraste;
  cascos y gorra reajustados al ancho de la cabeza, con casco de supervisor y gorra de técnico
  desplazados 0,12 unidades hacia atrás. Se eliminaron libreta, carpetas, bolso y caja
  sujetos al brazo porque se incrustaban en la malla del rig sin manos independientes. Se quitó el
  pelo bajo el casco del trabajador B; la técnica recuperó el pelo y la gorra de `smoke-13` tras
  la revisión del usuario, descartando la sustitución de `smoke-14`. Lámina y
  28 PNG en `docs/art/characters/candidates/wp-char-04/`; siguen sin promoción ni aprobación humana.
- Paquete de depósito local `0467a13`. D-112 implementa `cleaning_depot`: municipal, 3×1, solar 4×2,
  +6 celdas de radio local, máximo 36,
  baseline sin depósito exacto y SnapshotV3 compatible. Commit local `f7f628e`; 60/60 pruebas
  focalizadas verdes. Generador v5 y fixtures medidas en 12 ciudades/12 distritos/10 digestos. Las
  48 candidatas Composer de chapa 4 m y 144 capturas en ciudad pasan matriz, hashes y validación
  PNG; la aprobación visual humana sigue pendiente.
- El patio de `cleaning_depot` incorpora camión `veh_garbage`, contenedor y montón CC0 KayKit
  `prp_waste_heap`; el planificador de patio tiene 7/7 pruebas y los catálogos Blender diurno y
  nocturno pasan referencia y presupuesto binario. La composición en ciudad requiere revisión
  visual a escala de juego.
- Paquete de sedes local `4143c42`: `headquarters_cupola` y `headquarters_courtyard` completan
  96 candidatas Composer (48 por mood) y 288 capturas de gameplay: matriz, hashes, huellas, placas
  neutrales, accesos de servicio y
  procedencia pasan el gate técnico con 0 errores de página; la aprobación visual humana sigue
  pendiente.
- La suite completa de simulación termina con 17 fallos, todos baseline de los 18 medidos en
  `116b6e0`; el triplete de acería de la seed 2026 ya pasa con v5. No hay regresiones nuevas.
- `pnpm lint` conserva 51 incidencias preexistentes en 18 archivos no tocados; el lint de los
  archivos añadidos y el resto de gates técnicos de este cierre pasan.
- El estado de los 14 sprites Kenney y del arte Composer del depósito sigue separado entre
  validación técnica, revisión visual humana y promoción runtime. El playtest humano V.d permanece
  `PENDING HUMAN PLAYTEST`.

## Preparación del nuevo mundo con Kenney y edificios nuevos (2026-11-25)

- `smoke-15` es la versión visual de referencia de los 14 personajes: conserva el trabajador B
  corregido y la técnica con el aspecto restaurado. El enlace de revisión de `04-human-review.md`
  ya no apunta a `smoke-06`.
- El runner de batch completo 14×4×(1 idle+8 walk)=504 está implementado. `batch-01` se conserva
  local por clipping de supervisor/firefighter; `batch-02` se detuvo por medición de drift con la
  acción idle; `batch-03` aplica cámara con 5 % de margen, drift por acción, soporte corporal y
  validación por payload de atlas. Resultado: 504/504 frames, 504 hashes únicos, 13.894
  comprobaciones, 0 errores y 14 advertencias walk-0=idle. Luis aprobó el conjunto el 2026-11-26 y
  los 504 frames están promovidos en los bundles diurno y nocturno.
- Las 96 variantes de sedes y 48 del depósito tienen auditoría reproducible por asset: PNG,
  fuentes/licencias, hashes y procedencia de 432 capturas, 0 errores. Tras la aprobación humana se
  promovieron a `runtime-building-variants*.json`: 432 variantes por mood. Los validadores canónicos
  y sus 16 pruebas de mutación pasan.
- El laboratorio Phaser está aislado para revisar los 14 a 34 px sin publicar candidatos en el
  build de producción; 16 capturas pasan sin errores de página. La evidencia final y las decisiones
  humanas se registran en
  `docs/execution/phase-4/catalog-closure/04-human-review.md`.
- Activación: `APPROVED_PROMOTED_VERIFIED_IN_GAME`. La escena usa una caché LRU de 96 MiB y
  calibración por frame a 34 px; no precarga los 504 PNG. Las 13 capturas en la ciudad real pasan
  día/noche, seis estados, cuadrillas idle/walk y save/load SnapshotV3; máximos medidos de caché
  71,6 MiB de variantes y 39,8 MiB de personajes. El playtest V.d sigue `PENDING HUMAN PLAYTEST`.

## Cierre de Gameplay & Runtime Stability Gate (FASE 13, 2026-12-12)

- La matriz de balance FASE 11 cubre 96 campañas deterministas de seis meses; la estrategia
  `delegated_balanced` domina los emparejamientos y el rival no construye producción en esas filas.
  No se ajustaron reglas económicas. El runner FASE 12 ejecutó UI real, save/load, órdenes,
  interacción de campaña de 24 meses y 43 min 55 s sin error de página; en seed 1 ganó el rival.
- En FASE 13: typecheck, build, 59 suites web (501 tests) y arquitectura pasan. Lint conserva 63
  errores en 20 archivos. La simulación se repitió después de alinear un test antiguo con la regla
  FASE 10 de no vender suelo con colateral activo; véase el acta FASE 13 para el recuento final y
  la comparación nominal con FASE 00.
- Benchmark headless de simulación: 20 repeticiones × 20.000 ticks, media del tick 0,477–0,494 ms
  y p95 0,739–0,794 ms por repetición. Benchmark Chromium acotado (5 s warmup, 60 s): 2.076
  frames, p50 28,4 ms, p95 36,8 ms, 0 errores de página, 22 continuaciones sin divergencia y 3/3
  save/load. Estas medidas son observacionales y no certifican GPU ni 60 FPS.
- Recomendación FASE 13: **CONDITIONAL GO** para continuar desarrollo funcional y gráfico. No es
  cierre de release: siguen abiertos el playtest humano V.d, los fallos históricos de simulación,
  el balance de campañas y la revisión visual humana. No se modificaron reglas de gameplay en la
  auditoría. Ver `docs/execution/phase-4/wp-gameplay-stability/13-gate-decision.md`.
