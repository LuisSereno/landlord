# Índice maestro de documentación

## Producto
- product/01-product-vision.md — visión, pilares y límites.
- product/02-game-design.md — bucles jugables y sistemas.
- product/03-economy-and-real-estate.md — economía, suelo, deuda e inmuebles.
- product/04-crime-and-factions.md — economía ilegal, policía y facciones.
- product/05-politics-and-society.md — política municipal, votantes y regulación.
- product/06-ai-and-emergent-simulation.md — comportamiento, memoria y emergencia.
- product/07-long-term-progression.md — progresión, distritos y longevidad.
- product/08-fiscality-operations-and-public-economy.md — impuestos, tasas, licencias, mantenimiento, banca, servicios urbanos y economía pública.
- product/09-multi-perspective-life-simulation.md — visión de persona persistente, roles transitables, Gameplay LOD y posibles perspectivas futuras.
- product/10-interactive-development-placement.md — especificación de producto de V.d-7C: colocación interactiva, coreografía de obra, cuadrillas y recinto de propiedad.

## Ingeniería
- engineering/01-architecture.md — arquitectura objetivo.
- engineering/02-simulation-engine.md — motor de simulación.
- engineering/03-web-stack.md — stack web.
- engineering/04-persistence.md — snapshots, guardados y backend.
- engineering/05-ai-architecture.md — arquitectura de agentes.
- engineering/06-multiplayer-future.md — preparación para multijugador.
- engineering/07-player-identity-roles-and-capabilities.md — separación entre jugador, persona, organización, rol, control y capabilities.
- engineering/adr/README.md — decisiones arquitectónicas/técnicas detalladas; D-046 a D-052 cubren Gate 1, D-053/D-054 fijan el arranque artístico, D-055 resuelve eventos, D-056 a D-060 gobiernan el baseline económico de Gate 2, D-061 exige el spike de agentes, daño e incidentes, D-062 fija la producción física localizada, D-063 registra la excepción de entrada a Alpha, D-064 la generación procedural de distritos, D-065 el coste medido del tick con el LOD espacial latente, D-066 el mercado de vivienda segmentado con precio descubierto por vacancia, D-067 el mercado laboral agregado y su conexión con la capacidad de alquiler, D-068 el presupuesto municipal con prioridad de gasto y niveles de servicio, D-069 los servicios urbanos con cobertura radial, D-070 los contratos públicos con licitación, fianza y ejecución, D-071 la reputación multidimensional con tres grupos y memoria de hechos, D-072 el registro de accesos con expediente de estimaciones imprecisas, D-073 los perfiles de facción con postura por encuentro y memoria antirrepetición, D-074 el concejo municipal electo con opinión por ejes y transferencia del presupuesto, D-075 el hardening transversal de los sistemas Alpha y D-076 el follow-up de corrección que la auditoría de ese hardening exigió antes de WP4.12; D-077 a D-086 cubren macroeventos, delegación, herramientas internas, contrato de assets, binarios, cámara, licencias, promoción del renderer Graphic Civic y topología vial; D-087 a D-092 gobiernan V.d (ciudad 3×3, SnapshotV2, tejido urbano, mercados por distrito y equipamientos municipales); **D-093** cierra la integridad urbana dejada por esas fases: identidad espacial `districtId + cell`, huella de edificio autoritativa, contrato completo de permiso, servicios ligados al edificio físico y `RuntimeAssetManifestV2`; **D-094** (V.d-H2) reancla la demanda al desarrollo urbano, sustituye el Voronoí estricto por greedy capacity-aware, calibra la capacidad por servicio, suaviza la respuesta al presupuesto, expone cobertura potencial en parcelas vacantes y completa la presentación fiel al footprint físico (catálogo procedural 15/15, orientación de dominio separada del azimut de cámara); **D-095** (V.d-UX) fija el shell jugable, los paneles contextuales y el vocabulario visual; **D-096** (V.d-7A) establece el contrato multi-parcela `parcelIds`, los requisitos de solar, la reserva de complejo, el permiso por conjunto exacto y el colateral prorrateado; **D-097** (V.d-7C) expone esa misma colocación como candidatas legales
deterministas, añade `placementId` a `StartConstruction` con revalidación autoritativa y convierte la
obra en proceso visible con cuadrillas y recinto derivados.

## Arte

