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
