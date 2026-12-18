# WP4.15-V17.5 — paquete de aceptación visual V.d

**Fecha:** 2026-12-14. **Estado:** PARTIAL; valoración humana PENDING.

## Inventario real disponible

Se revisaron las capturas del runtime bajo `artifacts/qa-playtest/wp4-15-v16/05-acceptance/` y el acta V16.5. Son capturas locales ignoradas por Git, procedentes de UI real y sin proyección inyectada. El HEAD V17 no ha cambiado el render ni el gameplay; aun así, deben recapturarse tras cualquier corrección visual.

| Escena requerida | Evidencia actual | Estado |
|---|---|---|
| 1 Ciudad completa | El minimapa indica nueve barrios, sin panorámica de la ciudad | FALTA |
| 2 Centro cívico | Ninguna captura adecuada | FALTA |
| 3 Plaza o espacio central | Ninguna | FALTA |
| 4 Barrio residencial | `remote-construction.jpg` muestra obra aislada | PARCIAL |
| 5 Zona industrial | `two-parcel-cement-production.jpg` muestra la planta aislada | PARCIAL |
| 6 Parques y vegetación | Ninguna vista contextual | FALTA |
| 7 Equipamientos municipales | Ninguna vista contextual | FALTA |
| 8 Suelo público | Ninguna | FALTA |
| 9 Parcelas comprables | `pilot-2-5d.png` es vista inicial; no acredita oferta clara | PARCIAL |
| 10 Parcela seleccionada | Par pausado V17 con inspector de la misma parcela en ambos modos | DISPONIBLE, juicio humano pendiente |
| 11 Compra de solar | Reporte E2E confirma comando, sin pareja antes/después | PARCIAL |
| 12 Construcción multiparcela | Planta real de dos solares | DISPONIBLE |
| 13 Cuadrilla en traslado | `crew-in-transit-ui.jpg` con ETA | DISPONIBLE |
| 14 Cuadrilla trabajando | `remote-work-save-load.jpg` y reporte; presencia visual poco clara | PARCIAL |
| 15 Planta industrial operativa | `two-parcel-cement-production.jpg` y reporte de ciclo | DISPONIBLE |
| 16 Vista diurna | `pilot-2-5d.png` | DISPONIBLE, escena inicial |
| 17 Vista nocturna | No hay pareja actual comparable | FALTA |
| 18 HUD de gestión | Capturas del piloto y Cartera | DISPONIBLE, juicio humano pendiente |
| 19 Pantalla de fin de campaña | Ninguna captura UI | FALTA |
| 20 Barrio piloto 2.5D | `pilot-2-5d.png` | DISPONIBLE |
| 21 Mismo barrio World3D | `artifacts/qa-playtest/wp4-15-v17/04-world3d/paused-pair-{2-5d,world3d}.png`: seed 1, tick 2846, mismo distrito e ID seleccionado | DISPONIBLE para comparación, juicio humano pendiente |

## Observación técnica

La captura 2.5D del piloto muestra terreno inicial muy poco poblado; sirve para comprobar que la vista arranca, pero no para juzgar densidad urbana, parques o edificios cívicos. La captura World3D muestra geometría proxy y el encabezado avisa de ello; tampoco demuestra una calidad artística equiparable a 2.5D. El par V17 conserva seed, tick, proyección y ficha de parcela; las cámaras de ambos renderers no son geométricamente idénticas. El HUD y el selector de vista son legibles a 1280×900 en esas imágenes. No se diagnostica clipping, sprite ausente ni overlay incorrecto con estas capturas; no hay causa objetiva para cambiar el estilo o el renderer.

## Checklist para revisión humana

Responsable: __________  Fecha: __________  Decisión: **PENDING** (`APROBAR` / `RECHAZAR` / `NO APLICA`). Registrar por criterio defecto y prioridad.

| Criterio | Evidencia necesaria | Estado humano |
|---|---|---|
| Calidad de ciudad y coherencia urbana | Panorámica, centro, residencial, industrial, parque y suelo público | PENDING |
| Legibilidad, contraste, selección y overlays | Día/noche, zoom, parcela comprable y seleccionada | PENDING |
| Interfaz y operación | HUD, compra, construcción, cuadrillas, producción, fin de campaña | PENDING |
| Animaciones y personajes | Cuadrilla en traslado/trabajo, vehículos y estados | PENDING |
| Competitividad percibida | Campaña jugada por persona, con estrategia explícita | PENDING |
| Utilidad de World3D e inversión futura | Par 2.5D/World3D en mismo tick, cámara y entidad | PENDING |

Los automatismos prueban comportamiento en su alcance. No se aprueba estética, facilidad de uso, interés competitivo ni inversión futura en 3D en nombre del responsable. Falta un paquete de capturas reproducibles con seed, distrito, zoom, tick y estado para las escenas ausentes.

## Actualización V18.4 — capturas de partida real (2026-12-14)

`scripts/wp08-urban-street-capture.mjs` se adaptó al menú de inicio vigente y guardó, en evidencia local ignorada, ocho capturas de Centro Cívico, Barrio del Umbral, Mercado del Norte y Ensanche Ferroviario Oeste a zoom 1×/0,5×: `artifacts/qa-playtest/wp4-15-v18/10-visual-acceptance/`. El manifiesto registra bundle, seed 1, distrito, cámara, tick 9.990, estado pausado, censo y hash de cada PNG. Cero errores de página. El encuadre cívico a 0,5× muestra cuatro edificios reales, incluido Ayuntamiento, y elementos de calle; es una vista contextual de distrito, no panorámica de los nueve barrios. Las escenas residencial, comercial e industrial muestran su estado real temprano, que aún es poco denso.

Un segundo par día/noche del Centro Cívico a 0,5×, mismo tick 10.014 y cámara, está en `artifacts/qa-playtest/wp4-15-v18/11-civic-night-pair/`. Las imágenes muestran las cuatro fachadas; el censo de esa segunda corrida comunicó cero edificios en cuadro pese a tener cuatro sprites y verlos en el PNG. Por tanto el par sirve para juicio visual, pero su contador espacial no se usa como prueba técnica de cobertura; el manifiesto conserva `runError` y la discrepancia. El primer intento del arnés falló por esperar arranque automático y el siguiente por una etiqueta de Worker obsoleta; ambos se corrigieron sin modificar el juego.

La inspección técnica de los PNG no observa cortes, fachadas ausentes en la imagen ni pérdida de HUD; el par nocturno conserva la lectura de controles. El estado temprano aparece visualmente poco denso en los cuatro barrios, observación de calidad de juego que este cambio de rendimiento no aborda. El inventario mejora para centro cívico, contexto residencial/industrial, vegetación, suelo público y día/noche. Siguen sin captura suficiente una panorámica de los nueve barrios, parque/plaza dedicados y pantalla de fin de campaña. Compra, obra, cuadrilla y producción conservan las capturas V16/V17 inventariadas arriba. La revisión estética y de experiencia del responsable continúa **PENDING**; estas imágenes no son una aprobación humana ni justifican promover World3D.