- [Building Catalog](art/BUILDING-CATALOG.md) — catálogo de tipos de dominio y evidencia de geometría.
- [Organization Headquarters](art/organization-headquarters/README.md) — contrato operativo, identidades visuales y gate de procedencia para las dos mansiones.
- [Cleaning depot](art/cleaning-depot/README.md) — contrato municipal, cobertura radial, persistencia y gate de arte del depósito de limpieza.
- [Catalog closure inventory](execution/phase-4/catalog-closure/00-inventory-2026-11-25.md) — inventario verificable de personajes, edificios y descartes antes de producir o promover.
- [Asset retirement ledger](execution/phase-4/catalog-closure/01-retirement-ledger.md) — IDs, motivos y commit de retirada del arte descartado.
- [Municipal cleaning depot](execution/phase-4/catalog-closure/02-cleaning-depot.md) — contrato, cobertura, persistencia y medición del depósito municipal.
- [Human catalog review](execution/phase-4/catalog-closure/04-human-review.md) — checklist de aprobación visual humana; V.d playtest sigue independiente.
- [Catalog verification](execution/phase-4/catalog-closure/05-verification.md) — gates técnicos, atribución de fallos y límites humanos del cierre.
- [Caricature UI capture](art/golden/caricature-ui/manifest.json) — evidencia reproducible de la interfaz caricaturesca, minimapa 3×3 plegable y escena de gameplay en día/noche y 1366×768/1920×1080.
- [Landlord UI v2 implementation report](art/golden/illustrated-ui-v2/IMPLEMENTATION-REPORT.md) — integración del kit ilustrado, capturas de partida real, resultados y límites de validación.
- `apps/web/public/assets/ui/landlord-characters/manifest.json` — procedencia y uso de la lámina seleccionada como atlas de retratos de interfaz.
- `apps/web/public/assets/ui/landlord-sections/manifest.json` — procedencia y recortes sin texto de los pictogramas de navegación entregados en el ZIP.
- [World Visual Foundation](art/WORLD-VISUAL-FOUNDATION.md) — WP4.15-V.h: Asset Knowledge Base, catálogos semánticos y dressing contextual determinista para la ciudad completa.
- [World Asset Audit](asset-library/world-asset-audit.md) — auditoría total de fuentes (discovered/indexed/classified/runtime-ready/excluded).
- [World Asset Dictionary](asset-library/world-asset-dictionary.md) — vocabulario del índice: estados, categorías, taxonomías de vehículo/actor/clip, procedencia.
- [World Asset Coverage](asset-library/world-asset-coverage.md) — cobertura por categoría y por vocabulario de Building/District/PublicSpace + gaps reales.
- [Character Factory](art/CHARACTER-FACTORY.md) — catálogo offline de roles, variantes y animaciones.
- art/README.md — entrada a la documentación artística y estado de gobernanza.
- art/ART-BIBLE.md — dirección visual v0.1, lenguaje de formas, escala, cámara, UI, VFX y legibilidad.
- [Dirección visual: maqueta urbana material](art/MATERIAL-MAQUETTE-DIRECTION.md) — criterios y gate para el spike de edificios, mundo y HUD.
- [Evidencia A/B de maqueta material](art/material-maquette-spike/README.md) — comparación HUD/terreno y candidatos Composer, sin promoción a runtime.
- [Matriz de capacidades gráficas (D-111)](art/graphics-capabilities/README.md) — 19 tecnologías probadas de verdad con su evidencia visual, estado, licencia y decisión de integración.
- [Art Pipeline](art/ART-PIPELINE.md) — pipeline Blender/prerender/atlases/Phaser y procedimiento reproducible de evidencia PNG local (§44).
- art/ASSET-NAMING.md — convenciones de IDs, nombres, anchors, footprints y atlases.
- art/PERFORMANCE-BUDGET.md — budgets y QA visual, accesibilidad y localización.
- art/ASSET-CHECKLIST.md — Definition of Done de assets.
- art/CONTRIBUTING-ART.md — reglas para contribución abierta, licencias y provenance.
- art/VISUAL-DIRECTION-SPIKE.md — experimento que debe validar la dirección antes de producción masiva.
- art/OPEN-DECISIONS.md — matriz de decisiones artísticas todavía no ratificadas.
- art/BOOTSTRAP-ASSET-LIBRARY.md — librería CC0 descargada, estrategia coste ~0, Building/Character Factory y reglas de staging.
- [Paquetes visuales recibidos en noviembre de 2026](art/NEW-SOURCE-PACKS-2026-11-20.md) — conciliación con fuentes existentes, licencias, inventario y criterios para usar los seis packs nuevos en el mundo.
- [Visual asset purchase decision](art/VISUAL-ASSET-PURCHASE-DECISION.md) — cierre V.e: no se requiere compra.

## Planificación
- planning/01-roadmap.md
- planning/02-wbs-edt.md
- planning/03-user-stories.md
- planning/04-estimates-and-team.md
- planning/05-risk-register.md
- planning/06-gates-and-mvp.md

