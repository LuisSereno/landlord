# WP4.15-V15.6D — Rendimiento y gate de doble representación

Fecha: 2026-12-13
Estado: **CONDITIONAL — alternancia funcional; se conserva World3D como piloto experimental**

## Build y entorno

- `pnpm build`: PASS. Bundle principal 3.242,99 kB (791,05 kB gzip); el chunk diferido del piloto
  8,96 kB (3,57 kB gzip). Se mantiene el aviso preexistente de chunk principal >500 kB.
- Chromium headed, 1280×900, Intel UHD Graphics CML GT2, Mesa 25.2.8. `WEBGL_debug_renderer_info`
  informa `ANGLE (Intel, Mesa Intel(R) UHD Graphics (CML GT2), OpenGL 4.6)`; renderizado acelerado
  disponible según `glxinfo -B`.
- La escena contiene 3.891 mallas proxy y 2 draw calls.

## Frame time, una muestra de cuatro segundos por vista

| Vista | Frames | p50 | p95 | p99 | Máximo |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2.5D | 219 | 16,7 ms | 33,2 ms | 50,0 ms | 116,6 ms |
| World3D | 241 | 16,7 ms | 16,8 ms | 16,8 ms | 16,8 ms |

La muestra no es un benchmark de release: es corta, se hizo en una sola seed y no representa el
peor tamaño de barrio. En esta ejecución World3D tuvo menor p95 que 2.5D; 2.5D tuvo un outlier de
116,6 ms. En otras repeticiones del mismo smoke los percentiles 2.5D cambiaron, por lo que la
diferencia no justifica optimizar ni declarar ventaja de rendimiento.

## Memoria, ciclos y latencia de cambio

Lecturas de `performance.memory.usedJSHeapSize` en el mismo smoke:

| Punto | Heap JS |
| --- | ---: |
| 2.5D inicial | 158,6 MB |
| World3D activo | 249,1 MB |
| 2.5D tras diez ciclos | 117,8 MB |
| Tras GC forzado en pausa | 182,1 MB |
| Tras 10 s de pausa/inactividad | 227,5 MB |

El heap varía de forma sensible entre muestras; la lectura es del proceso JS del navegador, no RSS,
PSS ni VRAM. Diez ciclos no dejaron dos canvases montados a la vez. Aun con el GC forzado, el heap
no regresó de forma consistente a la lectura inicial; no se atribuye todavía a fuga ni a retención
de mallas. Se requiere perfil de memoria por más tiempo y separación por renderer antes de afirmar
que el lifecycle queda libre de retención.

Los 23 cambios medidos en esta corrida tardaron entre 0,13 y 1,95 s desde el click hasta que el
canvas destino estuvo disponible. El primer acceso incluye carga diferida y las lecturas contienen
outliers; no son percentiles estables. El estado Worker siguió en pausa con la proyección JSON
idéntica durante ambos cambios; tras reanudar, el tick avanzó.

## Integridad y fallback

- Smoke `PASS`: compra compartida, selección real de parcela y edificio, diez ciclos, pausa,
  reanudación, guardado/restauración y modo 2.5D predeterminado después de cargar.
- Renderer inactivo desmontado en cada ciclo; cero errores de página y solicitudes fallidas.
- Fallback WebGL no disponible probado en contexto Chromium aparte: la partida permaneció en 2.5D.
- Context loss después de haber creado World3D, VRAM, RSS/PSS y benchmark de barrio a largo plazo:
  no medidos en esta subfase.
- No se modificó simulación ni se guardó preferencia 3D en snapshot.

Informe local (ignorado por Git):
`artifacts/qa-playtest/wp4-15-v15/06-pilot/world3d-district-smoke.json`, SHA-256
`f362b142c165f49771d48c10e0a8ad643f00fedc5fb987eb921d8f2d5a0e6b75`.
Capturas comparables: `district-2-5d.png` y `world3d-district.png` en el mismo directorio.

## Decisión

V15.6 pasa la prueba funcional del piloto y queda **CONDITIONAL** como gate de representación. La
vista 2.5D sigue predeterminada. World3D continúa optativo y con geometría proxy. La muestra headed
no prueba retención/ciclo de vida a largo plazo, pérdida de contexto recuperada, fidelidad artística
ni escalado a otros barrios. Mantener el recurso con licencia `not_stated` fuera de distribución;
este piloto no añade ni promociona recursos artísticos.
