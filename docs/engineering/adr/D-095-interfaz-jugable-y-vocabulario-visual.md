# D-095 — Interfaz jugable, paneles contextuales y vocabulario visual

Fecha: 2026-10-30. Estado: aceptada. Fase: V.d-UX.

## Contexto

V.d construyó una ciudad 3×3 con economía, producción, deuda, política, servicios espaciales y
presentación isométrica, pero la interfaz conservaba la forma de una herramienta interna de Alpha:
un panel lateral permanente que competía con la ciudad, sistemas heterogéneos visibles a la vez,
ticks e identificadores técnicos en la superficie del jugador, ninguna iconografía coherente, ni
miniaturas de lo que se puede construir, ni notificaciones conectadas con su origen. La
especificación `docs/execution/phase-4/vd-ux-playable-interface-spec.md` fija el contrato; esta
decisión registra las reglas permanentes que salen de ella.

## Decisiones

1. **La ciudad es el producto y la UI es soporte.** No existe panel lateral permanente. El
   viewport ocupa el resto de la pantalla; el panel contextual se abre con la selección o con un
   hub, se cierra con × o Escape y devuelve el espacio al mapa. Es presentación: no cambia ninguna
   regla ni el estado autoritativo.

2. **Contexto antes que catálogo; hubs para lo global.** La selección decide qué se muestra
   (parcela, edificio con pestañas, obra, rival, equipamiento, espacio público). Los sistemas
   globales viven en hubs: Gobierno (ordenanzas, fiscalidad, presupuesto, servicios, concejo,
   reputación, contratos), Finanzas (posición, préstamos, garantías, atrasos, refinanciación,
   subastas), Cartera (activos, rentas, condición, mantenimiento, deuda, seguro, excepciones) y
   Ciudad (distritos, competencia, clima, empleo, vivienda). **No se inventa un banco físico**: el
   hub se abre desde el HUD y desde el Ayuntamiento, no desde una entidad espacial que el motor no
   tiene.

3. **El shell consume la proyección existente y sólo la amplía con datos derivados.** La UI no lee
   `GameState` ni reimplementa elegibilidad. Se añadieron a la proyección dos campos de calendario
   (`ticksPerDay`, `daysPerMonth`) para traducir ticks a fechas sin copiar constantes del motor, y
   las razones de bloqueo se explican con los números que ya viajan (inventario, caja, cuadrillas,
   usos permitidos). El estado leído/no leído de las notificaciones es presentación local y no
   entra en `GameState`.

4. **El vocabulario de implementación no llega al jugador.** Prohibido mostrar ticks, IDs
   (`building_…`, `parcel_…`, `crew_…`, `org_…`), nombres de enums o de propiedades. Todo pasa por
   un catálogo central de etiquetas y formateadores que se prueba por texto. El diagnóstico técnico
   queda detrás de `?debug=1`.

5. **Iconografía y miniaturas derivan del contrato de assets.** `UiIcon` es un registro único de
   SVG internos 24×24 con `currentColor`; `BuildingThumbnail` lee el frame `complete` del
   `RuntimeAssetManifestV2` que dibuja la escena, con preferencia por el asset de Blender cuando el
   tipo lo declara. No hay una segunda colección de miniaturas ni SVG sueltos por componente.

6. **El catálogo de capas tiene una sola fuente.** `ui/overlay-catalog.ts` define grupos, iconos,
   etiquetas y leyendas, y la escena importa de ahí sus colores: la leyenda no puede desviarse de
   lo que se pinta. Se añade la capa `none` (vista normal) que retira todo color semántico.

7. **Los overlays de servicio muestran cobertura potencial en suelo vacío.** Un solar sin edificio
   tiene demanda activa 0 por H2-05, así que pintarlo «sin cobertura» era alarmante y falso; lo que
   el jugador necesita saber es si el servicio llegaría al construir (H2-10). Es presentación: no
   reserva capacidad ni altera `serviceCoverage` ni el land value.

8. **Las notificaciones son alertas derivadas, no eventos nuevos.** Se categorizan por `kind`, se
   sanean los IDs del mensaje del motor y se resuelven a un destino semántico (parcela o hub). El
   click navega; no ejecuta comandos. Los indicadores de mundo (incendio/colapso, mantenimiento
   crítico, obra sin cuadrilla) se limitan a doce, se agrupan por prioridad y se ocultan en zoom
   lejano salvo los críticos.

