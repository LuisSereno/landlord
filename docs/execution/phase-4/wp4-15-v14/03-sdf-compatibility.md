# WP4.15-V.14.03 — SDF, formas y efectos gráficos

**Fecha:** 2026-12-12  
**Estado:** `PASS`  
**HEAD de entrada:** `d44c360`  
**Build final:** Phaser 4.3.0 con SDF por defecto, sin overrides.

## Ámbito revisado

El código de gameplay usa `Graphics` para suelo, vías/parcelas, límites de selección, colocación,
huellas de obra, placas y marcas de fachada. El renderer de Phaser 4.3 documenta que
`render.sdfShapes` (por defecto `true` en WebGL) dibuja círculos, elipses, arcos, rectángulos con
esquinas redondeadas, líneas y trazos de paths con SDF. Phaser permite volver a la teselación
anterior mediante `render.sdfShapes: false`.

Fuentes verificadas: `node_modules/.pnpm/phaser@4.3.0/node_modules/phaser/src/core/typedefs/RenderConfig.js`,
`src/core/Config.js` y `src/gameobjects/graphics/Graphics.js`, además de la [API oficial del config
de Phaser](https://phaser.io/oss/docs/api-documentation/class/core-config) y las [notas del release
4.3.0](https://github.com/phaserjs/phaser/releases/tag/v4.3.0). La nota de release señala que las
uniones de paths con trazo terminan en punta bajo el nuevo render; en el contorno urbano probado se
ven limpias y no requirieron cambio de miter limit.

## Comparación

Se generaron dos builds de comparación del mismo `IsometricSpikeScene`: configuración por defecto y
override temporal `render.sdfShapes: false`. El override se retiró y no está en el código final. En
Chromium headless, seed del inicio predeterminado, distrito cívico de la ciudad de nueve barrios,
Ayuntamiento seleccionado, viewport 1440×900, se compararon zooms 0.5×, 1×, 2× y 2.5×. El script
de cámara existente controla centro y zoom (`?cameraTest=1`).

Con diferencia de canal >12/255, el porcentaje de píxeles distintos entre builds fue:

| Zoom | Píxeles distintos |
|---:|---:|
| 0.5× | 0.10 % |
| 1× | 0.03 % |
| 2× | 0.05 % |
| 2.5× | 0.05 % |

La diferencia es consistente con un suavizado de borde pequeño; no se observó desplazamiento de
líneas, cambio de huella, pérdida de contraste ni artefacto en contorno de selección, señalización,
placas o paneles. Capturas locales no versionadas: `artifacts/v14-sdf-default-zoom-{0.5,1,2,2.5}.png`
y `artifacts/v14-sdf-disabled-zoom-{0.5,1,2,2.5}.png`.

## Resultado y pruebas

- Se mantiene SDF activo por defecto; no se establece override global ni workaround por figura.
- También se buscaron los cambios incompatibles restantes destacados en el release: el cliente no
  usa Matter, `Camera.startFollow`/lerp ni `TweenChain.remove`; la temporalización de esos sistemas no
  interviene en la escena isométrica.
- El código de `IsometricSpikeScene.ts` quedó igual al inicio de esta fase; se verificó con diff.
- `pnpm build` PASS tras restaurar configuración: bundle principal 3,239.61 kB (790.03 kB gzip).
- `pnpm --filter @landlord/web test` PASS: 501; omitidos: 4.
- No se modificaron reglas de simulación, selección ni coordenadas.

## Git y siguiente fase

Se versiona el informe, sin PNG binarios; los paths anteriores son evidencia local de esta sesión.
`firebase-debug.log` queda fuera del commit. Siguiente: V14.04, laboratorio funcional de World3D.
