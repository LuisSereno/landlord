# Huecos y decisiones pendientes

## CI del repositorio — bloqueo reproducible (2026-12-29)

- El manifiesto de promoción Kenney declara 504 PNG publicados en `apps/web/public/assets/runtime/characters-kenney/`, pero en el checkout remoto sólo existe `.gitignore`. La CI del PR #9 (run 52604709161) falla en `apps/web/src/blender-assets.test.ts` por `ENOENT`; es una incoherencia preexistente a la reorganización de contexto, no una prueba verde. Se incorpora un preflight que falla explícitamente antes de las suites; no sustituye la verificación posterior de hashes.
- Remediación: obtener los binarios exactos de la promoción humana aprobada, acreditar cadena reproducible y restaurarlos al checkout/paquete vía mecanismo de distribución versionado/verificable; contrastar hashes y tamaños del manifiesto. No borrar referencias, rebajar tests ni inventar PNG. Expediente: `docs/execution/phase-4/repository-ci-recovery-2026-12-29.md`.
- `pnpm format:check` falla en 66 archivos no modificados por el PR #9 (sin solape con el diff vs `develop`), aunque los tres archivos nuevos del PR sujetos a Prettier son conformes. No mover 66 formateos mecánicos a un PR de contexto: expediente reproducible `docs/execution/phase-4/repository-formatting-debt-2026-12-29.md`.
- Los seis fallos del guard D-083 de licencias de UI siguen separados y **bloqueantes para distribución**. Una CI verde no se declarará hasta que los gates aplicables pasen; un PR documental no concede aprobación legal ni visual.

## WP4.15-V18 — pendientes verificados (2026-12-14)

- Render y memoria: V18.2 redujo la mediana de retorno 1× de 3.033 a 1.221 ms (−59,7 %) con hash RGBA exacto en 7/7 retornos finales a 1×/4×. Sigue quedando ~1,2 s perceptible de montaje/subida de textura. La corrida larga V18.1 registra una meseta PSS alta (1.267–1.378 MiB renderer) sin crecimiento monotónico tras calentamiento; la caché añade una imagen de 32 MiB y la corrida 4× de cinco minutos no demuestra meseta ni VRAM. No se ha certificado otro equipo. Actas: `docs/execution/phase-4/wp4-15-v18/02-ground-cache-and-speed.md` y `03-final-gate.md`.
- Licencias públicas: seis errores de licencia/redistribución en `landlord-characters`, `landlord-sections` y `landlord-illustrated/v1`. La revisión previamente declarada no aporta aún atribución y términos comerciales/redistributivos por recurso; Gate C sigue BLOCKED. Ver `docs/execution/phase-4/wp4-15-v17/03-license-provenance.md`.
- Balance: persiste el resultado V17 de 3/36 campañas; `passive` acaba sin rentas en 18/18 por falta de comandos de contratación en el arnés, y `delegated_balanced` supera al rival en 3/18. No se midió una estrategia manual operativa ni se reejecutó matriz; no hay defecto de regla demostrado. Ver `docs/execution/phase-4/wp4-15-v17/01-competitive-balance.md`.
- Aceptación visual: revisión humana V.d PENDING. Hay ocho nuevas vistas contextuales y un par día/noche; faltan panorámica de nueve barrios, parque/plaza dedicados y fin de campaña. La segunda corrida cívica tiene censo espacial contradictorio con los PNG. Inventario: `docs/execution/phase-4/wp4-15-v17/05-visual-acceptance.md`.
- Gate: ciclo técnico V14–V18 cerrado con CONDITIONAL GO sólo para desarrollo, NO GO para release por licencias y aceptación. World3D permanece experimental; 2.5D es el predeterminado. Ver `docs/execution/phase-4/wp4-15-v18/03-final-gate.md`.

## WP4.15-V17 — pendientes históricos (2026-12-14)

La causa de memoria desconocida en V17.2 quedó actualizada por el diagnóstico V18.1. Las demás condiciones siguen abiertas según el estado V18 anterior.

- Balance: el 3/36 mezcla 18 campañas `passive` sin contratación manual (0 rentas) y 18 delegadas (3 por encima). Falta telemetría de mes 3, desglose patrimonial y evaluación de una estrategia manual operativa antes de decidir dificultad. No se demostró defecto de reglas. Ver `docs/execution/phase-4/wp4-15-v17/01-competitive-balance.md`.
- Memoria/pausas: alternancia aislada de 5,21 min sube PSS 1.177→1.694 MiB y tres tareas >1,5 s ocurren ~0,43 s después de volver a 2.5D. El renderer concentra el aumento; World3D continuo 30 min baja 901→806 MiB entre minutos 1 y 29. Falta perfil de asignaciones/ejecución para identificar recurso y función, estabilización de memoria y traza representativa de distritos/persistencia. Ver `docs/execution/phase-4/wp4-15-v17/02-memory-and-frame-stalls.md`.
- Distribución: el guard ampliado falla por derechos ausentes para los dos WebP públicos y 61 recursos del kit ilustrado. El build copia también evidencia/QA desde `public/`, cuyo alcance de distribución y procedencia debe decidirse. Gate C BLOCKED; ver `docs/execution/phase-4/wp4-15-v17/03-license-provenance.md`.
- World3D: dos repeticiones headed de 50 ciclos PASS sin pérdida de selección; el timeout histórico no tiene causa raíz. Retención y pausas de alternancia siguen abiertas. Ver `docs/execution/phase-4/wp4-15-v17/04-world3d-selection-stability.md`.
- Visual: 21 escenas inventariadas, un par pausado comparable capturado, con faltantes y parciales; juicio humano V.d PENDING. World3D no se promociona. Ver `docs/execution/phase-4/wp4-15-v17/05-visual-acceptance.md`.

## WP4.15-V16 — avance (2026-12-13)

- V16.1B corrige disponibilidad de cuadrillas asignadas, en tarea o regresando a sede. V16.1C ya
  integra Worker, destino/ETA en proyección privada de la organización y controles en Cartera.
- V16.1D pasa: Playwright ejecutó traslado, llegada, compra, construcción, asignación y dos ciclos
  save/load (durante viaje y obra) en ciudad de nueve distritos. La cobertura repetida de toda la
  ciudad queda limitada a un distrito conectado y una cuadrilla.
- V16.2A–E pasan con UI y persistencia; la matriz repitió los cuatro E2E económicos
  secuencialmente.
- Se corrigieron los vencimientos mensuales a mitad de periodo para préstamos y primas, y el
  progreso de sitios de reparación con técnico asignado. V16.2C valida costes/productos al pausar y
  reanudar; V16.2D conserva esa partida por export/import. Evidencia: `docs/execution/phase-4/wp4-15-v16/`.
- V16.3 pasa determinismo e invariantes en 36 campañas de 24 meses. Señal pendiente de balance:
  jugador arriba en patrimonio sólo 3/36 comparaciones; `passive` registra cero rentas en 18/18 y
  `delegated_balanced` genera rentas en 18/18. No se ajustan constantes con esta matriz. Cobertura:
  tres seeds (1/42/2026), sólo `passive`/`delegated_balanced`, sin producción ejecutada ni traslado
  remoto en campaña; el rival registra rentas en todos los casos. Las campañas no persisten una
  historia de obras abandonadas; obras activas al cierre 0. Rentas históricas están limitadas por el
  ledger de 500 transacciones. Revisar la lectura competitiva con aceptación humana y campañas que
  ejerzan industria/traslados antes de decidir balance. Acta:
  `docs/execution/phase-4/wp4-15-v16/03-competitive-balance.md`.
