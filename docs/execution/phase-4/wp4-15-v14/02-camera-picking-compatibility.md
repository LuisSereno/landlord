# WP4.15-V.14.02 — Compatibilidad de cámara, picking y capas

**Fecha:** 2026-12-12  
**Estado:** `BLOCKED / PARCIAL`; cámara, selección de parcela/edificio y cambio de distritos pasan; picking de agentes/espacios públicos y límites de cámara no quedaron verificados.  
**HEAD de entrada:** `b1d9fcf`  
**Build probado:** preview recién generado con Phaser 4.3.0, `?cameraTest=1`, Chromium headless, viewport 1440×900.

## Verificación runtime

- Ciudad de nueve barrios: se cambió al centro cívico, al distrito residencial y al industrial. Proyecciones observadas: `district_00000005`, `district_00000004`, `district_00000007`; el canvas siguió activo y la consola no reportó excepciones de página.
- Ayuntamiento: tras esperar `assetsReady`, se centró su huella, se hizo click sobre el sprite y el inspector mostró «Ayuntamiento», «Centro Cívico», suelo municipal, operador, servicio y acceso vial. La selección de un edificio municipal no cayó en una parcela vecina.
- Parcela: el centro de la celda `(12,12)` produjo selección `(12,12)` con el zoom aumentado a 1.5×.
- Rueda: 1×→1.5× conservó el punto bajo el cursor; desplazamiento medido en coordenadas de mundo: `Δx=0.333`, `Δy=0.321`.
- Pan con botón derecho: un arrastre de 80×40 px a 1.5× produjo `Δscroll=(-53.409, -26.739)`; la cámara respondió en ambos ejes.
- Las cuatro escalas 0.5×, 1×, 2× y 2.5× se capturaron desde el preview 4.3.0 en `artifacts/v14-430-zoom-{0.5,1,2,2.5}.png`. La captura 2.5× conserva el contorno de selección sobre la parcela y el inspector DOM superpuesto.
- Capturas adicionales: `v14-430-civic.png`, `v14-430-residential.png`, `v14-430-industrial.png`, `v14-430-night.png`, `v14-430-selected.png` y `v14-430-town-hall-selected.png` bajo `artifacts/`.
- Errores de página: 0.

## Pruebas

`pnpm exec vitest run --config vitest.config.ts apps/web/src/isometric/coordinates.test.ts apps/web/src/isometric/parcel-geometry.test.ts apps/web/src/isometric/gameplay-visual-adapter.test.ts` — **3 archivos, 55 tests PASS**.

No se reprodujo regresión atribuible a Phaser 4.3 en zoom, transformación, celda/huella, cambio de distrito o ruta de inspector. No se alteraron coordenadas del dominio. El entorno de prueba tuvo agentes en proyección, pero la fase no llegó a verificar su selección ni la selección de espacios públicos; esos criterios permanecen abiertos junto con los límites de cámara.

## Límite de comparación

Corrección a V14.00: `v14-baseline-zoom-*` y las primeras capturas desde el puerto 5173 provinieron de un servidor Vite ya existente cuyo commit no se pudo verificar. No son una comparación 4.2.1 certificada y no deben usarse como golden. Las capturas de esta acta sí provienen del `dist/` fresco de Phaser 4.3.0. No se encontró un fallo que justificara cambio de código; por ello no se añade un workaround de cámara.

## Git y siguiente fase

La fase sólo añade evidencia y corrige la trazabilidad de la baseline en la documentación. Se conserva `firebase-debug.log` fuera del commit. Siguiente: V14.03, revisar formas y SDF sin desactivarlo globalmente; las verificaciones de picking pendientes deben reintentarse antes del gate final.
