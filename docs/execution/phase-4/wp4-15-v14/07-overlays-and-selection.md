# WP4.15-V.14.07 — Grosor estable del contorno seleccionado

**Fecha:** 2026-12-12  
**Estado:** `PASS` para selección espacial  
**HEAD de entrada:** `6108308`

## Cambio

El hallazgo de V14.06 se reprodujo: los trazos de selección se dibujaban con ancho fijo en unidades
del mundo. Un ancho de 6 se veía muy delgado a 0,5× y desproporcionado a 2,5×. Se añadió la función
pura `selectionStrokeWidth(screenPixels, zoom)` y los contornos de parcela, frente vial, huella de
edificio/obra, equipamiento y espacio público usan ahora un ancho inversamente proporcional al zoom.
El color, relleno, celdas, orden de dibujo y entidad seleccionada no cambian. El overlay se repinta
al cambiar la cámara con rueda y en el hook de cámara QA.

## Comparación visual controlada

En Chromium headless, viewport 1440×900, partida nueva determinista, parcela residencial seleccionada
en celda `(1,8)` y misma cámara se capturaron los cuatro zooms con los anchos anteriores y con los
nuevos. El HUD y panel permanecieron visibles para conservar contexto.

| Zoom | Antes | Después |
|---:|---|---|
| 0,5× | `artifacts/v14-overlay-before-0.5.png` | `artifacts/v14-overlay-after-0.5.png` |
| 1× | `artifacts/v14-overlay-before-1.png` | `artifacts/v14-overlay-after-1.png` |
| 2× | `artifacts/v14-overlay-before-2.png` | `artifacts/v14-overlay-after-2.png` |
| 2,5× | `artifacts/v14-overlay-before-2.5.png` | `artifacts/v14-overlay-after-2.5.png` |

Revisión manual de las ocho capturas: el borde conserva un peso aproximadamente constante; a 0,5×
ya se distingue con claridad y a 2,5× deja de dominar el lote. El frente permanece ligeramente más
fuerte que el perímetro. No se desplazó la selección ni la geometría, y no apareció trazo sobre una
parcela vecina.

## Pruebas

- `pnpm exec vitest run --config vitest.config.ts apps/web/src/isometric/selection-stroke.test.ts apps/web/src/isometric/coordinates.test.ts apps/web/src/isometric/parcel-geometry.test.ts apps/web/src/isometric/gameplay-visual-adapter.test.ts`: 60 pruebas PASS. Los cuatro zooms verifican por test que `anchoMundo × zoom = anchoCanvas`.
- `pnpm typecheck`: PASS.
- `pnpm build`: PASS; bundle principal 3,248.80 kB / 792.53 kB gzip. Sigue el aviso >500 kB.
- ESLint focalizado sobre helper, test y escena: PASS.
- `pnpm smoke:world3d-building`: PASS; el visor, selección de Ayuntamiento, ciclo de vida y picking del mapa siguen funcionando; caja idéntica (12 000 u.), cero errores de página.
- `git diff --check`: PASS.

El test aritmético y las capturas verifican el canal visual; no se ejecutó el test completo de 501
pruebas web en esta fase. El repintado sucede sólo en eventos de zoom, no cada frame. Su coste se
medirá junto con el render en V14.10.

## Git

El cambio queda en su propio commit de V14.07. `firebase-debug.log` permanece fuera del commit.
Siguiente: V14.08, revisar la evidencia ambiental sin reabrir el grade SDF ya aceptado.