- V16.4 completó 30+60 min de soak headed, 119 alternancias y save/load/distritos a 1×/4× en Intel
  UHD. Heap varía y PSS agregado de Chromium sube hasta 1.829 MiB (340 MiB inicial); no se aisló
  atribución ni fuga. Frames/tareas máximos puntuales superan 1,5 s. Falta medir memoria por renderer
  y VRAM fiable antes de afirmar ausencia de retención; no se modificó runtime. World3D sigue
  experimental. Ver `docs/execution/phase-4/wp4-15-v16/04-renderer-stability.md`.
- V16.5: paquete automatizado no cubre aún ciudad completa, centro cívico, parque/suelo público ni
  fin de campaña o contexto de barrios poblados en capturas representativas. El paquete es parcial;
  el playtest y la evaluación visual humana continúan PENDING; automatismos no equivalen a aprobación.
  Checklist: `docs/execution/phase-4/wp4-15-v16/05-human-acceptance.md`.
- Gate final V16.6: juego automatizado pasa, pero competitividad y render siguen CONDITIONAL; V.d
  humano PENDING. El benchmark browser final fue headless SwiftShader. Dos manifests distribuidos
  bajo `apps/web/public/assets/ui/landlord-sections` y `landlord-characters` declaran
  `license: not_stated`; el guard `art:licenses:check` sólo comprueba bundles `runtime-assets*.json`
  y no cubre esos manifiestos. Gate de distribución BLOCKED hasta acreditar o excluir esos recursos.
  Ver `docs/execution/phase-4/wp4-15-v16/06-final-gate.md`.

## Producto
- nombre comercial definitivo;
- época histórica o universo ficticio exacto;
- tono visual;
- grado de humor;
- nivel de violencia;
- progresión temporal final;
- monetización;
- distribución.

## Técnico
- pathfinding;
- backend framework.

Resuelto para Gate 1 el 2026-10-20:
- Phaser confirmado como render 2.5D; D-050 conserva la elección de Gate 1 y su historial de 4.2.1;
- PRNG interno `xoshiro128ss-v1` en D-048;
- snapshot y protocolo Worker v1 en D-051;
- entidades convencionales normalizadas, no ECS, en D-049;
- Vitest/Playwright y toolchain exacto en D-046;
- Zod en fronteras en D-049.

WP4.15-V.14 (2026-12-12): Phaser 4.3.0, comparativa SDF y los prototipos World3D optativos están
verificados en su alcance documentado. Sigue pendiente medición comparable de rendimiento/memoria
(V14.10: comparativa headless lista; GPU representativa pendiente), lint global (V14.11), 21 fallos
históricos de simulación (V14.12), aceptación humana y picking de agentes/espacios públicos/límites
de cámara (V14.02). V14.09 no aplicó un cambio de densidad urbana porque no hay comparativa
controlada que justifique el tradeoff de legibilidad. Ver actas V14.00–V14.10.

V14.11: `pnpm lint` queda verde para código versionado; siguen 13 errores fuera del repositorio en
scripts ignorados bajo `artifacts/qa-playtest/`, no modificados ni versionados. No afirmar remediación
total hasta resolverlos con una decisión explícita de alcance.

Pathfinding sigue abierto para producto; Gate 1 sólo compromete A* cardinal determinista del benchmark. Backend permanece fuera de alcance.

## Player model / multiperspectiva
- detalle de Person posterior a Gate 1;
- evolución de PlayerIdentity posterior al modelo mínimo;
- RoleAssignment;
- Capability resolver;
- ControlContext;
- ownership personal vs corporativo;
- cómo representar delegación;
- modelo de información visible;
- UI dinámica por perspectiva;
- cuándo introducir Gameplay LOD;
- cuándo permitir transiciones reales entre roles;
- si la partida inicial empieza directamente como empresario o como persona con background;
- envejecimiento;
- familia;
- herencia;
- dinastías;
- duración temporal de una vida.

Resuelto para Gate 1 en D-049/D-051: `PlayerIdentity -> Person`, `Organization`, `OrganizationControlGrant` y ownership explícito mínimos, sin roles/capabilities completos.

## Gate 1 — cierre técnico 2026-10-20
- el retest browser de 10 minutos a 10 Hz está archivado en
  `docs/execution/phase-1/gate-1-retest-2026-10-21.md`: Firefox y Chromium pasan;
- el soak reducido de 30 minutos medidos en Chromium a 2 Hz fue estable, pero no sustituye el
  umbral de frame a 10 Hz;
- la instrumentación de comando/respuesta, backlog, proyección y save/load del harness browser
  quedó cerrada para Gate 1; los comandos del benchmark son probes de transporte y no sustituyen
  la integración de contenido del producto;
- latencia p95 del Worker y command/response ya está instrumentada en `pnpm audit:metrics`;
- serialización/validación p95 del snapshot técnico ya está instrumentada en `pnpm audit:metrics`;
- el bundle web inicial supera 500 kB minificados; no bloquea Gate 1, pero queda como optimización posterior.
- la política de eventos/snapshots está resuelta en D-055; quedan para Gate 2 los primeros
  registros históricos concretos y su retención, no un event log ilimitado.

## Economía inmobiliaria

Implementado en WP4.1/WP4.3/WP4.7/WP3.9 y V.d.4/V.d-H1: precio de parcela por perfil y seed,
oferta/demanda segmentada, elasticidad de renta acotada, venta y subasta de activos con fianza y
ejecución. `baseLandValue`/`marketValue` con score entero desglosado, límite mensual del 5 % y
derechos adquiridos del ensayo de corredor; desde H1-09 el valor consume el `CoverageIndex` de los
servicios de V.d.5 y la densidad realmente vigente, sin duplicar la señal geométrica que ya aporta
`civicAmenities` (los dos canales —proximidad geométrica y disponibilidad operativa— siguen siendo
distintos y coexisten en el desglose; ver D-093 §7 con la aclaración H2-11).

Sigue abierto:
- coste de oportunidad de mantener solares vacíos;
- recalificación y política de suelo público más allá del programa municipal autorado (ver Urbanismo);
- incidencia de la fiscalidad sobre el precio del suelo, hoy canalizada sólo por la deseabilidad.

## Producción física

Implementado en D-062 y WP3.2: fábricas construibles, aptitud de parcela por recurso, mercado de
materiales como alternativa, integración con crews/condición/fuego/sabotaje/reparación y upgrades.

Sigue abierto:
- catálogo definitivo de instalaciones por bioma/perfil;
- logística y contaminación;
- migración de instalaciones legacy más allá de `InvestInProduction`.

## Fiscalidad

Implementado en WP3.5/WP4.5/WP4.6: contribución y transmisión, tasa por unidad ocupada, tesorería
municipal, exenciones, modificadores de ordenanza, atrasos, presupuesto por prioridad y niveles de
servicio.

Sigue abierto:
- tipos legales ajustables por el jugador (hoy sólo cambian por ordenanza del catálogo);
- impuestos locales adicionales (basuras, plusvalía, IBI comercial);
- regionalización de tasas y varias jurisdicciones;
- incidencia fiscal sobre el precio del suelo.

