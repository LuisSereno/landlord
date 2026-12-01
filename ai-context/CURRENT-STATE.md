# Estado vigente para agentes

Actualizado: 2026-12-01. Leer este archivo antes de la historia extensa de `PROJECT-STATE.md`.

## Interfaz caricaturesca y mapa global (2026-11-30)

- Luis eligió el 2026-12-01 `Plantilla de personajes de Landlord.png` como referencia para los
  personajes de interfaz, por su afinidad con el catálogo Kenney. El ZIP de retratos ilustrados no
  define el estilo elegido. La lámina se integró como atlas SVG en los hubs expandidos; los retratos
  son presentación y no añaden roles jugables al Gate actual. Captura visual de partida
  completada en día/noche y 1366×768/1920×1080; incluye compra, construcción y edificio terminado.
  Evidencia actualizada en `docs/art/golden/caricature-ui/manifest.json`.
- El shell aplica papel cálido, tinta y latón con contornos y sombras más expresivos; HUD y paneles
  mantienen su jerarquía, foco visible y contraste de día/noche.
- La navegación rápida usa un minimapa plegable con los nueve distritos y un resumen de edificios y
  alertas. Seleccionar una ficha cambia el distrito observado con el selector existente de sesión.
- El onboarding se suspende mientras hay panel contextual o hub abierto y reaparece al cerrarlo.
- Verificación en partida real: compra de parcela, obra y edificio; minimapa con teclado y cambio
  reflejado en proyección Phaser; cierre contextual por Escape; cuatro capturas de minimapa y una de
  obra en curso. Evidencia: `docs/art/golden/caricature-ui/manifest.json` (0 errores de página).
- Corrección de iconografía 2026-12-01: los accesos compactos Ciudad/Gobierno/Finanzas/Cartera usan
  los pictogramas pequeños, sin texto incrustado, de `Landlord_UI_Personajes_Interactivos.zip`;
  muestran etiqueta HTML cuando cabe y conservan `aria-label` en 640 px. Las fichas de edificio/obra
  muestran la miniatura runtime del tipo en la cabecera con el icono de sección superpuesto; las
  fichas espaciales ya no muestran personajes. Los retratos quedan en los hubs expandidos. Evidencia:
  seis capturas en `docs/art/golden/caricature-ui/manifest.json`, 8 agentes proyectados, 9 distritos,
  cambio reflejado en Phaser, cierre por Escape, HUD compacto comprobado y 0 errores de página.
  Copias WebP de ejecución: secciones 597 KB y personajes 144 KB; `pnpm art:binaries:check` pasa
  con excepción nombrada sólo para la captura QA diurna de 1920×1080.
  Pendiente: aceptación estética del usuario sobre las capturas.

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

- Rama de trabajo activa: `wip/organization-headquarters`, HEAD `b0ccba5` al 2026-11-27 (alineado con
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
