# V14.10 — Rendimiento gráfico y memoria

**Estado: BLOCKED para decisión de rendimiento en hardware objetivo; mediciones headless reproducibles.**

## Entorno y método

Se amplió el benchmark existente con `BROWSER_BENCHMARK_WORLD3D=1` para montar el laboratorio junto
a la misma fixture Phaser/Worker (500 agentes, 100 estructuras). Sin la variable, la fixture no
cambia. `BROWSER_BENCHMARK_WORLD3D_CYCLES=3` añade tres aperturas/cierres y recoge métricas/lifecycle.
No modifica gameplay ni estado de simulación.

Se hicieron tres mediciones por modo en Chromium headless `156.0.8078.4`, Linux, 60 s de medición y
5 s de warmup, `BROWSER_ONLY=chromium`, seed 1. Los datos completos JSON quedaron en `/tmp` y no se
versionan:

```text
/tmp/v14-10-phaser430-off-{1,2,3}.json
/tmp/v14-10-phaser430-world3d-on-{1,2,3}.json
```

| Configuración | p50 mediano | p95 mediano | p99 mediano | Heap usado/total | Long tasks | Errores página |
|---|---:|---:|---:|---:|---:|---:|
| Phaser 4.3, World3D apagado | 32,8 ms | 40,0 ms | 45,0 ms | 199/254 MB | 14–18; p95 324–346 ms | 0 |
| Phaser 4.3, World3D activado | 61,8 ms | 70,3 ms | 79,0 ms | 212/286 MB | 820–971; p95 67–68 ms | 0 |

Cada fila representa las medianas de tres ejecuciones para percentiles y heap; el intervalo se
conserva para long tasks. El benchmark mantuvo cero divergencias de continuación y cero fallos de
save/load en las seis ejecuciones. Las métricas `projectionLatencyP95` fueron 39,6–41,2 ms apagado
y 69,3–71,8 ms activado. El World3D observado reporta 7 mallas, 2 luces, 2 draw calls y target
640×360 (900 KiB RGBA8 estimados).

## Comparación histórica y diagnóstico

La medición V14.00 de Phaser 4.2.1 fue una sola ejecución: frame p50/p95/p99 30,5/36,4/40,2 ms,
188/254 MB de heap y 14 long tasks. La mediana 4.3 sin World3D queda +9,9 % en p95 frente a ese
valor; está dentro del objetivo nominal de +10 %, por sólo 0,1 puntos porcentuales. No hay tres
mediciones conservadas de 4.2.1, así que esta comparación no certifica equivalencia estadística.

World3D junto a la fixture 2.5D se asocia a +75,8 % de p95 frente al modo 4.3 apagado y +13 MB de
heap usado. Chromium expone `WebKit WebGL`, no identifica una GPU de hardware y corre headless. El
resultado demuestra un coste relevante de esta combinación en este renderer, no el coste en una GPU
representativa ni una separación confiable entre CPU/GPU. El benchmark no mide llamadas de dibujo
del mapa 2.5D; las 2 draw calls observadas pertenecen a la escena World3D.

## Ciclo de vida y decisión

Tres ciclos de montaje/cierre con el modo World3D medido reportaron heap JS de 157 MB en cada
apertura y cierre; los smoke existentes verifican conteos balanceados de creación/destrucción. No se
observa crecimiento monotónico en esta muestra. Typecheck y build pasan; build: 3.248,89 kB / 792,95
kB gzip, aviso de chunk >500 kB. ESLint focalizado pasa para el benchmark.

**No se aplica optimización gráfica**: bajar resolución o cadencia puede degradar legibilidad y el
entorno no ofrece una GPU representativa para validar la mejora. World3D permanece optativo, QA-only
y montado bajo demanda. La promoción requiere repetir esta matriz en hardware gráfico objetivo; la
línea base sin World3D queda cerca del umbral de +10 % y merece seguimiento.

## Comandos

```text
pnpm typecheck
pnpm build
pnpm exec eslint apps/web/src/BenchmarkApp.tsx scripts/browser-benchmark.mjs
BROWSER_BENCHMARK_MS=60000 BROWSER_BENCHMARK_WARMUP_MS=5000 BROWSER_ONLY=chromium node scripts/browser-benchmark.mjs
BROWSER_BENCHMARK_MS=60000 BROWSER_BENCHMARK_WARMUP_MS=5000 BROWSER_BENCHMARK_WORLD3D=1 BROWSER_ONLY=chromium node scripts/browser-benchmark.mjs
BROWSER_BENCHMARK_MS=2000 BROWSER_BENCHMARK_WARMUP_MS=1000 BROWSER_BENCHMARK_WORLD3D=1 BROWSER_BENCHMARK_WORLD3D_CYCLES=3 BROWSER_ONLY=chromium node scripts/browser-benchmark.mjs
```

`firebase-debug.log` queda fuera del commit. Siguiente: V14.11, inventariar y corregir lint por grupos
pequeños.