## Finanzas y banca

Implementado: banco independiente, garantía, oferta, desembolso, amortización, mora, default con
subasta, pujas reservadas, refinanciación limitada, reputación crediticia y persistencia (WP3.4,
WP3.9, WP4.8).

Sigue abierto:
- insolvencia colectiva y reestructuración avanzada;
- equity, inversores y mercado secundario de deuda;
- covenants y loan-to-value dinámicos;
- segundo prestamista.

## Sociedad y empleo

Implementado en WP4.3/WP4.4: hogares con segmento, presupuesto, tamaño, satisfacción y ciclo de
búsqueda; mercado laboral agregado con salario e ingreso por segmento conectado a la asequibilidad.

Sigue abierto:
- commuting explícito por agente (hoy el empleo es agregado);
- cualificación y formación;
- migración entre distritos;
- sindicatos y huelgas;
- ciclo de vida del hogar y re-alojamiento de desplazados (hoy quedan fuera del censo y del mercado).

## Política

Implementado en WP4.11: concejo ficticio de nueve escaños, elección cada seis meses, cinco ejes de
opinión, participación por queja, partidos data-driven, debate de ordenanza, alineamiento del
concejo y transferencia al presupuesto.

Sigue abierto:
- corrupción y financiación de campañas;
- candidatos con identidad propia y campaña mediática;
- número de concejales y sistema electoral configurables (hoy constantes de institución);
- perspectiva política jugable;
- renovación legislativa compleja y coaliciones;
- playtest que valide si el clima político se lee.

## Servicios públicos

Implementado en WP4.5/WP4.6, V.d.3, V.d.5, V.d-H1 y D-112: administración, seguridad, transporte y
limpieza; equipamientos municipales físicos (15 por ciudad, con su parcela y sus edificios) operados
por el ayuntamiento; cobertura de seguridad y transporte calculada por grafo de viaje con gateways,
demanda asignada a la facility alcanzable de menor coste y capacidad efectiva modulada por presupuesto;
desde H1-05 un equipamiento sin edificio operacional aporta capacidad 0. La limpieza —única excepción
radial declarada— se calcula por distrito y un depósito operativo suma 6 celdas de radio.

Sigue abierto:
- **escala del programa municipal:** 14 equipamientos para ~709 parcelas comercializables deja 100
  parcelas con cobertura de seguridad y 12 de 14 equipamientos saturados de forma permanente (medido
  en la campaña de 24 meses). Es el resultado de las capacidades fijas al autorar la receta municipal,
  no un defecto de integridad; cambiarlo necesita decisión del responsable;
- mantenimiento municipal de los equipamientos y su efecto presupuestario;
- concesiones y ownership público/privado de la red;
- transporte como oferta de viajes más allá del coste de grafo.

## Información

Implementado en WP4.9: registro de accesos público/propio/inferido/privado, expediente por
observador, cuatro clases de estimación con error y antigüedad, coste y cooldown, y pruebas de fuga.

Sigue abierto:
- el registro es un contrato declarado, **no un interceptor**: una regla nueva puede leer un
  observable privado sin que el compilador lo impida;
- segundo observador (perspectiva ciudadana/criminal);
- desinformación deliberada y fuentes que mientan de forma sistemática;
- expediente de inteligencia propio de las facciones (DEFERRED en WP4.10);
- retención y auditoría de accesos.

## Reputación y relaciones

Implementado en WP4.8/WP4.11-H/WP4.11-H.1: tres grupos con valoraciones distintas, hechos con
magnitud topada, memoria acotada, decaimiento sólo de la opinión pública, banca neutral ante
desalojos y `violent_sabotage` atribuido al agresor **sólo si el sabotaje quedó públicamente
atribuido** (`publiclyAttributedOrganizationId`); la autoría real vive en `causedByOrganizationId` y
no mancha a quien nadie vio (D-076).

Sigue abierto:
- más grupos o dimensiones (hoy residents, municipality, banks);
- blackmail/debt/fear/trust;
- relaciones bilaterales ricas más allá de la postura escalar de facciones;
- efectos reputacionales de terceros (medios, rumores);
- la onda expansiva de un colapso no propaga la atribución al incidente secundario (`blast`), así que
  las víctimas indirectas de un saboteador visto no cuentan contra él;
- investigar un sabotaje no atribuido para convertir `causedByOrganizationId` en atribución pública.

## IA

Implementado: utilidad determinista, dos perfiles de facción, postura por encuentro, memoria
antirrepetición, cota de información y puja modulada por hostilidad (WP4.10).

Sigue abierto:
- planificador de secuencias de más de un tick (disparador: cualquier decisión que necesite reservar
  caja para una subasta futura);
- expediente de inteligencia como entrada de la IA (DEFERRED);
- varias facciones autónomas con repertorios propios (DEFERRED);
- personalidad más allá de dos perfiles y barrido de parámetros;
- IA delegada para organizaciones del jugador;
- comportamiento criminal autónomo del rival.

## Automatización (WP4.13)
- La delegación sólo cubre la organización del jugador; no hay gestores automáticos para el rival ni
  para terceros, ni una segunda perspectiva jugable.
- `ControlContext` no se implementa: no existe un consumidor real; la autorización sigue en
  `controlGrants` persona→organización.
- Ritmo acotado por diseño: el gestor de propiedad resuelve hasta 3 asignaciones/día y el de
  mantenimiento 1 reparación/día. Con carteras grandes queda cola (medido: 17 de 121 plazas a 800
  parcelas en 10 días); subir el tope es una decisión de balance, no un defecto.
- El gestor financiero no renegocia deuda existente ni cubre descubiertos si ya hay deuda viva.
- LOD de gameplay: no se introdujo maquinaria nueva; `buildStock` (O(edificios²)) sigue siendo el
  hotspot medido antes de aproximar.

## Arte (WP4.15)
- Los assets de Alpha son placeholders procedurales (SVG en data URI); el arte final Blender usa el
  mismo contrato `RuntimeAssetManifestV1` pero no se ejecuta en CI ni se versionan binarios.
- WP-CHAR-04 completó smoke Kenney 14/14 roles y 28/28 frames; faltan revisión humana, batch 504,
  comparación B/D densa y promoción. La escena jugable conserva el runtime legado hasta ese gate.
- Estrategia de atlas: una textura por frame SVG en runtime para Alpha; el atlas raster final exige
  decidir almacenamiento (LFS) y empaquetado.
- La comparación visual estricta contra el baseline SHA-256 es opt-in; el antialiasing puede variar
  entre runners.
- El perfil de 400 sprites mide pintado DOM, no el frame Phaser; el frame del juego sigue cubierto por
  `pnpm benchmark:browser`.

## Cámara y Art Lab — cierre verificado (WP4.15-H.1)

