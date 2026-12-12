# WP4.15-V.14.06 — Auditoría visual del render 2.5D

**Fecha:** 2026-12-12  
**Estado:** `PASS` como diagnóstico; no es aceptación artística  
**HEAD de entrada:** `e5c53dd`

## Evidencia examinada

Capturas reales de Chromium con Phaser 4.3 a 1440×900: centro cívico con Ayuntamiento seleccionado,
barrios residencial e industrial, noche y parcela seleccionada a 0,5×, 1×, 2× y 2,5×. Referencias
de la auditoría: `artifacts/v14-430-{civic,residential,industrial,night,selected,town-hall-selected}.png`
y `artifacts/v14-430-zoom-{0.5,1,2,2.5}.png`. Se tomó también
`artifacts/v14-audit-hud-hidden.png` con la interfaz DOM oculta; no hay error de página.

Para no confundir un mundo nuevo con una regresión gráfica, se contrastaron además las vistas de
edificios completados registradas en `docs/art/golden/vd7c/10-complete-residential.png` y
`11-complete-industrial.png`, el terreno industrial en `14-industrial-grounds.png`, y la fachada
municipal nocturna en `docs/art/golden/vn-facilities/night-town_hall.png`. Esos goldens pertenecen a
capturas previas del juego y no se presentan como una pareja pixel-perfect de Phaser 4.3.

## Hallazgos priorizados

| Prioridad | Evidencia y causa probable | Corrección mínima candidata | Coste / dependencia | Aceptación propuesta |
|---|---|---|---|---|
| 1 — peso de selección cambia con zoom | En 0,5× el frente seleccionado queda como una línea muy fina; a 2,5× el mismo borde se vuelve dominante. `IsometricSpikeScene.drawSelectedParcel()` fija `lineStyle(6)` para frontage y `drawParcelGeometry()` recibe anchos 2–3 en espacio del mundo; la cámara escala esos trazos. No es una regresión exclusiva de SDF. | Normalizar sólo los contornos de selección a un grosor visual objetivo según zoom, sin cambiar color, celdas, geometría ni semántica. | Bajo; sólo render, sin assets. | Medir en capturas 0,5×/1×/2×/2,5×; un único solar y su frente continúan claros, sin tapar acera ni fachada. |
| 2 — los vacíos dominan el encuadre | La partida recién iniciada muestra grandes campos de terreno sin edificar en los tres distritos; los caminos y parcelario se leen, pero la ciudad parece inacabada. En capturas de obra completada hay estructura construida, por lo que la evidencia depende del estado de campaña y no demuestra un defecto del renderer. | No rellenar lotes automáticamente. Revisar si vegetación/props ambientales ya aprobados pueden dar textura a parcelas vacantes, y evaluar el resultado por estado de campaña. | Medio; requiere política de densidad y revisión del catálogo existente, no paquete nuevo. | Capturas de inicio y de campaña desarrollada conservan legibilidad de lotes, calles y propiedad; no simulan actividad económica. |
| 3 — escala del sprite respecto a la parcela | En las capturas residenciales e industriales completadas, la huella seleccionada puede ocupar varias celdas mientras el sprite se percibe pequeño dentro de ella. La causa posible está entre `domainFootprint`, tamaño/pivote del sprite y `spriteScaleFor`, no se atribuye aún a Phaser. | Contrastar huella proyectada, bounds/pivote de los assets y `footprintCells` por dos familias antes de tocar escala; mantener el sprite y no regenerar golden para ocultar el desajuste. | Medio/alto; depende de auditoría por familia y aprobación artística. | Huella amarilla, volumen del edificio, accesos y parcela expresan escalas coherentes en 0,5×–2,5×, sin recorte. |

## Qué aporta World3D

La comparación es del mismo caso municipal en la ciudad y en el inspector: la vista 2.5D muestra el
Ayuntamiento aprobado con fachada, ventanas, cubierta, accesos y contexto vial; el prototipo
World3D permite orbitar una forma derivada de huella/plantas, pero hoy representa el edificio como
dos cajas sencillas y pierde la identidad/materiales del asset. Por ello, 2.5D comunica mejor la
ciudad y World3D sólo aporta inspección volumétrica aproximada. No se recomienda promover ni ampliar
el visor hasta que un asset/modelo apropiado pueda incorporarse mediante una vía aprobada.

La escena nocturna examinada conserva silueta y rótulo municipal; no se encontró evidencia suficiente
para cambiar globalmente iluminación/SDF. Se deja esa área en medición y revisión, no en rediseño.

## Siguiente fase

V14.07 debe resolver la prioridad 1 con una modificación localizada del grosor del contorno, añadir
una prueba de representación si es viable y comparar antes/después en los cuatro zooms. El resto de
la auditoría no autoriza cambios de simulación, generación automática de edificios ni promoción de
assets. No se añadieron dependencias ni se tocaron capturas doradas.
