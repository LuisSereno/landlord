# WP4.15-V.14.08 — Iluminación y ambiente

**Fecha:** 2026-12-12  
**Estado:** `BLOCKED` para una mejora gráfica nueva; comparación de ambiente completada  
**HEAD de entrada:** `097bf2b`

## Revisión del sistema actual

`IsometricSpikeScene.setVisualMood()` cambia color de fondo, repinta el terreno y vuelve a resolver
los sprites de edificios para el mood elegido. El render no añade luces por frame ni hay una capa de
iluminación dinámica de gameplay que justifique sustituir. El catálogo conserva perfiles
`day_civic`, `day_industrial` y las variantes nocturnas; la política de V.j asigna los grades según
recorte medido, no por una regla uniforme. No se modificó el pipeline de assets ni el contrato del
selector.

## Evidencia

Se inició una partida reproducible de nueve distritos en Chromium headless, se seleccionó el Centro
Cívico y se capturó el mismo encuadre durante el cambio de Día a Noche. Capturas locales:
`artifacts/v14-lighting-9district-day.png` y `artifacts/v14-lighting-9district-night.png`. No hubo
errores de página y la caja permaneció en 12 000 u. En el recorte de mapa de 1 035×740 px, el 97,57 %
de los píxeles cambió más de 5/255; la luminancia mediana pasó de 86,39 a 33,34. El cambio ambiental
se aprecia claramente y el contorno seleccionado continúa visible.

La captura de esta partida muestra un equipamiento municipal sin sprite de edificio en el encuadre,
por lo que no se usa para juzgar la legibilidad nocturna de una fachada. La referencia
`docs/art/golden/vn-facilities/night-town_hall.png` sí muestra el Ayuntamiento con ventanas y
rótulo reconocibles, pero no comparte seed, cámara y build con la captura diurna 4.3. No es una
comparación controlada para justificar una alteración de grade, sombras o luces. La evidencia de
V14.02 `artifacts/v14-430-town-hall-selected.png` muestra el asset y fachada diurnos.

## Decisión y bloqueo

No se introducen luces puntuales, sombras adicionales, glow ni coste por fotograma sin un defecto
de fachada demostrado en una pareja reproducible día/noche del mismo asset. Los datos no prueban una
carencia concreta de la iluminación actual; la captura nocturna no comparable deja incompleto el
criterio obligatorio de V14.08. Esta fase queda bloqueada para cambios de render, no para el resto del
plan.

Para levantarla: capturar el mismo edificio cargado en Phaser 4.3, misma seed/cámara/zoom, día y
noche, confirmar que el sprite está visible en ambas, comparar contraste de fachada/ventanas y sólo
entonces implementar y medir una corrección localizada. Se continúa con V14.09, que puede revisar
vida urbana independientemente. `firebase-debug.log` queda fuera del commit.