- **Implementado:** picking con `camera.getWorldPoint`, pan dividido por zoom y wheel anclado al cursor; el smoke Alpha cubre clic real a 0.5/1/2/2.5x, pan y pan+zoom sobre Phaser.
- **Assets/Vite:** el manifest Blender vive en `src/generated/`; `public/` conserva sólo PNG y un check arquitectónico rechaza futuros imports TypeScript desde `public/`.
- **Art Lab:** herramienta Asset QA con building states/metadatos, comparación procedural vs Blender, Character QA, Technical QA y archivo visual secundario; `graphic_civic` sigue aprobada.
- **Regresión visual:** `pnpm art:visual` es local-only; CI conserva `smoke:art-lab`, `art:blender:check` y `art:binaries:check`.
- **Verificación completada:** browser smokes, `art:visual` y golden regenerados; CI remoto pendiente de push.
- Brief completo: `docs/execution/phase-4/wp4-15-h-1-camera-artlab-hardening-2026-10-26.md`.

## Balance (hallazgo WP4.14, revisado 2026-10-25)
- **Dos datasets, no uno.** `docs/balance/synthetic-city-balance-v1.json` (antes
  `alpha-baseline-v1.json`) viene de `createScaledCity`: es un **arnés de carga** con 5 000 000 de caja
  y activos regalados, útil para invariantes y volumen, y **no** es una baseline de balance de gameplay.
  La baseline jugable es `docs/balance/playable-alpha-baseline-v1.json` (`pnpm balance:playable`,
  `createInitialState(seed)`, 12 000 de caja, 16 semillas × 12 meses × 4 estrategias, sólo comandos
  reales del jugador, 62-68 s).
- El mantenimiento equilibrado **no está dominado**: es una **señal fuerte para investigar**. La
  dominancia se afirmó desde el arnés de carga (0/8 semillas a favor, 31,84 % de vacancia frente a
  3,13 % y menos caja), donde `financeCashFloor` nunca se activa y las cajas quedan en 4,8–5,0
  millones. En la campaña jugable `maintained` gana a `passive` en 4 de 16 semillas (pierde en 12), por
  debajo del umbral de dominancia de 15/16, y convierte el gasto en activos: 4,00 edificios frente a
  3,13 y 15 712,56 de valor de catálogo frente a 12 375,31. La bandera
  `maintenance_balanced_dominated_on_cash` sólo describe el arnés; la jugable usa
  `maintenance_balanced_cash_signal_to_investigate`.
- **La caja final no es riqueza.** La rutina de crecimiento reinvierte todo lo que puede, así que
  `delegated_balanced` es la peor en caja (1 253,56) y la mejor en valor de catálogo (19 431,88). Toda
  lectura de dominancia sobre `playerCash` debe acompañarse de `playerParcels`, `playerBuildings` y
  `playerAssetBookValue`.
- **Ninguna estrategia domina en la campaña jugable**: ganadoras por semilla `passive` 8,
  `delegated_deferred` 5, `maintained` 2, `delegated_balanced` 1; comparaciones 6/16, 4/16 y 3/16;
  bandera `no_dominant_strategy_in_playable_campaign`. La delegación elimina la vacancia medida (0 %
  frente a 6,25 %) y añade 500 de deuda viva, pero no compra caja por sí sola
  (`automation_deferred_has_no_cash_advantage_playable`); el 8/8 del arnés no se traslada a la partida.
- Sin invariantes rotas ni préstamos impagados en las 64 campañas jugables y cero rechazos de comandos
  (`commandAudit` por estrategia y tipo lo acredita).
- Regenerar tras cualquier cambio económico: `pnpm balance:playable` y `pnpm balance:campaign`, y
  `node scripts/build-balance-dataset.mjs <log> <dataset.json> --dataset playable|synthetic`; comparar
  con los dos archivos de `docs/balance/`.
- Pendiente de tuning, ahora con datos jugables: coste y recuperación del mantenimiento equilibrado, y
  el ritmo de reinversión de la rutina frente a la caja disponible.
- **Actualización V.d-H1 (2026-10-29).** `pnpm balance:playable` corre hoy sobre la ciudad 3×3 completa
  (64 campañas, 4 estrategias × 16 seeds, 0 rechazos de comandos) y **sí** registra una estrategia
  dominante por caja: `delegated_deferred` gana en 16/16 seeds (`anyDominant: true`, umbral 15/16). La
  misma corrida sobre `95e8937` da el mismo resultado, así que no la introdujo el hardening. La
  harness la registra, no la afirma como requisito, y queda como señal de balance. La campaña con
  hitos 1/6/12/18/24 es `packages/simulation/src/h1-campaign-24-months.test.ts`.

## V.d-H1 — integridad urbana y cierre de V.d (2026-10-29)

- **V.d NO está cerrada.** El único requisito que falta es humano: la partida de §2.4 está en
  `docs/execution/phase-4/vd-final-playtest-checklist.md` como `PENDING HUMAN PLAYTEST`. El smoke
  automatizado del núcleo (`pnpm smoke:vd-core-loop`) recorre los 19 pasos por la interfaz real, pero
  no mide comprensión ni fricción y **no** sustituye esa sesión.
- Corregidos y con test los diez hallazgos H1-01…H1-10 (D-093); añadidos las doce city seeds canónicas,
  la campaña instrumentada de 24 meses con hitos y `RuntimeAssetManifestV2`.
- **Guardados:** un `SnapshotV2` anterior a H1 (permisos indexados por parcela) se rechaza por nombre
  con `UnsupportedPermitContractError` y no se migra. Es la tercera incompatibilidad declarada tras v1
  (D-089) y pre-V.d.1 (D-090); ninguna se resuelve con rellenos.
- **Deuda de rendimiento que sigue viva:** el primer cierre del mes construye el grafo de servicios una
  vez (~312 ms p95 medidos en V.d.5) y los siguientes reutilizan caché. Es un hitch de carga, no un
  coste recurrente; se conserva como deuda declarada y no se optimizó cambiando reglas.
- **Deuda de balance medida y no parcheada:** escala del programa municipal (ver Servicios públicos) y
  `delegated_deferred` dominante en la campaña jugable. Reproducida idéntica en `95e8937`, así que
  predato a H1; `balance:playable` la registra pero no la afirma como requisito.
- **Capturas golden:** siguen siendo JPEG de evidencia local, no pixel-diff cross-environment (D-081
  documentó esa inestabilidad).
- **Arte cívico:** los seis edificios cívicos son SVG procedurales originales; la ruta Blender puede
  sustituirlos sin tocar el contrato runtime, que ya declara huella de dominio y orientaciones.
- **Conservado a propósito:** los guards de jugabilidad específicos por perfil introducidos después de
  V.d.3. No volver a un límite global del 85 %.

## V.d-H2 — Presentación fiel y cierre de servicios municipales (2026-10-30)

- **V.d sigue sin cerrar**: el playtest humano de §2.4 y el P1 de escala municipal bajo desarrollo
  extremo (>75 %) siguen abiertos. H2 cierra tres inconsistencias concretas —footprint físico en
  presentación, demanda atada al desarrollo urbano, cobertura 15/15 del catálogo procedural— y una
  reconciliación documental en D-093 §7. No añade features de producto.
- **Deuda visual P2 — orientación física no representada (H2-03 opción B).**
  `Building.orientation ∈ {0, 90, 180, 270}` es rotación del sólido dentro de la parcela;
  `allowedOrientations ⊂ {45, 135, 225, 315}` es azimut de cámara. Los dos conjuntos son disjuntos,
  el helper `resolveBuildingVisual` no recibe `orientation`, y el bundle procedural declara `[45]`
  con `symmetry: "none"` para los 15 tipos. **Consecuencia:** girar 90° un edificio en la simulación
  NO rota su sprite. Cerrar la deuda exige renders laterales, no un parche de presentación.
