# Landlord UI v2 — informe de integración

**Estado:** GO VISUAL REVIEW
**Fecha:** 2026-12-01
**Rama:** `wip/organization-headquarters`
**HEAD inicial y final:** `9c97a4cdf25d5745c68002f9cc9845128f70662f` (sin commit)

La interfaz ilustrada v2 está integrada y revisada mediante capturas de la partida real. Queda
pendiente la aceptación estética final del usuario. No se modificaron reglas de simulación, estado
autoritativo, proyección ni formato de guardado.

## Integración

- Se incorporaron al runtime los **45 iconos SVG** y los **16 PNG transparentes** de retratos y
  personajes completos del kit `docs/art/landlord-ui-art-kit-v1/`. El registro
  `apps/web/public/assets/ui/landlord-illustrated/v1/provenance.json` conserva origen, hashes y
  nota sobre las exportaciones PNG de iconos que el paquete no incluye.
- Las botoneras usan iconos de sección sin personajes. Las etiquetas aparecen cuando cabe el texto y
  los controles mantienen nombre accesible en el formato compacto. Los hubs de Gobierno, Finanzas y
  Cartera muestran retratos con contexto semántico; la ficha de obra usa la jefa de obra y progreso
  derivado de datos proyectados. La ficha de edificio conserva su miniatura runtime real y muestra
  encima el icono de sección.
- Seis roles usan retratos independientes con correspondencia semántica. Mantenimiento, inspector,
  rival e informador conservan fallback al atlas anterior. El rival inmobiliario no se representa
  como mafioso. Se mantienen los identificadores públicos de `SectionIcon` y `CharacterPortrait`.
- El HUD y las fichas usan papel cálido, tinta y latón, con superficies legibles en los modos de día
  y noche. El minimapa plegable muestra los nueve distritos, nombres completos, roles resumidos y
  cifras de edificios; ratón y teclado cambian el distrito observado con el selector existente.
  «Ciudad» conserva el análisis detallado. Los nombres de distrito caben en hasta tres líneas.

## Archivos modificados y motivo

- `apps/web/src/ui/illustrated-assets.tsx` y `illustrated-assets.test.tsx`: carga tipada de SVG/PNG,
  accesibilidad, fallback y cobertura de recursos independientes.
- `apps/web/src/ui/section-icons.tsx` y `character-portraits.tsx`: mantienen contratos públicos y
  reemplazan recortes de atlas cuando hay recurso independiente equivalente.
- `apps/web/src/ui/hubs.tsx` y `panels.tsx`: asocian retratos con hubs y con el estado real de obra;
  conservan miniaturas y flujos existentes.
- `apps/web/src/CityView.tsx`: acorta etiquetas visuales de rol sin perder el nombre completo
  accesible ni cambiar la selección de distrito.
- `apps/web/src/styles.css`: aplica tokens ilustrados, jerarquía, presentación responsive, ajuste de
  tres líneas a los nombres del minimapa y ocultación visual accesible de los nombres redundantes
  de recursos en formato compacto.
- `scripts/caricature-ui-capture.mjs`: automatiza la campaña real, capturas e interacciones; añade
  comprobación de overflow a 640 px.
- `apps/web/public/assets/ui/landlord-illustrated/v1/`: nuevas copias runtime de 45 SVG y 16 PNG,
  más procedencia y hashes.
- `docs/art/golden/illustrated-ui-v2/`: capturas y manifiesto de evidencia; incluye este informe.
- `docs/art/BINARY-ALLOWLIST.json`: excepción nominal de la captura QA diurna de 1920×1080.
- `ai-context/CURRENT-STATE.md`, `ai-context/DECISIONS.md`, `docs/engineering/adr/D-095-interfaz-jugable-y-vocabulario-visual.md`,
  `docs/art/ART-BIBLE.md` y `docs/INDEX.md`: registran estado vigente, decisión, procedencia del kit,
  límites de licencia y acceso a la evidencia.

