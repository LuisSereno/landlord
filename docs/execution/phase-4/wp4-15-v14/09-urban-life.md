# V14.09 — Actividad visual y continuidad urbana

**Estado: BLOCKED (sin cambio visual justificable reproducido).**

## Alcance y evidencia

Se revisaron `ambient-motion.ts`, `gameplay-visual-adapter.ts`, el render de actividad en
`IsometricSpikeScene.ts`, las reglas D-099 y las prioridades de V14.06. La actividad ambiental se
deriva de la proyección, usa rutas deterministas por calzada/acera/espacio público y permanece fuera
de `GameState`. Los vehículos estacionados bloquean rutas; la vegetación y el dressing comprueban
celdas de calzada antes de colocarse. La selección no añade recursos ni altera la economía.

Ejecutado:

```text
pnpm exec vitest run apps/web/src/isometric/ambient-motion.test.ts apps/web/src/isometric/gameplay-visual-adapter.test.ts apps/web/src/isometric/full-world-integration.test.ts
Test Files: 2 passed | 1 skipped (3)
Tests: 45 passed | 4 skipped (49)
Duración: 3.33 s
```

Las pruebas cubren rutas de vehículos con sentido de carril y obstáculos, rutas de peatones en
aceras y plazas, pausa/velocidad, generación en uno y tres distritos, determinismo, y exclusión de
decoración de las calzadas. No se reprodujo una colisión ni una discontinuidad al cambiar de
distrito. `full-world-integration` omite cuatro pruebas opcionales en esta ejecución; por tanto,
esto no acredita un render pixel a pixel ni rendimiento en GPU.

## Diagnóstico

La prioridad restante de V14.06 — solares vacíos dominantes — depende del estado de campaña y de una
decisión de composición/densidad. La vegetación sobre solares vacantes ya existe, es determinista y
usa assets aprobados. Aumentar su densidad sin capturas antes/después de una campaña comparable
podría tapar parcelario y selección. La escala de sprites respecto a huellas multi-celda requiere la
auditoría artística de pivotes indicada en V14.06. No se cambió código ni se generó una nueva capa.

## Git y siguiente fase

Acta versionada como fase bloqueada. Continúa V14.10, que puede medir el coste de Phaser 4.3 y de
World3D sin depender de una decisión de densidad urbana. `firebase-debug.log` queda fuera del commit.