## Ejecución
- execution/README.md — entrada al plan maestro ejecutable por fases.
- [WP4.15-V.14 baseline Phaser 4.2.1](execution/phase-4/wp4-15-v14/00-baseline-phaser421.md) — mediciones de entorno, suites, benchmark de navegador y límites de la evidencia visual previa al upgrade.
- [WP4.15-V.14 Phaser 4.3.0](execution/phase-4/wp4-15-v14/01-upgrade-phaser430.md) — actualización exacta, compatibilidad oficial y verificación del arranque.
- [WP4.15-V.14 cámara y picking](execution/phase-4/wp4-15-v14/02-camera-picking-compatibility.md) — interacción de cámara, selección de parcela/edificio y cambio de distritos en runtime.
- [WP4.15-V.14 SDF](execution/phase-4/wp4-15-v14/03-sdf-compatibility.md) — comparativa con/sin SDF en cuatro zooms; SDF queda activo.
- execution/phase-4/wp-gameplay-stability/00-baseline.md — baseline técnico previo del Worker/UI y suite.
- execution/phase-4/wp-gameplay-stability/01-baseline-failures.md — corrección de la expectativa de retorno a sede tras D-110.
- execution/phase-4/wp-gameplay-stability/02-browser-observability.md — script y mediciones cortas del juego real en navegador a 1×/4×/8×.
- execution/phase-4/wp-gameplay-stability/03-worker-backpressure.md — evidencia de coalescencia Worker/UI y callbacks al destruir cliente.
- execution/phase-4/wp-gameplay-stability/04-effective-speed.md — comparación 1×/4×/8×/16×, equivalencia de ticks y métricas del scheduler.
- execution/phase-4/wp-gameplay-stability/05-runtime-feedback.md — velocidad observada y estados accesibles de órdenes en cola, aceptadas y rechazadas.
- execution/phase-4/wp-gameplay-stability/06-canonical-valuation.md — criterio común de patrimonio, desglose financiero/campaña y límites de WIP/liquidación.
- execution/phase-4/wp-gameplay-stability/07-campaign-result.md — presentación del marcador, continuidad de la partida y estimación de duración sin cambiar los 24 meses.
- execution/phase-4/wp-gameplay-stability/08-rival-vacancy-diagnosis.md — causas observables de vacancia, filtro diario/cooldown y privacidad del diagnóstico interno.
- execution/phase-4/wp-gameplay-stability/09-rival-tenant-selection.md — selección rival determinista con presupuesto, distrito, capacidad y dispatcher real.
- execution/phase-4/wp-gameplay-stability/10-rival-economic-adaptation.md — comparación multi-mes y recuperación con `SellParcel` sólo ante vacancia persistente y sin demanda elegible.
- execution/phase-4/wp-gameplay-stability/11-playable-balance.md — dataset de 96 campañas comparables, variabilidad por seed/ciudad/estrategia, señales de dominancia y límites del proxy de inactividad.
- execution/phase-4/wp-gameplay-stability/artifacts/fase11-competitiveness-2026-12-12.json — resultados reproducibles con seeds, estrategias, perfiles, métricas e invariantes.
- execution/phase-4/wp-gameplay-stability/12-browser-playtest.md — partida real controlada por la UI, restauración, 77 comprobaciones de interacción, soak completo y límites humanos.
- execution/phase-4/wp-gameplay-stability/artifacts/fase12-playtest-2026-12-12/playtest.json — log estructurado de las 22 operaciones, campaña de 24 meses, errores, latencias y memoria Chromium.
- execution/phase-4/wp-gameplay-stability/artifacts/fase12-playtest-2026-12-12/ — 22 capturas de hitos desde nueva partida hasta marcador y continuación.
- execution/phase-4/wp-gameplay-stability/13-gate-decision.md — consolidación FASE 00–12, fallos nominales, benchmark, balance, aceptación humana y recomendación del gate.
- execution/00-modelo-de-ejecucion.md — gobierno, calidad, gates y uso de agentes.
- execution/01-fase-0-preparacion.md — cierre de definición y preparación del backlog.
- execution/02-fase-1-gate-1.md — viabilidad técnica y desglose detallado.
- execution/03-fase-2-gate-2.md — prototipo y viabilidad de producto.
- execution/04-fase-3-vertical-slice.md — profundidad representativa y evaluación comercial.
- execution/05-fase-4-alpha-sistemica.md — ciudad y sistemas conectados a escala.
- execution/06-fases-5-y-6-beta-lanzamiento.md — estabilización, release y operación.
- execution/07-expansiones-futuras.md — roles, perspectivas y life simulation no comprometidos.
- execution/PLANTILLA-TAREA-LUNA.md — contrato para tareas pequeñas y poco ambiguas.
- execution/SECUENCIA-LUNA.md — colas de ejecución y criterio para usar el nivel mínimo seguro.
- execution/MATRIZ-TRAZABILIDAD.md — gates, capacidades, evidencia y fuentes.
- execution/phase-0/PHASE-0-CLOSURE.md — acta de cierre de Fase 0 y entrada operativa a Gate 1.
- execution/phase-0/gate-1-charter.md — alcance, demo, evidencia y decisión del gate.
- execution/phase-0/contracts.md — wire contracts, entidades mínimas y snapshot v1.
- execution/phase-0/benchmark-plan.md — fixture, metodología y budgets.
- execution/phase-0/risk-and-evidence-matrix.md — riesgos, señales y pruebas de cierre.
- execution/phase-0/gate-review-template.md — plantilla de decisión GO/REWORK/STOP.
- execution/phase-0/gate-1-backlog.md — WP1.1 y WP1.2 preparadas para Luna.
- execution/phase-1/benchmark-baseline-2026-10-20.md — baseline headless y smoke de navegador de WP1.14.
- execution/phase-1/soak-baseline-2026-10-20.md — baseline headless y procedimiento de soak de WP1.15.
- execution/phase-1/gate-1-review-2026-10-20.md — acta de auditoría y decisión de Gate 1.
- execution/phase-1/gate-1-retest-2026-10-21.md — evidencia del retest continuo y del navegador de Gate 1.
- execution/phase-2/gate-2-baseline-2026-10-21.md — baseline de implementación y smoke reproducible del bucle de producto.
- execution/phase-2/wp2-15-implementation-2026-10-22.md — informe de implementación de agentes, daño e incidentes.
- execution/phase-2/gate-2-review-2026-10-23.md — decisión `CONDITIONAL GO` y condición visual de cierre.
- execution/phase-3/wp3-2-implementation-2026-10-23.md — evidencia de producción física localizada.
- execution/phase-3/wp3-3-financial-projection-2026-10-23.md — baseline de posición financiera y previsión de caja.
- execution/phase-3/wp3-4-banking-debt-2026-10-23.md — banco independiente, deuda, amortización, mora y persistencia.
- execution/phase-3/wp3-5-taxation-2026-10-23.md — tasas de transmisión y propiedad, exenciones y liquidación.
- execution/phase-3/wp3-6-maintenance-2026-10-23.md — mantenimiento automático, deterioro, política y backlog.
- execution/phase-3/wp3-7-insurance-2026-10-23.md — aseguradora, coberturas, primas, claims y exclusiones.
- execution/phase-3/wp3-8-zoning-permits-2026-10-23.md — zoning, usos permitidos, permisos y caducidad.
- execution/phase-3/wp3-9-auctions-insolvency-2026-10-23.md — subastas, refinanciación, ejecución e insolvencia inicial.
- execution/phase-3/wp3-10-rival-financial-ai-2026-10-23.md — IA rival financiera, liquidez, recuperación y persistencia.
- execution/phase-3/wp3-11-municipal-policy-2026-10-23.md — catálogo municipal, trade-offs, lobby, retirada y efectos económicos.
- execution/phase-3/wp3-12-automation-ux-2026-10-23.md — rutina de cartera, excepciones, comparador y overlays operativos.
- execution/phase-3/wp3-14-persistence-observability-2026-10-23.md — saves phase3-dev, autosave local, corrupción y observabilidad.
- execution/phase-3/wp3-15-validation-2026-10-23.md — suite, smoke, benchmark, soak y decisión condicional del slice.
- execution/phase-4/wp4-1-districts-generation-2026-10-23.md — perfiles de distrito, generación determinista desde seed, jugabilidad validada, fixtures con hash e inspector.
- execution/phase-4/wp4-2-simulation-lod-2026-10-23.md — coste del tick por sistema y escala, digestos dorados de conservación, verificación diferencial y LOD agregado latente.
- execution/phase-4/wp4-3-housing-market-2026-10-23.md — demanda segmentada, deseabilidad por parcela, vacancia, movilidad, índice de renta acotado y conservación de la evidencia económica.
- execution/phase-4/wp4-4-employment-2026-10-23.md — mercado laboral agregado, salario acotado, ingreso por segmento y conexión con la asequibilidad de la vivienda.
- execution/phase-4/wp4-5-municipal-budget-2026-10-23.md — caja municipal real, gasto por prioridad, recortes con nivel de servicio y efecto en la deseabilidad.
- execution/phase-4/wp4-6-urban-services-2026-10-23.md — transporte, seguridad y limpieza con cobertura radial, saturación de capacidad, tasa por ocupación y overlay diferido.
- execution/phase-4/wp4-7-public-contracts-2026-10-23.md — autoridad municipal, licitación al menor postor, fianza que se conserva, ejecución con reintento y competencia de la IA por el mismo comando.
- execution/phase-4/wp4-8-reputation-2026-10-24.md — tres grupos con valoraciones opuestas del mismo hecho, memoria acotada, decaimiento sólo en la opinión y tres canales de efecto real.
- execution/phase-4/wp4-9-information-2026-10-24.md — accesos público/propio/inferido/privado, expediente por observador, estimaciones con error y antigüedad y pruebas de fuga e invariancia.
- execution/phase-4/wp4-10-strategic-ai-factions-2026-10-24.md — dos perfiles de facción con objetivos y umbrales, postura formada por encuentros, memoria acotada con antirrepetición medida en campaña y cota de información ejecutable sobre la IA rival.
- execution/phase-4/wp4-11-municipal-politics-2026-10-24.md — concejo ficticio de nueve escaños, cinco ejes de opinión leídos del estado social, voto y participación con resto mayor y la transferencia institucional sobre el presupuesto, el debate y el cabildeo.
- execution/phase-4/wp4-11-h-alpha-systems-hardening-2026-10-25.md — censo electoral efectivo, tasa de servicios en el ánimo fiscal, estado canónico completo y estable, referencias de snapshot hasta WP4.11, benchmark mensual real, fin de la fuga del rival, UI de oferta/inteligencia/concejo, ordenanza activa y duración única, y CI verde con smoke Alpha.
- execution/phase-4/wp4-11-h-1-alpha-follow-up-2026-10-25.md — correcciones que pidió la auditoría de WP4.11-H: ley activa no retirable, atribución pública del sabotaje, tipos de organización en el snapshot, canonicalidad del reloj, tasa de servicios visible, gobernanza de rendimiento y reconciliación de la documentación de reputación (D-076).
- execution/phase-4/wp4-15-vc2a-road-topology-design-2026-10-27.md — diseño de la topología vial autoritativa: semánticas obstacle/road/parcel/open separadas, segmentos con celdas derivadas, medición de 24 distritos reales y contrato de proyección (D-085).
- execution/phase-4/wp4-15-vc-promote-visual-slice-2026-10-27.md — promoción Graphic Civic a gameplay y cierre de V.c.1/V.c.2C desde la proyección autoritativa.
- execution/phase-4/wp4-15-vc2c-hardening-2026-10-27.md — hardening posterior a la revisión remota: lint, contratos, harnesses, documentación y auditoría de archivos históricos.
- execution/phase-4/wp4-15-vc3a-junction-pedestrian-language-2026-10-27.md — pasos de peatones y marcas discretas derivados de T/intersecciones reales, sin ampliar la topología ni el gameplay.
- execution/phase-4/wp4-15-vc3-street-dressing-2026-10-27.md — cierre V.c.3B/C: mobiliario urbano y vehículos aparcados deterministas, QA browser y rendimiento.
- execution/phase-4/playtest-30min-2026-10-28.md — playtest instrumentado de 30 minutos a 4×: resultados, P0 de integridad y rendimiento, y secuencias de reproducción.
- execution/phase-4/fase-0-vd-baseline-2026-10-28.md — Fase 0 de V.d: baseline re-ejecutado y archivado, corrección del smoke Alpha rojo, herramienta `tools/urban-benchmark`, corpus morfológico de 28 ventanas y ADRs D-087…D-092 ratificados.
- execution/phase-4/vd0-ciudad-multidistrito-2026-10-28.md — V.d.0 cerrada: WorldState, SnapshotV2 sin compatibilidad v1, ciudad 3×3, gateways, traslados deterministas, ViewProjectionV2 y vista de ciudad, con el gate criterio por criterio y las consecuencias medidas.
- execution/phase-4/vd1-red-vial-manzanas-parcelacion-2026-10-28.md — V.d.1 cerrada: red vial desde RoadAnchor[], manzanas por flood fill, parcelas multi-cell con frente, IDs canónicos, nueve issues y evidencia de 900 distritos; envelopes morfológicos y presupuestos de generación/derivación cumplidos.
- execution/phase-4/vd1-fabric-gate.json — evidencia reproducible del gate V.d.1 (100 city seeds, 900 distritos, métricas, p50/p95 y fecha).
- execution/phase-4/vd2-composicion-urbana-2026-10-28.md — V.d.2 cerrada: roles y códigos urbanísticos, usos, huellas autocolocadas, índices derivados, vivienda/empleo por distrito, política ponderada por población, facciones por manzanas y automatización sin traslados; gate del ciclo inmobiliario en nueve distritos.
- execution/phase-4/vd3-ciudad-civica-2026-10-29.md — V.d.3 cerrada: programa municipal exacto de §4.4, reservas de manzanas antes de parcelar, parcelas públicas intransferibles, espacios públicos y edificios físicos enlazados a `UrbanFacility`, inspector de equipamientos y bloqueo de compra/venta/garantía/obra; gate criterio por criterio y techos de mezcla ajustados con medición.
- execution/phase-4/vd4-densidad-skyline-valor-2026-10-29.md — V.d.4 cerrada: `baseLandValue`/`marketValue`, score entero con desglose, límite mensual del 5 %, ensayo de densidad de corredor con derechos adquiridos, autocolocación por frente/continuidad, overlay de valor y gates de valor, 900 distritos y 64 campañas jugables.
- execution/phase-4/vd5-servicios-espaciales-2026-10-29.md — V.d.5 cerrada: grafo de viaje con gateways y costes enteros, cobertura por capacidad y presupuesto, seguridad/transporte sin radio, helpers únicos de bomberos y salud, amenidades de educación/mercado/parques, overlays de servicio y gate de cobertura/64 campañas.
- execution/phase-4/vd6-presentacion-dressing-2026-10-29.md — V.d.6 cerrada: parcelas multi-cell en el suelo, picking por cualquier celda, seis formas cívicas procedurales, overlays de uso/código/rol y capturas golden de centro, HUD oculto, residencial, industria, valor y densidad.
- execution/phase-4/vd-hardening-2026-10-29.md — acta de cierre de V.d del 2026-10-29 (HEAD `95e8937`), **revisada y reabierta por V.d-H1**: se conserva sin retoques y añade al final la sección «Revisión V.d-H1» con los diez hallazgos y el estado de cada requisito.
- execution/phase-4/vd-h1-urban-integrity-hardening-2026-10-29.md — acta vigente de la fase: los diez hallazgos H1-01…H1-10 corregidos con su test de regresión, los cuatro cambios de golden atribuidos por medida, §2 (12 city seeds, campaña de 24 meses con hitos, smoke del núcleo), §3 (`RuntimeAssetManifestV2`), gates, rendimiento antes/después y deuda real. **V.d no está cerrada.**
- execution/phase-4/vd-h2-presentation-service-closure-2026-10-30.md — acta V.d-H2: los once hallazgos H2-01…H2-11 (footprint físico en proyección y renderer, cobertura 15/15 del catálogo procedural, separación explícita de orientación de dominio vs azimut de cámara, demanda = desarrollo urbano, asignación greedy capacity-aware, capacidad calibrada por servicio, escenarios 25/50/75 % con bandas, respuesta suave al presupuesto, cobertura potencial de vacantes y reconciliación documental de D-093 §7). Un solo golden digest cambia, atribuido en H2-05. Incluye al final la **Revisión V.d-H2.1** (cuatro correcciones posteriores a la auditoría: métricas del informe separadas, suelo vacante tasado por acceso potencial, evidencia de cohortes por servicio y reconciliación del estado Git publicado —push realizado, HEAD de cierre `b750fb3`, `develop` divergido con dos commits de docs remotos—). **V.d sigue sin cerrar: playtest humano pendiente.**
- execution/phase-4/vd-ux-playable-interface-spec.md — especificación ejecutable de V.d-UX: shell jugable, paneles contextuales, hubs Gobierno/Finanzas/Cartera, iconografía y miniaturas 15/15, notificaciones navegables, ayuda contextual, lenguaje player-facing, onboarding progresivo, overlays y QA de accesibilidad. **Implementada por V.d-UX** (acta `vd-ux-playable-interface-2026-10-30.md`); la especificación no es el acta. **Ampliada por V.d-UX.S**: §9.1–9.5 fija los cuatro canales (badge, placa de parcela, marca de fachada, capa), la gramática forma/glifo/color, los tiers por consecuencia, los umbrales de zoom y la firma de reconciliación; §14.1 fija el grupo `Estado del activo` con sus tres capas y la regla `unknown` ≠ `none`.
- execution/phase-4/vd-ux-playable-interface-2026-10-30.md — acta V.d-UX: UX-00…UX-11, shell jugable con HUD compacto y panel contextual, paneles por entidad, hubs Gobierno/Finanzas/Cartera/Ciudad, registro `UiIcon` (51), miniaturas 15/15 desde `RuntimeAssetManifestV2`, catálogo de construcción por tarjetas, notificaciones navegables con indicadores de mundo, ayuda contextual y razones de bloqueo, lenguaje sin ticks/IDs ni enums, onboarding derivado del estado, overlays con leyenda y QA en 1280/1440/1920. `smoke:vd-ux` en verde con 13 capturas. **V.d sigue abierta: playtest humano pendiente.**
- execution/phase-4/vd-ux-s-asset-status-2026-11-16.md — acta V.d-UX.S (D-107): los seis estados invisibles del activo hechos visibles con badge/placa/marca/capa, las tres excepciones mínimas al dominio (E1 póliza vencida cancelable, E2 `reason` tipado en alertas, E3 ciclo de vida seguro↔ruina↔desescombro), la auditoría de referencias vivas por `buildingId`, el registro de glifos serializable con paridad byte a byte y las métricas de peor caso medidas con brazo de control. Evidencia `vd-ux-s-service-final.json` (50 aserciones: 46 bloqueantes verdes y 4 notas que declaran los límites del instrumento; 0 errores de página) y 13 capturas en `docs/art/golden/vd-ux-status/`. **V.d sigue abierta: playtest humano pendiente.**
- execution/phase-4/vd-ux-ui-inventory.md — UX-00 de V.d-UX: inventario de las 34 superficies de `App.tsx` con destino (HUD, panel contextual, hub, notificación, ayuda, onboarding o debug), acción necesaria, riesgo, contrato selección→superficie, capacidades a conservar y selectores que usa `smoke:vd-core-loop`.
- execution/phase-4/vd-ux-fabric-gate.json — gate de tejido re-ejecutado sobre el HEAD de V.d-UX (100 seeds, 900 distritos), archivado aparte para no pisar `vd1-fabric-gate.json`.
- execution/phase-4/vd-ux-ui-inventory.md — UX-00 de V.d-UX: inventario de las 34 superficies de `App.tsx` con destino (HUD, panel contextual, hub, notificación, ayuda, onboarding o debug), acción necesaria, riesgo, contrato selección→superficie, capacidades a conservar y selectores que usa `smoke:vd-core-loop`.
- execution/phase-4/vd-h2-service-baseline.json — baseline H2-04 pre-hardening: doce city seeds canónicas × siete servicios medidos con el modelo antiguo (toda parcela marketable cuenta como demanda). 12 de 14 facilities saturadas al nacer. Congelado en `9284434`, no se reescribe.
- execution/phase-4/vd-h2-service-final.json — resultado H2-07/H2-08 post-calibración: doce seeds × cuatro escenarios (initial, 25 %, 50 %, 75 %). Los cinco capacity services caen en las bandas de diseño.
- execution/phase-4/vd-h21-service-final.json — la misma corrida de doce seeds × cuatro escenarios con la etiqueta de cohorte corregida por servicio (H2.1-03: 75/75/25/17/25; el informe anterior publicaba el scalar global 25). Ninguna capacidad se modificó para cambiar la evidencia.
- execution/phase-4/vd-final-playtest-checklist.md — checklist del playtest humano exigido por §2.4, en `PENDING HUMAN PLAYTEST`: es lo único que impide cerrar la fase junto con dos señales de balance abiertas.
- execution/phase-4/vd-final-fabric-gate.json — re-ejecución del gate de tejido sobre el HEAD de hardening (100 seeds, 900 distritos), archivada aparte para no pisar `vd1-fabric-gate.json`.
- execution/phase-4/vd7a-multiparcel-domain-2026-10-30.md — acta V.d-7A: cierre del dominio multi-parcela (contrato `parcelIds`, `siteRequirements`, contigüidad 4-conexa, permisos por conjunto exacto, completion/upgrade/repair/ruina, venta bloqueada, colateral prorrateado, snapshot, proyección, IA rival y automatización) con tests A–T, índices, colateral y selección de solar; **V.d-7B visual sigue pendiente y V.d no se cierra**.
- execution/phase-4/ve0-asset-inventory-2026-11-02.md — V.e.0: inventario reproducible de las 18 fuentes visuales locales, ocho contact sheets Blender y decisión de compra `DEFER` antes de construir la matriz de cobertura.
- execution/phase-4/ve1-visual-coverage-matrix-2026-11-02.md — V.e.1 histórica; la matriz vigente se regenera desde D-098 y declara evidencia candidata 15/15, estados renderizados 18/60, 14/14 `complete` importados y promoción al runtime pendiente de QA.
- execution/phase-4/ve2-building-production-2026-11-02.md — V.e.2: SUPERSEDED por D-098; historial de la Building Factory que declaraba fuentes que no importaba.
- execution/phase-4/ve3-building-states-2026-11-02.md — V.e.3: SUPERSEDED por D-098; los 60/60 estados se generaron sobre geometría inventada.
- execution/phase-4/ve4-character-production-2026-11-02.md — V.e.4: catálogo offline histórico de 13 roles sin ampliar el contrato jugable.
- execution/phase-4/characters/wp-char-04/01-smoke-results.md — smoke técnico 14/14 personajes Kenney, 28/28 frames y gate humano pendiente.
- execution/phase-4/characters/wp-char-04/02-dense-comparison.md — comparación B/D con diez edificios; B recomendado técnicamente, ratificación humana pendiente.
- execution/phase-4/ve5-world-assets-2026-11-02.md — V.e.5: cobertura gobernada de vehículos, props y terrenos del showcase.
- execution/phase-4/ve6-visual-catalog-2026-11-02.md — V.e.6: enciclopedia `/visual-catalog`, cobertura automática y modo estático.
- execution/phase-4/ve7-showcase-scene-2026-11-02.md — V.e.7: escena Phaser determinista con 15 edificios y vocabulario urbano completo.
- execution/phase-4/ve8-visual-production-closure-2026-11-02.md — V.e.8: gates, 16 capturas y cierre de producción visual candidata.
- execution/phase-4/ve-source-geometry-remediation-2026-11-02.md — Remediación V.e (D-098): retirada de la fábrica falsa, 14 edificios desde GLB Kenney reales, evidencia publicada y validador de procedencia. ADR: `engineering/adr/D-098-geometria-fuente-real.md`.
- execution/phase-4/ve-integrated-correction-verification-2026-11-03.md — comparación A/B reproducible de las cuatro deudas históricas de simulación frente a `develop`.
- execution/phase-4/vd7a-fabric-gate.json — gate de tejido re-ejecutado sobre V.d-7A (100 seeds, 900 distritos), archivado aparte para no pisar `vd1-fabric-gate.json`.
- execution/phase-4/vd7a-service-final.json — corrida de `services:balance` sobre V.d-7A (12 seeds × cuatro escenarios), archivada aparte para no pisar `vd-h21-service-final.json`.
- execution/phase-4/vd7c-interactive-development-placement-plan.md — plan de V.d-7C por subfases (C.0…C.9), gates y condiciones de parada.
- execution/phase-4/vd7c-luna-high-prompt.md — prompt operativo del nivel Luna High para ejecutar V.d-7C.
- execution/phase-4/vd7c-interactive-development-placement-2026-11-02.md — acta V.d-7C: inventario del autoplacement anterior, enumerador autoritativo único, identidad determinista, revalidación y candidato obsoleto, petición de sólo lectura, UX de colocación, coreografía de obra y cuadrillas, entornos de propiedad, rendimiento medido y 16 capturas revisadas (§14.2 re-toma dedicada de 06/11/14: **P1-3 cerrado**). **V.d sigue abierta: playtest humano pendiente.**
- execution/phase-4/vd7c-placement-performance.json — distribución medida de la enumeración de candidatas (p50/p95, recuento y latencia de la petición).
- execution/phase-4/vd7c-placement-reachability.json — sonda de alcanzabilidad del caso «cero candidatas»: 2 297 proyectos abiertos en la semilla de la app, mínimo 15 candidatas, cero proyectos sin colocación (§14.1 del acta).
- execution/phase-4/integration-hardening-2026-11-12.md — acta de cierre del hardening de integración (D-106 + gates A–G): solución de solares accionables, sweep de 60 seeds, aceptación vial, pixel QA, gameplay automático, balance/rendimiento y investigación EIO.
- execution/phase-4/vn-mercado-manual-solar-patios-2026-11-18.md — acta V.n (D-109): mercado manual, solar/huella separados, patios equipados y fauna; PASS WITH PENDING ART GATE (rehorneado en curso, promoción y QA pendientes).
- execution/phase-4/gameplay-acceptance.json — evidencia del gate E: campaña headless con comandos reales (9 tipos privados + acería multi-parcela), renta, reparación/incendio/ruina, save/load y automatización.
- execution/phase-4/vd-hardening-monthly-close.json — evidencia del gate F: cierre mensual maduro (800 parcelas, 48 muestras) con p50/p95/p99.
- execution/phase-4/vd7a2-focused-performance-2026-10-31.md — gate enfocado de cierres mensuales V.d-7A.2: tres pares BASE/WIP, 144 muestras por versión y decisión de no regresión.
- execution/phase-4/vd7a2-system-cost-comparison.json — resumen estructurado de las seis corridas del gate enfocado.
- execution/phase-4/vf-building-composer-spike-plan.md — plan del spike V.f: extracción de módulos de fuente real, catálogo, style profile, compositor determinista y evidencia.
- execution/phase-4/vf-luna-high-building-composer-prompt.md — prompt operativo del nivel Luna High para ejecutar V.f.
- execution/phase-4/vf0-module-inventory-2026-11-03.md — acta V.f.0: 517 archivos GLB/GLTF inspeccionados con Blender headless; clasificaciones derivadas de la geometría medida, gramática de crujías de MegaKit (crujía 2.00 m, planta 3.00 m) y decisión de no-parada §37.
- `blender_artist/manifests/building-module-inventory.json` — manifiesto medido del inventario (objetos, jerarquía, triángulos, materiales, dimensiones normalizadas, componentes separables, pivot y resolución de texturas por archivo). Regenerable con `pnpm art:modules:inventory`, reproducible con `pnpm art:modules:inventory:check`.
- `blender_artist/manifests/building-modules-selection.json` — curaduría humana de módulos V.f.1: qué archivos licenciados entran al catálogo, con rol, selector y familias. Es lo único editado a mano.
- `blender_artist/manifests/building-modules.json` — catálogo de 85 módulos medidos (bounds reales, anchor en marco de colocación, procedencia por archivo, triángulos y texturas verificadas por ruta relativa al repo). Regenerable con `pnpm art:building-modules:build`, reproducible con `pnpm art:building-modules:build:check`; gate de §7 con `pnpm art:building-modules:validate` y `pnpm art:building-modules:validate:test`.
- `blender_artist/manifests/building-style-profiles.json` — perfil `graphic_civic_buildings_v1`: los 14 parámetros de §10 con su evidencia medida (geometría del catálogo, nodos y canales ORM reales, destino de color calculado por `style_pixels()` sobre los atlas, encuadres de `asset-jobs.json`), la comprobación de separación de familias de §11 y el estado real del remape multpack (qué módulos entran hoy en la escalera de bandas y cuáles quedan en bruto). Regenerable con `pnpm art:building-style:build`, reproducible byte a byte con `pnpm art:building-style:build:check`.
- `docs/art/BUILDING-COMPOSER.md` — especificación de producción del Building Composer modular (§1–§34) y su estado de implementación: V.f.1 (§35) para pipeline selection→catálogo→validador, esquema real de módulo, los dos marcos de referencia del anchor, cobertura medida por familia, límite con `property-grounds` y prueba del gate; V.f.2 (§36) para el perfil de estilo medido, la identidad de textura por archivo y la regla de composición por cadena de nodos.
- `docs/engineering/adr/D-099-building-composer-geometria-modular.md` — propuesta D-099: composición modular determinista sobre geometría licenciada.
- `docs/engineering/adr/D-108-mood-de-render-como-dato-de-procedencia.md` — el mood con el que se horneó cada PNG es dato de procedencia y de manifiesto runtime (`moodId`), no nombre de archivo. Sustituye la condición abierta de D-105 sobre el rehorneado por familia y registra el precedente de satisfacer un campo obligatorio nuevo anotando el dato, no relajando el validador.
- `docs/engineering/adr/D-109-mercado-manual-solar-y-patios.md` — mercado de inquilinos manual con vigencia de seis meses, solar reservado (`siteFootprint`/`siteCells`) separado de la huella física en los seis equipamientos (enmienda explícita a D-099 para town_hall V7), patios con vehículo temático y props originales, y fauna urbana/periférica determinista.
- `docs/engineering/adr/D-110-sedes-operativas-y-contrato-v3.md` — headquarters por organización, regreso de agentes y contrato v3 sin migración de saves v2.
- `docs/engineering/adr/D-111-direccion-visual-maqueta-material.md` — nueva dirección visual, pilotos del Composer y guardas para promover cambios.
- `docs/engineering/adr/D-112-deposito-municipal-limpieza.md` — depósito municipal configurable, +6 celdas de radio, baseline sin depósito y compatibilidad SnapshotV3.

## Benchmark morfológico
- `tools/urban-benchmark/README.md` — herramienta offline (OSMnx fijado por versión), las 28 ventanas de
  referencia 4×7, las métricas agregadas extraídas y la atribución ODbL. Ninguna geometría de OSM entra
  en el juego ni en el repositorio.

## Investigación
- research/01-constructor-mob-rule-research.md
- research/02-mechanics-reference.md
- research/03-lessons-learned.md
- research/04-ip-and-preservation-notes.md
- research/05-art-direction-and-pipeline-research.md — investigación avanzada de referencias, Art Bible, pipeline, QA y producción artística.
- research/06-vd-tejido-urbano-investigacion.md — diagnóstico que originó V.d: jerarquía calle → manzana → parcela → edificio, escala física 4 m/celda, y por qué la red vial de D-085 se conserva como esqueleto.
- urban-benchmark/ (provenance, metrics y envelopes) — corpus morfológico de 28 ventanas de cuatro ciudades atlánticas; sólo agregados, con atribución ODbL.

## IA
La carpeta ai-context/ resume todo lo anterior para que un agente pueda incorporarse al proyecto con poco contexto previo.