- **Bundle procedural 15/15 tipos.** `row_house`, `apartment_block`, `mixed_tenement` y `warehouse`
  tienen silueta propia. El manifiesto llega a 181 985 bytes —91 % del budget Alpha de 200 KB—;
  un quinto tipo adicional fuera de la tabla obligaría a reabrir el presupuesto.
- **Demanda = desarrollo urbano (H2-05).** Las parcelas vacantes conservan accesibilidad pero no
  consumen slots. El contrato Alpha: una parcela con dos edificios sigue valiendo **una** unidad
  de demanda; ponderear por residentes/floors/usos/children/empleo es una Beta con su propia ADR,
  no una extensión de D-094.
- **Escala del programa municipal: reevaluado, no arreglado.** Con el calibrado nuevo
  (security/fire 75, health/market 25, education 17) la ciudad al 50 % de desarrollo da 83-85 %
  de cobertura citywide en los cinco capacity services (banda 60-90 %) y al 75 % da 55-56 %
  (banda 45-80 %). Subir ese techo bajo desarrollo extremo seguiría requiriendo más facilities
  o más cohortes —decisión de producto, no de H2—. El número de equipamientos autorados
  (2/2/3/3/3) **no** se toca.
- **Cerrado en V.d-H2.1 (H2.1-01): las dos magnitudes del informe están separadas.** El informe ya
  no publica `demand` ni `coveragePercent`: publica `firstChoiceDemand` (cuenca Voronoi estricta),
  `served` (capacidad consumida, con spill-in), `effectiveCapacity` y `utilizationPercent` medido
  contra la capacidad. `saturated` significa «sin hueco libre» y una facility apagada ya no se
  etiqueta como saturada. El inspector web enuncia las cuatro cifras (`facilityMetricsSummary`).
- **Golden digest drift.** H2-05 movió `city:200-parcels:month-boundary`
  (`c6a317866f27ad1a → b58283d43f7fd764`) y H2.1-02 lo vuelve a mover
  (`b58283d43f7fd764 → 9c01fa414acf9739`, los solares vacantes empiezan a puntuar por cobertura
  potencial). Atribución medida de las dos en `packages/simulation/src/tick-conservation.test.ts`:
  en cada caso, revirtiendo sólo esa línea los diez digestos recuperan su valor previo. H2-06…H2-10
  y H2.1-01 no mueven ningún digesto.

## V.d-7A — Dominio multi-parcela (2026-10-30)

- **V.d-7B sigue pendiente: la capa visual no está hecha.** Esta fase cierra sólo el dominio
  (contrato, comandos, ciclo de vida, permisos, colateral, snapshot, proyección, IA y pruebas).
  Queda expresamente para V.d-7B: límites visuales de parcela (dibujar `parcel.cells` en vez del
  rombo del anchor), representación del frente vial, selección semántica por entidad, picking
  propio de sprites de edificio y obra, portal de tooltips fuera del clipping, lenguaje
  player-facing de facilities y smoke/capturas visuales. El playtest humano sigue
  `PENDING HUMAN PLAYTEST`; V.d no se cierra.
- **Acería: disponibilidad ciudad-global garantizada (D-106 / Gate B, 2026-11-12).** La acería exige 3
  parcelas industriales contiguas del mismo `developmentCodeId`. Los bloques industriales se generan
  por pares, así que un seed puede no tener un triplete natural; `createCity` ahora recompone el
  primer distrito industrial que pueda hospedar un sitio triple legal (issue
  `STEELWORKS_SITE_MISSING` + reintentos del generador) si la ciudad no lo tiene. El barrido de 60
  seeds (`pnpm placement:reachability`) confirma ≥1 colocación legal de acería (y de los 9 tipos
  privados) en cada ciudad, sin relajar la regla de contigüidad ni la norma. La idoneidad de
  producción del complejo sigue leyéndose de la parcela primaria (simplificación Alpha declarada).
- **La idoneidad de producción de un complejo se lee de la parcela primaria.** Al completar, la
  facility toma `productionSuitability` de `parcelIds[0]` (ancla canónica). Para Alpha es una
  simplificación declarada: un complejo no promedia la idoneidad de todas sus parcelas. Cambiarlo
  es una regla nueva, no un bug de V.d-7A.
- **Demanda municipal por parcela, también en complejos.** Un edificio que ocupa tres parcelas
  marca las tres como desarrolladas para la demanda de servicios (H2-05). Es intencional: el proxy
  Alpha mide suelo desarrollado, no edificios. No se convierte en demanda por edificio sin una ADR.

## V.d-UX.S — lenguaje visual de los estados del activo (2026-11-16)

- **Defecto PREEXISTENTE (atribuido, no arreglado en esta fase): el registro de texturas es
  secuencial y `assetsReady` tarda ~14 s.** Medido dos veces en esta fase: 14 082 ms y 14 147 ms
  desde que el worker está conectado hasta que el catálogo termina. `scripts/vd-ux-smoke.mjs`
  fracasa en el fantasma de colocación por esta razón —espera el ghost antes de que los assets
  estén listos—, y el fallo se reprodujo con el árbol de la fase revertido por completo, así que no
  lo introdujo V.d-UX.S. La captura nueva (`pnpm smoke:vd-ux-status`) lo sortea esperando
  `assetsReady` explícitamente. Arreglo posible (registro en paralelo o un evento de escena lista
  que reentregue la proyección) es una entrega propia: no es un extra de esta fase.
- **Defecto PREEXISTENTE (atribuido, no arreglado): una escena remontada con la simulación pausada
  no recibe la proyección.** El efecto que la entrega depende sólo de `[projection]`
  (`apps/web/src/App.tsx:1118-1120`) y `updateIsometricProjection` escribe en `mountedScenes`, que
  aún está vacío hasta que `create()` de Phaser se registra: la entrega inicial se descarta en
  silencio y, con el worker pausado, no vuelve a publicarse nada. El remount por día/noche
  (`key={visualMood}`) lo provoca; la evidencia lo sortea reanudando un instante y volviendo a
  pausar. Pertenece al mismo arreglo que el punto anterior.
- **El presupuesto del 5 % de FPS no es evaluable con este instrumento.** La máquina de desarrollo
  rasteriza por software (sin GPU visible para el driver) y el mapa con propiedad propia rinde
  ~12 FPS: el cuantún del medidor es 1 cuadro ≈ 8 %, así que un 5 % está bajo la resolución. Se
  mide y se gatea el frame-time cuadro a cuadro (media, p50 y p95 por brazo y zoom, con un brazo de
  control que pinta la misma ciudad sin marcadores) y la cola (p90/p99/peor) queda registrada como
  nota. El 5 % en FPS y la suavidad real pasan al playtest humano en máquina con GPU, donde ya está
  declarado el P1-1 de V.d-7C.
- **Claims invisibles tras el desescombro.** D-107 conserva los `claimsByIncidentId` (pertenecen al
  incidente y sobreviven a la demolición), pero la proyección los filtra por existencia del
  edificio, así que dejan de verse en el panel al desaparecer el edificio. Es un comportamiento
  anterior a la fase y se declara sin cambiarlo: si el historial debe ser consultable, es una
  decisión de producto, no un bug de presentación.