9. **El onboarding es una capa de presentación.** Propone el siguiente paso según el estado
   (parcela → proyecto → materiales → cuadrilla → obra → operación → finanzas/gobierno) sin crear
   misiones ni escribir en `GameState`.

## Refinamiento visual implementado (2026-11-30)

- La piel de HUD y paneles combina papel cálido, tinta, latón, contorno marcado y sombras breves,
  con una jerarquía compacta de tycoon y detalles expresivos de cómic original. Conserva el contraste
  de día/noche y no añade adornos que oculten cifras.
- El acceso rápido de ciudad es un minimapa plegable 3×3 sobre el viewport. Su ficha cerrada muestra
  el distrito observado; desplegada presenta los nueve nombres, edificios propios/rivales y alertas.
  Orden y métricas proceden de `ViewProjectionV3.city.districts`; seleccionar sigue usando
  `session.selectDistrict`, así que la vista de Phaser cambia sin crear comandos de simulación.
- El onboarding se oculta mientras hay una selección o un hub abierto y reaparece al cerrar el panel,
  para que los dos overlays no compitan por el mismo espacio.
- Captura reproducible de la escena con comandos reales de compra y construcción, más cuatro vistas
  de día/noche en 1366×768 y 1920×1080: `docs/art/golden/caricature-ui/manifest.json` y
  `pnpm ui:caricature:capture`.

## Ajuste de navegación ilustrada (2026-12-01)

- Ciudad, Gobierno, Finanzas y Cartera usan los pictogramas pequeños de la lámina de UI entregada;
  las etiquetas son texto HTML y se ocultan sólo en el HUD estrecho, con nombre accesible persistente.
  El atlas `SectionIcon` sirve a la navegación ilustrada. `UiIcon` conserva los glifos operativos y
  `BuildingThumbnail` sigue leyendo exclusivamente los assets runtime del edificio.
- Los personajes aparecen en los hubs expandidos. Una ficha de edificio u obra muestra su miniatura
  real en cabecera, con el pictograma de la sección superpuesto. Las otras selecciones espaciales
  muestran icono de sección; ninguna implica la presencia de una persona inexistente en la partida.
- Evidencia: `docs/art/golden/caricature-ui/manifest.json`, incluidas capturas del hub Gobierno y
  comprobación de accesos compactos a 640 px.

## Integración Landlord UI v2 (encargo de Luis, 2026-12-01)

- El art kit `docs/art/landlord-ui-art-kit-v1/` sustituye las láminas de recortes como fuente de
  runtime cuando ofrece un equivalente: 45 SVG independientes y PNG RGBA de ocho personajes se
  copian bajo `apps/web/public/assets/ui/landlord-illustrated/v1/`; los hashes y el origen están en
  `provenance.json`. Las exportaciones PNG de iconos no se duplican.
- `SectionIcon` mantiene sus IDs y usa los SVG de sección. `CharacterPortrait` mantiene los nombres
  públicos antiguos; seis roles con equivalencia usan los retratos independientes, mientras
  mantenimiento, inspector, rival e informador conservan temporalmente los recortes anteriores.
  Un rival empresarial no se representa como mafioso. `UiIcon`, su serialización para Phaser y
  `BuildingThumbnail` no cambian.
- Los hubs pueden mostrar un personaje y un icono de sección; el inspector de obra incorpora la
  jefa de obra y un mensaje determinista basado en el progreso y tiempo proyectados. La miniatura
  runtime real del edificio sigue en la cabecera. La ciudad 3×3 expone el rol de distrito cuando
  está disponible, junto con nombres y cifras proyectadas.
- El minimapa y los paneles usan superficies de papel legibles en ambos moods. Los nombres de
  navegación siguen siendo texto HTML y desaparecen sólo en el formato compacto; cada icono conserva
  etiqueta accesible y fallback controlado. Sin cambios en simulación, proyección ni guardado.
- Captura y verificación real, incluidos los estados exigidos y pendientes, se registran en
  `docs/art/golden/illustrated-ui-v2/IMPLEMENTATION-REPORT.md` y `manifest.json`.

## Consecuencias

- `App.tsx` deja de ser un monólito: 1 912 → 539 líneas, con la sesión en
  `session/use-game-session.ts` y la presentación en `ui/`. El estado de selección y de panel vive
  en el shell.
- Contratos nuevos cubiertos por tests: registro de iconos, catálogo de ayuda, etiquetas sin ticks
  ni IDs, miniaturas 15/15, razones de bloqueo, derivación y navegación de notificaciones, pasos de
  onboarding y objetivo de cámara/selección en la escena.
