# WP4.15-V18.2 — retorno a 2.5D y velocidad real

**Fecha:** 2026-12-14. **Estado:** corrección técnica PASS en el escenario medido; límites de memoria y aceptación separados.

## Cambio acotado

En un montaje nuevo de 2.5D, `syncGameplayVisual()` recibía la misma geometría de barrio que el montaje anterior y ejecutaba de nuevo las 3.856 celdas no asfaltadas de `dress()`. Se conserva una sola imagen RGBA del suelo de gameplay (4.096 × 2.048 × 4 bytes = 32 MiB). La clave incluye dimensiones, geometría, superficies, vialidad, mobiliario/árboles del plan, estado de día/noche, dirección visual, grid y modo de bordillo. Un cambio de cualquiera de esos datos fuerza un pintado nuevo y sustituye la imagen anterior. El Visual Slice y los repintados dentro de una escena siguen el camino existente. No cambian distribución urbana, reglas de simulación, World3D ni render predeterminado.

El parámetro QA `?cameraTest=1&groundCache=0` desactiva la reutilización en el mismo bundle. El arnés registra SHA-256 de todos los píxeles de la CanvasTexture, aciertos, duración de pintado, cambio de vista, velocidad solicitada, tick y PSS. Los hashes comparan montajes frescos de Phaser; repintar dos veces el mismo contexto no es un sustituto válido porque el pintor conserva estado Canvas entre llamadas.

## Resultado medido

Chromium headed 156, 1280 × 900, DPR 1, ciudad de nueve barrios y seed 1; sin cambio de distrito, guardado ni restauración. La referencia y el primer ensayo 1× con caché usaron el mismo bundle; las repeticiones finales 1×/4× usaron el build tras acotar la reutilización al primer pintado de escena. En cada retorno se comprobó el hash `3acc8c942a66035e6e961e05cc20cb09533bf7380e2d614ebfdaf19dd80864ab`, idéntico al primer montaje y a la rama sin caché.

| Ensayo | Velocidad | Retornos medidos | Mediana retorno | Mediana pintado | Caché | Errores página/red |
|---|---:|---:|---:|---:|---|---:|
| Referencia, caché desactivada | 1× | 3 | 3.033 ms | 1.676 ms | 0 aciertos | 0/0 |
| Reutilización | 1× | 3 | 1.123 ms | 6,9 ms | 3/3 aciertos | 0/0 |
| Reutilización, código final | 1× | 3 | 1.221 ms | 7,8 ms | 3/3 aciertos | 0/0 |
| Reutilización, código final | 4× | 4 | 1.254 ms | 6,85 ms | 4/4 aciertos | 0/0 |

La comparación con el código final a 1× reduce la mediana de retorno 1.812 ms (59,7 %) en estas corridas cortas. El coste restante incluye montaje de escena, activos y subida de textura; no se fija umbral arbitrario de FPS. El recorrido a 4× completó diez cambios en cinco minutos. El control mostró `Velocidad solicitada 1×` o `4×` respectivamente en todas las muestras y el tick llegó a 2.802 en 135 s a 1× y a 25.116 en 311 s a 4×; el metadato `speedsObserved` procede ya de la velocidad realmente solicitada, no de una lista codificada.

**Memoria:** la PSS agregada del árbol Chromium al segundo 120 fue 1.589 MiB sin caché y 1.641 MiB con caché a 1×. No son corridas suficientemente largas ni emparejadas para atribuir esos 52 MiB a la imagen de 32 MiB. A 4×, la PSS agregada pasó de 1.253 MiB al minuto 1 a 1.785 MiB en el cierre de cinco minutos; el renderer principal llegó a 1.332 MiB. Es calentamiento, no prueba de fuga ni de meseta a 4×. La corrida V18.1 de 30,67 minutos sigue siendo la evidencia principal de estabilización de PSS a 1×; no mide VRAM.

Evidencia local ignorada: `artifacts/qa-playtest/wp4-15-v18/{07-v18-2-baseline,08-v18-2-cache-1x,09-v18-2-cache-4x,12-v18-2-final-1x}/alternating-60m-soak.json`, con capturas de inicio/fin. La corrida 1× inicial con caché precedió al ajuste final que limita la lectura de caché al primer pintado de una escena; el código final se volvió a medir a 1× y 4×.

## Comprobaciones y límite

- 64 pruebas existentes de `terrain-paint`, `ground` y `gameplay-visual-adapter`: PASS.
- Typecheck web, ESLint focalizado, `node --check`, `git diff --check` y build: PASS. El build conserva la advertencia existente de chunk principal >500 kB.
- Referencias runtime 1.902/1.902, presupuesto binario 2.081 archivos/175 excepciones y arquitectura: PASS.
- `pnpm art:licenses:check`: FAIL esperado en los mismos seis puntos de tres conjuntos públicos; la autorización verbal del responsable para trabajo interno no acredita distribución pública.

El ensayo no cubre invalidaciones repetidas por obras/distritos/día-noche bajo carga, VRAM ni una sesión larga a 4×. La paridad exacta verificada corresponde al suelo de un barrio estable en estos montajes; las capturas de contexto urbano y la aprobación visual humana se tratan en el gate final.