- **Sin sonido nuevo.** Existe un subsistema mínimo de cues de comando (`apps/web/src/audio/`);
  badges, placas y marcas son lectura pasiva y no emiten sonido. La única interacción nueva que
  produce comando (terminar una póliza vencida) ya suena con los cues existentes.
- **8 fallos de simulación preexistentes** siguen abiertos; la foto exacta está en
  `docs/execution/phase-4/vd-ux-s-baseline-2026-11-16.json` y ninguna cifra de esta fase los toca.

## Cierre de catálogo — lo que queda abierto (2026-11-25)

- La suite completa de simulación da 17 fallos, todos contenidos en los 18 baseline medidos en
  `116b6e0`; el triplete de acería de la seed 2026 ya pasa con el generador v5. No se atribuyen al
  depósito ni se ocultan.
- `pnpm lint` sigue rojo por 51 incidencias preexistentes en 18 archivos sin cambios en este
  trabajo. El lint de los scripts y pruebas añadidos pasa; no se corrigen deudas ajenas en este
  cierre.
- Actualización 2026-11-26: las sedes, el depósito y los 504 frames Kenney recibieron aprobación
  humana y promoción runtime; ver `docs/execution/phase-4/catalog-closure/05-verification.md`.
  Continúa pendiente el playtest humano V.d.

## Revisión de sede y personajes — 2026-11-27

- **Andamio duplicado, corregido.** `IsometricScene.drawOverlay` resuelve el arquetipo visual
  `site:<id>` (`headquarters_cupola` o `headquarters_courtyard`) antes de consultar las variantes;
  `drawConstructionSite` queda como fallback cuando no hay arte real. El tipo de dominio
  `headquarters` ya no provoca la retícula procedural duplicada bajo el sprite.
- **Ficha de sede, ampliada tras revisión del responsable.** El chip ya no presenta capacidad de
  inquilinos `0/0`. El bloque de operaciones y `Plantilla` desglosan la plantilla propia. `Resumen`,
  `Mantenimiento`, `Seguro` y `Finanzas` usan ahora agregados de la organización en toda la ciudad;
  `organizationOverview` cuenta activos incluso fuera del distrito observado. El resultado del mes
  procede de movimientos registrados, no de una contabilidad de beneficio devengado. Los detalles
  de cada inmueble siguen en su ficha propia.
- **Avatares superpuestos, mitigado en simulación y presentación.** `AssignCrew` asigna a cada
  integrante un puesto de trabajo alcanzable y distinto, en orden canónico; la presentación aplica
  desplazamientos deterministas a agentes que comparten celda. Estos offsets no alteran
  `GameState`. Aún no existe exclusión de celdas durante toda la ruta A*: resolver cruces generales
  exigiría una regla de tráfico y espera para evitar bloqueos, fuera de este arreglo visual.
- **Fachada y regreso, corregidos tras captura del responsable.** La profundidad única de una huella
  4×2 tapaba partes de agentes situados junto a sus lados visibles; el render eleva el depth del
  avatar en los bordes +x/+y y conserva la oclusión en los lados traseros. Al concluir una obra,
  `progressConstruction` ya marcaba el regreso A*, pero la escena destruía los sprites al desaparecer
  el sitio. Ahora observa agentes operativos también sin obra y el motor conserva `moving` hasta
  alcanzar la base; permanecen físicamente en su ruta y pueden ser objetivo de ataques.
- **Verificación:** 52 pruebas de `building-sprites`, `crew-presence` y `panels-routing` pasan; las
  dos pruebas dirigidas de `headquarters` para cartera multidistrito y préstamo recibido pasan.
  Continúa pendiente comprobar en un playtest visual la oclusión junto a las dos variantes de sede
  y el regreso completo de una cuadrilla en juego.

## V.j · diurno + moodId — lo que queda abierto (2026-11-18)

- **Día/Noche usa variantes horneadas separadas.** `IsometricSpikeScene.setVisualMood` conserva el
  estado de simulación, pero resincroniza los sprites con `runtime-building-variants.json` (día) o
  `runtime-building-variants-night.json` (noche). Cada catálogo cubre 15 tipos × 6 estados × 4
  orientaciones físicas; las texturas se separan también por mood en la caché para que no se reutilice
  una imagen diurna. Los PNG nocturnos se reconstruyen desde el lote local con
  `node scripts/promote-building-variants.mjs --mood=night_civic --output=apps/web/src/generated/runtime-building-variants-night.json --variantDir=apps/web/public/assets/runtime/variants-night`.
- **`art:external:check` rojo por drift ya versionado.** Pide `a4984729…` y produce `3db46962…`
  estable en tres corridas; un worktree limpio en HEAD `1bdeb5d` reproduce el mismo digesto, y no hay
  cambios posteriores en `tools/art-pipeline/blender/`, `asset-jobs.json` ni `staging-sources.json`
  desde que se refirmó el golden (`71d4f22`, 2026-11-16). Se **no regenera** hasta saber la causa.
- **`art:coverage:audit:check` rojo en HEAD** con sus cuatro entradas y sus dos salidas
  byte-idénticas a HEAD: el informe está desfasado respecto al catálogo actual, no lo empeoró esta fase.
- **`art:staging:validate` rojo; baseline medido el 2026-11-25.** Registra 18 fuentes
  `src_original_*` con procedencia incompleta (siete históricas y once incorporadas después) y
  `blender_artist/generated/concepts/visual_direction_spike_original_01.png` ausente desde la
  limpieza del 2026-11-04. `art:sources:audit:check` informa que el inventario visual no coincide
  con staging. Ambos son diagnósticos globales: para reproducir el cierre de catálogo, comparar
  IDs y causas con este baseline; bloquear ante fallos nuevos, fuentes consumidas ausentes o hashes
  divergentes. El procedimiento está en `docs/art/ART-PIPELINE.md` §44.2.
  Los 18 IDs de procedencia incompleta son `src_original_civic_pediment`,
  `src_original_school_cupola`, `src_original_construction_scaffold`,
  `src_original_construction_barrier`, `src_original_damage_debris`,
  `src_original_fire_flame`, `src_original_fire_smoke`, `src_original_gn_window_bay`,
  `src_original_gn_shopfront_bay`, `src_original_gn_plinth`, `src_original_gn_cornice`,
  `src_original_gn_balcony_door_bay`, `src_original_gn_metal_siding_bay`,
  `src_original_gn_metal_window_bay`, `src_original_gn_truck_dock_bay`,
  `src_original_gn_metal_parapet`, `src_original_neoclassical_column` y
  `src_original_neoclassical_wall`.
- **24 PNG huérfanos `vf_town_hall_1006*` retirados** el 2026-11-25, junto con otros 630 PNG de
  variantes runtime sin referencia. La guarda `art:runtime-references:check` queda en 1.173 referencias,
  1.173 archivos y 0 huérfanos.
- **Los candidatos de `docs/art/quality-vj/batch-day/` viven fuera de Git** (1,3 GB) por la convención
  de storage del 2026-11-09: sólo se versiona el marcador. Su reproductibilidad exige conservar el lote
  en disco: rehacer el diurno desde cero vuelve a costar ≈560 min de compositor (360 celdas).

## V.n · D-109 — lo que queda abierto (2026-11-18)

