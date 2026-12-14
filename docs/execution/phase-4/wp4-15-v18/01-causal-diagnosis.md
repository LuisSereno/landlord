# WP4.15-V18.1 — diagnóstico causal de memoria y pausas

**Fecha:** 2026-12-14. **Estado:** DIAGNÓSTICO CERRADO; corrección aún pendiente.

## Método y alcance

Se añadió instrumentación opt-in a `?cameraTest=1` y a `scripts/v16-renderer-soak.mjs`. La instrumentación observa ciclos de vida Phaser, objetos `Texture`, imágenes fuente, wrappers WebGL y el `CanvasPool` global; conserva referencias `WeakRef` y snapshots numéricos. `terrain-paint.ts` registra tiempos por fase en una lista acotada. El modo normal no habilita estas métricas.

La corrida larga alternó 2.5D y el piloto World3D durante 30,67 min, cada 30 s, en Chromium headed 156, viewport 1280×900, DPR 1, Intel UHD/Mesa, ciudad de nueve barrios. Registró 60 cambios, cero errores de página y cero solicitudes fallidas. No hubo cambios de distrito ni guardado/restauración. Los intervalos capturados permanecen en velocidad 1×. El campo `speedsObserved` del JSON original indica `[1,4]` por un valor codificado en el arnés; las muestras de cada intervalo registran 1×. Se corrigió el arnés para que futuras corridas enumeren las velocidades realmente observadas; no se reescribió el JSON original.

Evidencia local ignorada por Git:

- `artifacts/qa-playtest/wp4-15-v18/05-long-cycle/alternating-60m-soak.json` — corrida de 30,67 min, 60 cambios, PSS y lifecycle.
- `artifacts/qa-playtest/wp4-15-v18/06-canvas-pool/alternating-60m-soak.json` — inspección corta de pool y reutilización de canvases.
- `artifacts/qa-playtest/wp4-15-v18/02-attribution/alternating-60m-soak.json` y `03-texture-attribution/alternating-60m-soak.json` — perfiles CPU y fuentes de textura.
- `artifacts/qa-playtest/wp4-15-v18/04-ground-phases/alternating-60m-soak.json` — tiempos detallados del pintado de suelo.

## Memoria y ciclo de vida

La PSS del proceso renderer parte de 93 MiB antes del juego, alcanza 927 MiB al minuto 1 y 1.293 MiB al minuto 5. Desde el calentamiento fluctúa mayormente entre 1.267 y 1.378 MiB hasta el minuto 30; la última muestra, tras volver a 2.5D, es 1.407 MiB. La PSS agregada del árbol Chromium fue 1.633 MiB al minuto 5, 1.704 MiB al minuto 30 y 1.803 MiB en la última muestra. Esta corrida muestra una meseta alta tras el aumento inicial, sin una pendiente monotónica durante los siguientes 25 minutos. No demuestra el comportamiento de otros escenarios, dispositivos o sesiones.

En los 30 retornos a 2.5D, después de GC explícita, no queda vivo ningún `Phaser.Game` destruido, objeto de textura ni wrapper GL observado; sólo permanece un contexto WebGL activo y conectado. La excepción son referencias débiles a elementos canvas del `CanvasPool` global de Phaser. En la comprobación específica del pool, su inventario llegó a 229 elementos; los canvases libres quedaron en 1×1 y se reutilizaron en montajes posteriores. Esto explica los nodos `HTMLCanvasElement` que siguen vivos, no muestra una acumulación ilimitada de instancias de juego.

La vista 2.5D activa utiliza unas 88 superficies canvas de textura, con aproximadamente 99,9 MB de backing store estimado por dimensiones × 4 bytes. Es una estimación de píxeles, no una medida directa de memoria física de GPU. La PSS del proceso GPU ronda 106–109 MiB en la corrida larga; no se midió VRAM.

**Conclusión de V18.1:** el ensayo no reproduce una retención creciente de objetos Phaser después de GC; observa un calentamiento grande y una meseta de PSS todavía alta, parcialmente acompañada por superficies canvas activas y un pool global reutilizable. Hace falta un presupuesto aceptable y una segunda medición representativa antes de cerrar estabilidad. No se declara “sin fugas” en general.

## Causa de las pausas de retorno

La vista 2.5D tarda entre 1,8 y 2,07 s en los cambios medidos; la mediana de la corrida larga es 1,87 s. Se registraron 204 long tasks con timestamp; 30 superan 1 s, ninguna supera 1,5 s y el máximo es 1.366 ms. Las pausas largas se alinean con los retornos a 2.5D. El primer intervalo contiene otras cinco duraciones sin timestamp fiable, incluida una de 1.538 ms; el arnés no permite atribuirla a un retorno de vista.

El perfil CPU localiza la mayor parte del bloqueo en el repintado del terreno. La fase `dress()` recorre 3.856 celdas no asfaltadas de un mapa de 4.096 celdas y consume entre 1,17 y 1,35 s; el pintado completo tarda entre 1,20 y 1,39 s. Las otras fases suman menos de 50 ms en estas muestras. En perfiles adicionales aparecen llamadas Canvas `fill` dentro de `dress()` y la subida de texturas WebGL (`texImage2D`) después del pintado. La medida causal es que el trabajo de dibujo del terreno bloquea el retorno; aún no se ha probado qué optimización conserva mejor la imagen.

**Conclusión de V18.1:** la pausa tiene causa de código localizada y reproducible en `dress()`; no se debe atribuir a GC ni a una fuga de Phaser. V18.2 puede optimizar esa fase, pero debe preservar determinismo y demostrar paridad visual antes/después. No se cambió la apariencia ni las reglas del render en este paquete.

## Límites y estado relacionado

- Una corrida larga, una configuración de nueve barrios y una máquina; la PSS no mide VRAM.
- La GC fue explícita en los checkpoints de lifecycle; no equivale a comportamiento espontáneo de memoria en todos los dispositivos.
- V18.1 no valida recuperación por pérdida de contexto, ni sustituye una revisión visual humana.
- V17.3 sigue bloqueando Gate C con seis errores del guard. La confirmación previa del responsable no aporta en el repositorio términos comerciales y de redistribución específicos para cada conjunto.
- V17.1 sigue mostrando 3/36 resultados competitivos favorables al jugador; no se ejecutó una nueva matriz ni se modificó economía.
- V17.5 mantiene pendiente la aceptación visual humana V.d.

La instrumentación se validó con `pnpm --filter @landlord/web typecheck`, ESLint focalizado, `node --check scripts/v16-renderer-soak.mjs` y `pnpm build`, todos PASS. El build conserva la advertencia existente de chunk principal superior a 500 kB. No se ejecutó una suite nueva para este documento.