## Capturas revisadas

Las nueve imágenes se generaron desde una partida real, con la secuencia de compra de parcela,
colocación, construcción y edificio terminado. Las capturas muestran 8 agentes proyectados y el
minimapa con 9 distritos. No se usaron composiciones ficticias ni escenas de demostración.

- [Obra en curso, día, 1366×768](obra-dia-1366x768.png)
- [Edificio terminado, día, 1366×768](edificio-terminado-dia-1366x768.png)
- [HUD, día, 1366×768](hud-dia-1366x768.png)
- [HUD, noche, 1366×768](hud-noche-1366x768.png)
- [HUD, día, 1920×1080](hud-dia-1920x1080.png)
- [HUD, noche, 1920×1080](hud-noche-1920x1080.png)
- [Gobierno, día, 1366×768](gobierno-dia-1366x768.png)
- [Finanzas, día, 1366×768](finanzas-dia-1366x768.png)
- [Minimapa 3×3, día, 1366×768](ciudad-3x3-dia-1366x768.png)

El [manifiesto](manifest.json) registra dimensiones, SHA-256, agentes proyectados, superficie visible
del mapa, apertura del minimapa e interacciones. Las capturas se inspeccionaron manualmente después
de la última regeneración. No se observaron recortes de nombres de distrito, errores de página ni
solapamiento entre minimapa e inspector.

## Verificación

| Comprobación | Resultado |
| --- | --- |
| `pnpm --filter @landlord/web typecheck` | Pasa |
| `pnpm --filter @landlord/web test` | 479 pasan, 4 omitidas; 55 archivos pasan y 1 omitido |
| ESLint focalizado en archivos de UI y captura modificados | Pasa |
| `pnpm ui:caricature:capture` | Pasa; 9 capturas y 0 errores de página |
| Cambio de distrito con teclado y ratón | Pasa; ambos actualizan la proyección Phaser |
| Cierre con Escape y retorno del foco | Pasa |
| Apertura de hubs Gobierno, Finanzas y Cartera con retrato | Pasa |
| Navegación compacta y sin overflow a 640 px | Pasa |
| Día/noche a 1366×768 y 1920×1080 | Capturado e inspeccionado |
| `pnpm smoke:vd-ux` | Falla en el paso de colocación: el harness informa que no ve el fantasma |
| `pnpm art:binaries:check` | Falla por cuatro binarios existentes superiores a 1 MiB |

El smoke `vd-ux` no llega a validar el fantasma de colocación en este recorrido. La captura de UI v2
completó la compra, la colocación y la construcción, pero esto no sustituye ese smoke ni permite
declararlo resuelto. La inspección del código modificado no muestra cambios al renderer de
colocación.

Los cuatro fallos de presupuesto son `Ficha de personajes de Landlord.png`,
`Plantilla de personajes de Landlord.png` y las demos `demo-dia-1920x1080.png` y
`demo-noche-1920x1080.png` del paquete de arte; ya estaban versionados antes de esta tarea. La
nueva captura `hud-dia-1920x1080.png` mide 1 279 368 bytes y tiene excepción nominal en
`docs/art/BINARY-ALLOWLIST.json` como evidencia QA. La compilación de producción pasa, con su
advertencia existente de que el bundle principal supera 500 KB. El lint completo del paquete sigue
señalando dos variables sin usar en archivos preexistentes y no modificados:
`fx-lab/fx-candidate-qa.test.ts` y `visual-slice/terrain-paint.ts`.

## Límites y siguiente paso

El kit no incluye un archivo de licencia separado. Antes de redistribución comercial del arte debe
confirmarse su licencia y procedencia. No se alteraron los cuatro PNG fuente que exceden el límite.

**GO VISUAL REVIEW:** la implementación y la inspección visual están listas para revisión final del
usuario; esta etiqueta no declara aceptación artística ni cierra el fallo independiente del smoke
`vd-ux`.