- **Presupuesto D-101 excedido en la base.** `2018fbd` ya superaba `maxBundleBytes` en 233.877 B y
  arrastraba 17 violaciones por archivo (>1 MiB) en `blender-day/` y `docs/art/day-candidates/`,
  atribuidas por medición en worktree limpio. Los nueve PNG de los props originales de D-109 añaden
  476.900 B; el rehorneado de los seis equipamientos con huella menor sustituye sus PNG de base y la
  medición final tras la promoción decide si hace falta una excepción nombrada en
  `BINARY-ALLOWLIST.json` (decisión del responsable, no ajuste silencioso).
- **`art:staging:validate` puede crecer.** Las tres fuentes originales nuevas
  (`src_original_school_playground`, `src_original_market_stall`, `src_original_flagpole`) siguen el
  patrón de las siete `src_original_*` ya marcadas por procedencia incompleta; si el validador las
  reclama, se completa su procedencia, no se relaja la lista.
- **Fallos de simulación preexistentes que D-109 no cierra.** Acería multi-parcela (L, rival y
  tripletes naturales por seed) y `market-actionability` (fixture sintético espera merged 1 y mide
  merged 2) fallaban ya en `2018fbd`. Las fixtures de distrito/ciudad y los diez digestos dorados sí
  se regeneraron por medición en D-109 (generador v4 + mercado manual); arrastraban BASELINE DEBT
  desde V.e (2026-11-03).
- **Huérfanos de town_hall cerrados.** La promoción D-109 sustituyó las variantes por la huella 5×3;
  los 24 `vf_town_hall_1006*` de `variants/` se retiraron el 2026-11-25 y la guarda de referencias
  runtime confirma 0 huérfanos.

## Rendimiento y Alpha

- El cierre mensual de 800 parcelas es la frontera cara. Medido como campaña longitudinal real en
  WP4.12-R (`measureMonthlyCloses`, una ciudad por semilla que vive sus cierres en secuencia):
  `natural` 8 semillas × 6 cierres da media 30,12 ms, p50 29,01 ms, p95 40,87 ms y máximo 48,53 ms,
  frente a un tick ordinario con p95 0,079 ms. El desglose por maduración (mes 1 30,97 ms · meses 2-3
  29,25 ms · maduros 4+ 30,41 ms) no muestra degradación con la edad: el coste es estructural del
  cierre. A/B con la misma metodología: sin shocks 28,44 ms de media; tres shocks representativos
  33,64 ms; los seis permitidos 37,60 ms. El delta de los shocks es económico —más vacancia y más
  buscadores que el cierre recorre—, no del lookup de modifiers, que está acotado a seis eventos.
  **Sigue fuera del presupuesto p95 y del disparador de 5 ms de D-065.**
- **Cifras derivadas en la UI (V.d-UX).** La rentabilidad por edificio es
  `plazas ocupadas × renta efectiva − coste de mantenimiento`, y el tiempo de obra se estima a
  jornada completa (`workRequired` horas / 24). Son lecturas de presentación sobre datos
  proyectados, no reglas: si el motor cambia la velocidad de las cuadrillas, la estimación de obra
  quedará optimista. Declarado para no prometer una simulación temporal que no existe.
- **El mapa se selecciona con puntero.** El shell cumple foco visible, Escape jerárquico, tooltips
  por teclado y nombres accesibles, pero no hay navegación por teclado de celdas isométricas: es
  una deuda P2 de accesibilidad del renderer, no del shell.
- **`smoke:vd-ux` usa el hook `__landlordUiTest`** (sólo con `?cameraTest=1`) para localizar
  parcelas y el edificio propio sin barrer el mapa a ciegas. No participa en reglas ni en input;
  si se retira el flag, el smoke deja de poder localizar entidades.
- La optimización exacta de `placeSearchers` está hecha (D-065/D-076, acta del 2026-10-25) y también
  la de `buildStock` (WP4.15-H, misma fecha): el recuento de vecinos dentro del radio pasó de
  todos-contra-todos a un índice espacial de buckets con test de equivalencia contra el barrido
  completo; los diez digestos no cambian y `describeHousingStock` baja de 17,6 ms a 2,70 ms de mediana
  con 607 edificios (coste por edificio decreciente con la escala). El cierre mensual queda en
  `none` 15,50 ms de media (p95 17,13), `representative` 17,34 ms, `max` 18,94 ms (p95 19,18) y
  `natural` 16,48 ms de media. **Sigue fuera del presupuesto p95 y del disparador de 5 ms de D-065**,
  pero ya sin hotspot único: el cierre instrumentado reparte ~11 ms entre sistemas (`housing` 3,9 ms
  el mayor). Con los dos cuadráticos conocidos optimizados de forma exacta, la decisión de LOD
  agregado con su benchmark pertenece a WP4.16, que la lleva como precondición documentada.
- **El disparador de 60 ms del cierre maduro no es evaluable con el harness actual** (medido en
  V.d-H2.1, acta §Rendimiento). `system:cost` calcula el `p95` sobre 24 muestras maduras (8 semillas
  × meses 4-6), así que equivale a la segunda muestra mayor: cuatro corridas del mismo árbol dieron
  51,12 · 61,76 · 66,92 · 68,21 ms, y H2, antes de cualquier cambio de H2.1, registró 55,61 ms en su
  acta y 63,85 ms en su segunda corrida archivada. La tendencia central sí es medible y no empeoró
  (H2.1 media 44,92-47,99 · p50 40,47-46,61 frente a 48,17/46,13 de H2). Mientras no se cambie el
  estadístico de cola o se mida con el equipo ocioso, la regla «mature p95 < 60 ms» no decide nada:
  está declarada como deuda de instrumentación, no como regresión de código.
- El estado canónico completo hace más caras las campañas headless largas (la de dos años tarda
  ~5 s); no afecta al tick de producto.
- El fixture del smoke Alpha es un snapshot versionado de 160 KB y debe regenerarse con los goldens.
- Tuning pendiente: 15 números políticos, perfiles de facción y márgenes de información elegidos a
  mano, sin barrido.
- Playtest instrumentado de 30–60 minutos diferido por D-063; debe ejecutarse antes de WP4.16.

## Arte
La investigación y el baseline de preproducción están documentados en `docs/art/` y `docs/research/05-art-direction-and-pipeline-research.md`.

Decidido:
- 2.5D isométrico como dirección inicial (D-003);
- Phaser para Gate 1 (D-050).

Cerrado tras el spike (WP2.14, 2026-10-23) y WP4.15/WP4.15-H (2026-10-25):
- cámara ortográfica 45°/~30°; Art Lab + golden scenes + Playwright, con regresión visual por
  pixel-diff tolerante ejecutada en CI (D-081);
- ruta Blender -> render -> trim -> metadata -> Phaser, demostrada de extremo a extremo para un
  edificio y una variante de personaje con bundle versionado y verificado (D-081);
- atlas 2048² multipack, texture packing y Git LFS: reclasificados como requisitos de Beta con
  criterio de reapertura medido y presupuesto de binarios con guarda en CI (D-081).