- La simulación no cambia: los tests de conservación y los gates de coste se mantienen.
- El playtest humano sigue pendiente; esta decisión no cierra V.d.

## Configuración previa a la partida (2026-12-09)

La portada usa el lenguaje visual de papel cálido, tinta y latón de esta ADR. El worker se conecta
sin crear `GameState` ni iniciar el reloj; la sesión sólo se inicia al elegir «Iniciar partida» o
«Inicio rápido». Inicio rápido usa Villa, 12 000 u., rival prudente y seed 1. La configuración
manual ofrece 6/9/12 distritos, caja inicial de 1 000–100 000 u., seed uint32 y estrategia
inicial del rival prudente/expansiva. Son opciones que el motor ya puede aplicar; no se exponen
controles de contenido sin efecto real. La configuración de origen queda en el snapshot v3 como
metadatos opcionales; un guardado antiguo sin ellos se copia con 12 000 u. y rival prudente.
Se puede continuar un slot local o un JSON descargado, y copiar la configuración del mismo para
crear una partida nueva. Cargar valida el snapshot antes de entregarlo al worker. El HUD permite
descargar el snapshot, además del guardado en IndexedDB.

### Referencias comparables consultadas

- [OpenTTD: New Game](https://wiki.openttd.org/en/Manual/New%20game) separa tamaño de mapa,
  fecha y densidad de ciudades e industrias. Su
  [menú principal](https://wiki.openttd.org/en/Manual/Game%20interface) separa nueva partida y
  cargar partida; sus [opciones de dificultad](https://wiki.openttd.org/en/Archive/Manual/Settings/Difficulty)
  incluyen financiación y velocidad de competidores. Aplicación aquí: tamaño, caja y presión rival
  son decisiones de partida; «Continuar» y «Copiar ajustes» son acciones distintas.
- [Factorio: generador de mapa](https://wiki.factorio.com/Map_generator) expone seed, tamaño,
  recursos y condiciones de amenaza. Su
  [map exchange string](https://wiki.factorio.com/World_generator#Map_exchange_string)
  permite recuperar de un save la configuración para generar otro mundo. Aplicación aquí: la seed
  es explícita y un archivo descargado puede recuperar la configuración de origen sin alterar
  el estado guardado.

Evidencia local: `packages/simulation/src/game-setup.test.ts`, typecheck y prueba en Chromium
real con inicio, descarga, importación, copia de seed/caja/tamaño y continuación de 12 distritos.
La aceptación visual humana y el balance de cada tamaño siguen pendientes.

### Ajuste visual y ayuda de portada (2026-12-09)

La portada reutiliza los SVG originales del kit ilustrado. Una ayuda contextual `?` por sección
explica el efecto real de las elecciones; el botón de ayuda conserva el texto visible al recibir
foco o clic. El emblema de la cabecera se oculta en pantallas estrechas para dejar espacio al
texto; los iconos de las opciones siguen visibles. El HUD de Día usa papel claro y tinta oscura, incluido el acceso a Cartera;
Noche mantiene su piel oscura. El mensaje técnico de conexión ya no ocupa una franja bajo el HUD;
los mensajes de error de sesión siguen apareciendo cuando existen.

Evidencia: typecheck y lint focalizado sin errores; Chromium a 1366 y 390 px con ayudas visibles,
sin desbordamiento horizontal, Inicio rápido y HUD diurno claro sin franja de estado. Los smokes
antiguos que esperan el texto técnico necesitan actualizar su selector antes de volver a usarse.

### Portada compacta y guardados claros (2026-12-09)

La portada ofrece 1, 3, 6, 9 y 12 barrios; Inicio rápido arranca ahora en 1. El emblema ilustrado
de ciudad con la marca Landlord sustituye al retrato en la cabecera. Hay una sola ayuda `?` por
sección: tamaño, recursos/mapa, competencia y partidas anteriores. Dentro del juego, «Guardar
local» reemplaza el slot manual de IndexedDB de este navegador; «Exportar JSON» descarga una
copia independiente que puede importarse desde la portada; «Restaurar» recupera el último
guardado manual local y sustituye el progreso actual. El guardado automático mensual sigue en
un slot separado y aparece en la portada.

Verificados en Chromium los perfiles 1 y 3, el guardado local, la descarga JSON y la restauración.
