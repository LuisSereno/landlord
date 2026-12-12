# FASE 12 — Playtest automatizado de una partida real

**Fecha:** 2026-12-12
**Estado:** PASS en el escenario ejecutado; aceptación humana visual pendiente.
**HEAD de entrada:** `d528c620` (FASE 11).
**Objetivo:** comprobar acciones de jugador en React + SimulationWorker + Phaser y sostener una campaña completa en Chromium.

## Escenario y reproducción

```sh
node scripts/fase12-browser-playtest.mjs
```

El runner inició desde la portada, seed `1`, perfil de un barrio, caja inicial `12.000 u.` y rival expansivo. Seleccionó el solar con clicks sobre el mapa, compró, inició una obra de vivienda, asignó una cuadrilla, terminó y ocupó una plaza. Después compró materiales por el mercado de Finanzas, ensambló los solares desde la UI, construyó una planta de cemento y asignó una cuadrilla. Las sondas `cameraTest` sólo localizaron celdas y leyeron la proyección; las órdenes se enviaron mediante botones y clicks reales.

El escenario también consultó Finanzas y la cartera rival, alternó velocidad, pausó y reanudó desde el HUD, guardó localmente, recargó desde la portada y restauró el snapshot, verificó caja/inventario/edificio y observó suelo público, overlays y una ordenanza. El perfil tiene un solo distrito, por lo que cambiar el distrito observado no aplica.

Al final dejó correr la partida hasta el marcador de **24 meses** a 16×. El proceso tardó 2.635.416 ms (43 min 55 s), desde el tick 22.616 hasta que apareció el marcador en el umbral 864.000; después la simulación siguió avanzando, como permite la UI. La pantalla dictó que el rival superó al jugador. El click «Seguir jugando» cerró el marcador y dejó interactivo el HUD.

## Evidencia y métricas

- 22 capturas de hitos: [`artifacts/fase12-playtest-2026-12-12/`](artifacts/fase12-playtest-2026-12-12/). Incluye la [vivienda ocupada](artifacts/fase12-playtest-2026-12-12/08-9-vivienda-ocupada-con-un-tenant-compatible-desde-la-ui.jpg), la [planta construida](artifacts/fase12-playtest-2026-12-12/10-9a-instalaci-n-productiva-completada-en-la-partida-real.jpg), el [marcador de 24 meses](artifacts/fase12-playtest-2026-12-12/21-20-resultado-visible-tras-completar-la-campa-a-de-24-meses.jpg) y el HUD tras continuar.
- Registro completo [`playtest.json`](artifacts/fase12-playtest-2026-12-12/playtest.json), SHA-256 `3dd4a39b16c28f60355911a9c947888742ace62027e3c24e2406106367a7287a`.
- 77 heartbeats de la campaña. Heap JavaScript observado entre 304 y 386 MB; descendió durante el ensayo y no mostró crecimiento monotónico. Es una muestra de `performance.memory` en Chromium, no un perfil completo de memoria nativa.
- La interacción periódica de abrir y cerrar Cartera tardó 3.221–4.720 ms (mediana 3.749 ms) y pasó 77/77 comprobaciones. Cero `pageerror`, cero solicitudes fallidas después de arrancar Vite, y no apareció `DataCloneError`.
- Al restaurar se conservaron caja (`1.578 u.`), inventario (`cemento 8`, `ladrillo 3`, `acero 0`) e identidad del inmueble. La sesión reanuda automáticamente: el tick pasó de 22.531 a 22.567 antes de pausar el HUD, delta de 36 ticks. El ensayo compara campos de estado y documenta esa reanudación; no afirma igualdad de un snapshot completo en un mismo tick.
- La ocupación se confirmó durante el flujo, pero al cierre la campaña mostró 0 plazas propias ocupadas frente a 6 del rival. La planta de cemento se terminó y la corrida alcanzó el cierre; la captura final de HUD muestra inventario de cemento producido. Esta política y seed terminan en derrota, que se conserva como evidencia jugable.

## Criterio y límites

PASS para el flujo UI elegido, órdenes resueltas, save/load de campos de estado comparados, marcador real de mes 24 y soak de 43 min 55 s. No hubo fallo del navegador ni de comandos en el escenario. La revisión de capturas fue automatizada aquí; no equivale a aprobación humana de V.d ni a certificación de GPU. Sólo se probó seed 1 en el perfil de un distrito, no se midió memoria del sistema operativo y el resultado rival ganador es una señal de balance, no una prueba estadística general.