Propuesto, pendiente de Visual Direction Spike:
- pipeline Blender -> prerender 2D/2.5D;
- EEVEE como render de producción;
- cámara ortográfica 45° / ~30° y footprint 2:1;
- grid 128×64 con master 2×;
- escala física aproximada de celda;
- lighting rig canónico;
- estética de realismo estilizado;
- setting visual 1925–1940;
- personajes de 8 direcciones;

Pendiente:
- ejecutar 2–3 direcciones visuales originales;
- elegir estilo final y época exacta;
- ratificar cámara, tile metrics y escala;
- medir animation budget;
- validar budgets de textura, memoria y descarga;
- seleccionar packer definitivo compatible con contribución abierta;
- implementar y validar scripts/templates contra Blender 5.2.2 LTS;
- definir tipografías y licencias;
- aprobar política de assets generados/asistidos por IA;
- decidir cuándo aplicar compresión GPU y variantes HiDPI;
- decidir si el repositorio artístico debe separarse al crecer;
- diseñar Building Factory y su schema de presets;
- diseñar Character Factory y reglas de variación offline;
- definir estructura third-party y política de incorporación de la librería bootstrap;
- decidir política Git LFS antes de versionar binarios externos;
- probar importación/normalización de Quaternius/Kenney en Blender 5.2.2;
- validar que el Landlord Style Layer unifica assets de proveedores distintos.

Hallazgo V.i remediation (2026-11-07, medido): **no-determinismo raster byte-level preexistente**.
La composición y la `compositionSignature` son deterministas (mismo seed ⇒ mismos módulos/transformadas),
pero el PNG final varía entre procesos: mismo seed repetido en HEAD da sha `c241ab5d…` vs `c5e3a001…`,
y en el árbol de remediation `e025c8bc…` vs `c6f16457…`, con framing y style idénticos. Los edits
aditivos de la remediation (renderScale, stackOn de volúmenes enteros contenidos, skip de cubierta del
volumen que sostiene linterna) son composition-neutral: firma HEAD == firma remediation en row_house y
town_hall. Consecuencia: los PNG promovidos son evidencia congelada; la promoción copia verbatim y
cross-checkea el sha almacenado, pero re-renderizar no reproduce el sha de candidatos antiguos.
Reapertura: si la regresión visual por pixel-diff o la promoción reproducible exigen estabilidad byte,
fijar el muestreo/jitter del pase de sombra y luces de EEVEE Next (hoy `use_taa_reprojection=False` y
muestras fijas no bastan).

## Legal
- clearance de marca;
- revisión final de similitud.

## Regla
No rellenar estos huecos de forma irreversible sin una decisión explícita, un spike o datos de playtesting.

## Baseline técnico Gameplay Stability (2026-12-12)

- La suite de simulación en `3ffbc491` reporta 22 tests fallidos, 647 pasados y 20 omitidos en 89
  archivos. El total coincide con D-113, pero la corrida de FASE 00 no repitió la suite completa ni
  hizo cotejo nominal contra un worktree limpio; las causas concretas siguen abiertas salvo donde
  existe atribución histórica directa. La lista completa está en
  `docs/execution/phase-4/wp-gameplay-stability/00-baseline.md`.
- `pnpm lint` reporta 63 errores en 20 archivos en este HEAD. La cifra anterior de 51 incidencias de
  noviembre no es una comparación equivalente.
- La auditoría no ejecutó gates de balance/benchmark ni smokes de navegador. No declarar estable una
  partida prolongada o una campaña completa a partir de este baseline.

## Gameplay & Runtime Stability Gate — pendientes FASE 13 (2026-12-12)

- La suite integral final sigue roja: 21 fallos de simulación que coinciden nominalmente con la
  baseline restante de FASE 00. Son excepciones abiertas para continuar desarrollo condicional y
  bloquean declarar estabilidad completa/release. El test S0.5 ya corregido y el caso de venta con
  colateral pasan; no confundir suite completa no verde con regresión nueva.
- FASE 11 muestra dominancia de `delegated_balanced`, rival sin instalaciones de producción en la
  matriz y 50/96 estados finales clasificados como inactividad económica. Requiere ajuste y nueva
  evaluación de balance antes de afirmar competitividad.
- FASE 12 acredita una sesión de seed 1 y un barrio hasta 24 meses, pero termina con derrota frente
  al rival (0 ocupaciones propias vs 6 rivales en marcador). Es una señal, no una estimación general.
- Chromium headless registra p95 de frame 36,8 ms, p95 de tarea larga 319 ms y máximo de 89,1 ms en
  una muestra de 60 s. El entorno de medición no permite atribuirlo a rendimiento GPU; volver a
  medir con hardware gráfico representativo antes de fijar un gate de FPS.
- `PENDING HUMAN PLAYTEST`: revisión humana V.d y aceptación visual siguen sin ejecutarse. El
  automatismo, capturas y benchmarks no sustituyen ese criterio.
- No se añade ADR: FASE 13 consolida evidencia y no altera contratos de arquitectura. D-113/D-114 y
  la regla económica de FASE 10 conservan su alcance; ver acta
  `docs/execution/phase-4/wp-gameplay-stability/13-gate-decision.md`.

## WP4.15-V.14 — deuda de simulación confirmada (2026-12-12)

- La repetición de V14.12 obtuvo 684 PASS, 7 FAIL y 21 omitidos, frente a 670/21/21 iniciales.
  Catorce fallos se atribuyeron y corrigieron; el test de 60 seeds de sedes pasa aislado con límite
  de 180 s. La suite integral no se repitió con ese límite nuevo.
- Siguen abiertos seis casos: conteo de componentes en `mercado_del_norte/1`, diez digests de
  `tick-conservation`, 21 celdas no conciliadas en `urban-fabric`, y tres pruebas de acería que
  reciben `NO_BUILDABLE_ENVELOPE` o no producen el site esperado. No regenerar hashes ni relajar
  contratos hasta localizar la causa y actualizar su evidencia.
- La suite de simulación permanece **FAIL** para el gate de promoción. Detalle y comandos en
  `docs/execution/phase-4/wp4-15-v14/12-simulation-remediation.md`.

## WP4.15-V.14 — bloqueos al cierre V14.14 (2026-12-12)

- La suite integral de simulación conserva 7 FAIL y 21 omitidos (684 PASS). Aunque el test de 60
  seeds pasa aislado después de ampliar timeout a 180 s, no se repitió toda la suite con ese límite.
- `pnpm smoke:vd-ux` no puede continuar la composición de dos solares: la UI no publica una acción
  de colocación para el candidato. Los tres escenarios sintéticos de acería también reciben
  `NO_BUILDABLE_ENVELOPE` o no producen el site esperado; revisar junto con V14.12.
- Captura/picking de agentes y suelo público, límites de cámara y revisión visual humana de 2.5D
  siguen pendientes. Los benchmarks Chromium/Firefox son headless; no sustituyen una GPU objetivo.
- `pnpm art:binaries:check` falla con cuatro PNG ya versionados sobre 1 MiB: dos fichas de personaje
  (2.064.918 y 2.127.817 bytes) y demos UI día/noche (1.723.865 y 1.408.148 bytes). Runtime refs
  pasa con 1.902/1.902 archivos.
- Decisión de gate: **CONDITIONAL GO para desarrollo; NO GO para release/promoción**. No promover
  World3D desde el visor/laboratorio optativo.
- Evidencia completa: `docs/execution/phase-4/wp4-15-v14/14-final-gate.md`.
