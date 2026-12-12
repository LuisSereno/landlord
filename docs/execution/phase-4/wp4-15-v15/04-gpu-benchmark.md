# WP4.15-V15.4 — Benchmark gráfico con GPU física

Fecha: 2026-12-12
Estado: **PASS técnico de medición; limitación de una GPU integrada**

## Entorno

- Linux Mint 22.3, Chromium 156.0.8078.4, Playwright headed, viewport y DPR predeterminados del benchmark.
- Intel UHD Graphics (CML GT2), Mesa 25.2.8, OpenGL 4.6. `glxinfo -B` confirma `direct rendering: Yes` y `Accelerated: yes`.
- Chromium WebGL2 informa `ANGLE (Intel, Mesa Intel(R) UHD Graphics (CML GT2), OpenGL 4.6)`. No es SwiftShader ni raster software.
- La escena existente de referencia mantiene la seed `gate1-reference-v1`, 500 agentes y 100 estructuras, junto al mismo Worker. Cada ejecución calentó 5 s y midió 30 s; se hicieron tres ejecuciones consecutivas por configuración.

Se amplió `scripts/browser-benchmark.mjs` para permitir Chromium headed, medir el renderer WebGL, medir RSS/PSS del árbol de procesos Chrome en Linux, y cerrar World3D antes de la tercera medición. La ruta headless sigue siendo la predeterminada. El cambio sólo afecta al harness.

## Resultados

Percentiles de frame time en ms; se informa la mediana de tres ejecuciones. Las métricas se obtuvieron en la misma máquina y workload.

| Configuración | p50 mediano | p95 mediano | p99 mediano | Rango p95 | Heap JS usado (tres muestras) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 2.5D, sin World3D montado | 16,7 | 17,6 | 20,3 | 17,5–75,3 | 181 / 191 / 189 MiB |
| Laboratorio World3D abierto | 16,7 | 20,7 | 22,7 | 17,6–21,4 | 206 / 207 / 208 MiB |
| Tres ciclos World3D y cerrado antes de medir | 16,6 | 20,3 | 22,3 | 17,5–21,8 | 191 / 231 / 231 MiB |

La serie 2.5D tuvo un outlier aislado (p95 75,3 ms; p99 100,7 ms; máximo 602,6 ms; 1.225 frames). Las otras dos corridas de esa serie registraron p95 17,6 y 17,5 ms y 1.801 frames cada una. Se conserva el outlier y se usa la mediana; no se atribuye al renderer sin una reproducción.

World3D aumenta el p95 mediano 3,1 ms (+17,6 %) frente a 2.5D en estas muestras. Después de cerrar el laboratorio, el p95 queda 2,7 ms (+15,3 %) por encima de la mediana 2.5D. El estado cerrado no mostró una divergencia de simulación, error de página ni fallo de save/load; esta comparación no demuestra ausencia de fuga a largo plazo.

El laboratorio informa 7 mallas, 2 luces, 2 draw calls y un render target estimado de 640×360 (900 KiB RGBA8). Esto describe la escena observada; no mide el uso total de VRAM.

### Memoria de proceso en una repetición de 30 s

RSS suma residentes de todos los procesos Chrome descendientes y puede contar páginas compartidas varias veces. PSS prorratea esas páginas y es la cifra más útil de esta lectura.

| Estado al final de la medición | RSS árbol Chrome | PSS árbol Chrome | Heap JS |
| --- | ---: | ---: | ---: |
| Sólo 2.5D | 1.884.160 KiB | 1.083.267 KiB | 189 MiB |
| World3D abierto | 1.915.792 KiB | 1.103.912 KiB | 207 MiB |
| Tres ciclos y World3D cerrado | 1.892.568 KiB | 1.090.191 KiB | 203 MiB |

Las tres lecturas de PSS difieren menos de 21 MiB. En esta muestra, el modo cerrado volvió cerca de la memoria 2.5D y no dejó una subida sostenida evidente. Son lecturas puntuales, no un perfil de VRAM ni una prueba de soak. La GPU disponible es integrada, por lo que la viabilidad en equipos discretos/de menor capacidad permanece abierta.

## Integridad de simulación y errores

- Las nueve corridas registraron cero errores de página y cero divergencias de continuación del Worker.
- Las nueve completaron dos operaciones de save/load sin fallo ni error de operación.
- `projectionLatencyP95` quedó entre 5,7 y 7,9 ms en las series de 30 s.
- World3D continúa siendo una escena de laboratorio aislada; este benchmark no prueba todavía alternancia de vista durante una partida.
- No se aplicaron optimizaciones gráficas: no se observó evidencia suficiente para cambiar resolución, geometría o cadencia.

## Artefactos y comandos

Los JSON por ejecución se conservaron localmente, bajo el directorio ignorado:
`artifacts/qa-playtest/wp4-15-v15/04-gpu/` (`2d-01…03`, `world3d-01…03`, `closed-01…03`, y lecturas PSS de 30 s).

Ejemplo reproducible de cada serie:

```bash
BROWSER_BENCHMARK_HEADFUL=1 BROWSER_BENCHMARK_MS=30000 BROWSER_BENCHMARK_WARMUP_MS=5000 BROWSER_ONLY=chromium node scripts/browser-benchmark.mjs
BROWSER_BENCHMARK_HEADFUL=1 BROWSER_BENCHMARK_MS=30000 BROWSER_BENCHMARK_WARMUP_MS=5000 BROWSER_BENCHMARK_WORLD3D=1 BROWSER_ONLY=chromium node scripts/browser-benchmark.mjs
BROWSER_BENCHMARK_HEADFUL=1 BROWSER_BENCHMARK_MS=30000 BROWSER_BENCHMARK_WARMUP_MS=5000 BROWSER_BENCHMARK_WORLD3D=1 BROWSER_BENCHMARK_WORLD3D_CYCLES=3 BROWSER_BENCHMARK_CLOSE_WORLD3D=1 BROWSER_ONLY=chromium node scripts/browser-benchmark.mjs
```

`pnpm build` y ESLint focalizado en el harness pasan. Build: bundle principal 3.241,14 kB / 790,51 kB gzip, con el aviso existente de chunk >500 kB. No se modificó el render de gameplay ni el bundle por esta subfase.
