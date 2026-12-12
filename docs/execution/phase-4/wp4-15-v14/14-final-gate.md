# WP4.15-V.14 — Gate final

**Fecha:** 2026-12-12
**Rama:** `wip/organization-headquarters`
**Fase:** V14.14
**Decisión:** **CONDITIONAL GO para continuar desarrollo; NO GO para release o promoción del render.**

## Matriz de resultados

| Área | Antes | Después | Estado |
|---|---|---|---|
| Phaser | 4.2.1 | 4.3.0 exacto en package y lockfile; typecheck/build/web pasan | PASS |
| World3D | Sin integración | Art Lab y visor de edificio optativos, con geometría proxy y fallback sin WebGL | PASS técnico; experimental |
| Render 2.5D | Mapa de juego existente | Conserva compra, construcción, inspección, overlays, cámara y save/load; selección compensa zoom | PASS funcional; aceptación visual humana pendiente |
| Picking/cámara | Baseline parcial | Cuatro zooms, pan, zoom anclado, parcelas/edificios y cambio de distrito verificados | CONDITIONAL; agentes, suelo público y límites de cámara no cubiertos completamente |
| Rendimiento | Phaser 4.2.1: p95 36,4 ms en la medición única de referencia | Chromium: p95 39,9 ms sin World3D y 73,1 ms con World3D; Firefox: 20/21 ms | CONDITIONAL; headless no certifica GPU física |
| Memoria | V14.10: heap mediano 199/212 MB apagado/encendido en Chromium | Chromium: 188 MB apagado, 167 MB encendido; tres ciclos World3D sin crecimiento observado (167 MB en muestras). Firefox no expone heap | CONDITIONAL; muestra corta y renderer headless |
| Lint | 63 errores en 20 archivos comunicados al inicio | `pnpm lint` pasa para el árbol distribuido; 13 incidencias previas en scripts locales ignorados permanecen fuera del lint | PASS de fuentes versionadas |
| Simulación | 670 PASS, 21 FAIL, 21 omitidos | Suite integral: 684 PASS, 7 FAIL, 21 omitidos; el test lento de 60 seeds pasa aislado con timeout de 180 s | FAIL; suite completa no se repitió tras ampliar ese timeout |

## Verificación integral

- `pnpm lint`: PASS; incluye comprobación de arquitectura.
- `pnpm typecheck`: PASS.
- `pnpm --filter @landlord/web test`: 60 archivos pasan, 1 omitido; 506 pruebas pasan y 4 omitidas.
- `pnpm --filter @landlord/shared test`: 14 archivos y 81 pruebas pasan.
- `pnpm test:architecture`: PASS.
- `pnpm build`: PASS. El chunk principal queda en 3.241,17 kB (790,52 kB gzip) y conserva la advertencia de chunks >500 kB. World3D sale en chunk separado de 8,35 kB (3,09 kB gzip).
- `pnpm smoke:vd-core-loop`: PASS, 15 pasos y cero errores de página. Verifica compra, construcción, asignación de cuadrilla, ocupación, guardado/continuación, persistencia, cambio de distrito, reserva municipal, overlays y ordenanza.
- `pnpm smoke:vd-ux`: FAIL parcial en el paso de composición multiparcela. La UI no ofrece “Elegir ubicación para 2 solares” para el candidato seleccionado; coincide con la limitación geométrica registrada en V14.12. Los pasos previos del flujo individual, hubs, ayuda y servicios pasan.
- `pnpm smoke:art-lab` y `pnpm smoke:world3d-building`: PASS en la verificación de V14.14; abren/cierran World3D tres ciclos, fallback sin WebGL, mantienen caja y recuperan picking 2.5D.
- `pnpm art:runtime-references:check`: PASS, 1.902/1.902 referencias, cero ausencias, huérfanos, hashes divergentes o recursos prohibidos.
- `pnpm art:binaries:check`: FAIL por cuatro PNG ya versionados sobre el límite de 1 MiB: `Ficha de personajes de Landlord.png` (2.064.918 bytes), `Plantilla de personajes de Landlord.png` (2.127.817), `demo-dia-1920x1080.png` (1.723.865) y `demo-noche-1920x1080.png` (1.408.148). No se modificaron.
- Deuda de simulación: V14.12 corrigió 14 causas de prueba; siguen seis casos agrupados: componentes de `mercado_del_norte/1`, diez digests de `tick-conservation`, 21 celdas de `urban-fabric` y tres escenarios sintéticos de acería que no obtienen una huella construible. No se regeneraron digests.

## Rendimiento observado

Las dos ventanas se ejecutaron con build de producción, warmup de 5 s y medición de 60 s por navegador. El estado World3D encendido realizó tres ciclos de apertura/cierre antes de medir.

| Navegador | World3D | p50 | p95 | p99 | Heap usado | Observaciones |
|---|---:|---:|---:|---:|---:|---|
| Chromium 156 headless | Apagado | 31,3 ms | 39,9 ms | 54,3 ms | 188 MB | 1.865 frames, 0 errores, 3 save/load correctos |
| Chromium 156 headless | Encendido | 60,7 ms | 73,1 ms | 93,6 ms | 167 MB | 983 frames, 0 errores; laboratorio 7 mallas, 2 luces, 2 draw calls, target 640×360 (~900 KiB RGBA8) |
| Firefox 157 headless | Apagado | 17 ms | 20 ms | 25 ms | No disponible | 3 save/load correctos, 0 errores |
| Firefox 157 headless | Encendido | 17 ms | 21 ms | 27 ms | No disponible | 3 ciclos World3D, 0 errores; renderer reporta “Intel(R) HD Graphics, or similar” |

Chromium con World3D apagado queda 9,6 % por encima del único p95 comunicado para Phaser 4.2.1 (36,4 ms), y cerca del p95 mediano de Phaser 4.3 sin World3D medido en V14.10 (40,0 ms). En Chromium, World3D eleva el p95 83 % sobre el mismo build sin el laboratorio. El resultado justifica mantener la integración optativa y fuera de la escena normal; no se atribuye el resultado de Firefox ni SwiftShader a una GPU física representativa.

## Decisión y límites

La actualización Phaser 4.3 y el render 2.5D pueden seguir en desarrollo. World3D continúa como herramienta experimental optativa y no pasa a render principal. La compatibilidad visual funcional está demostrada, pero quedan pendientes aceptación humana de capturas/gameplay, picking completo de agentes/espacios públicos, cámara en límites, comparación GPU representativa, la suite de simulación íntegra en verde, el smoke multiparcela y el presupuesto binario.

Por esos límites no se aprueba release, integración en `develop` ni promoción de World3D. No se alteró economía ni estado autoritativo para obtener estas mediciones.

## Git

El acta y los ajustes de los smokes de navegador se guardan en un commit local separado. No se hace push ni merge. `firebase-debug.log` es trabajo ajeno y se preserva fuera de staging.
