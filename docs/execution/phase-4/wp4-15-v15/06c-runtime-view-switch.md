# WP4.15-V15.6C — Selector de vista en tiempo de partida

Fecha: 2026-12-13
Estado: **PASS técnico funcional para el barrio piloto**

## Comportamiento

El grupo `Vista: 2.5D / 3D experimental` está en la zona de juego. La partida arranca en 2.5D. El
piloto se fija al primer distrito observado de la ciudad de la sesión; sólo allí se habilita 3D.
Al observar otro distrito, la UI regresa automáticamente a 2.5D. El modo de render es estado efímero
de React: no se añade a `GameState`, snapshot ni comandos.

Al alternar, el renderer inactivo se desmonta y el activo se monta. `useGameSession`, el cliente del
Worker, el HUD y `SpatialSelection` permanecen en la raíz de la aplicación. La misma selección de ID
se muestra en ambas vistas. La UI no ejecuta `InitializeGame`, no recarga snapshots y no manda un
comando económico al cambiar el renderer. Al no disponer de WebGL o perderse el contexto, el estado
visual vuelve a 2.5D e informa del fallback.

La vista 2.5D sigue montando su escena y controles actuales. World3D usa el mismo inspector/HUD y las
mismas funciones de acción. El modo no sostiene dos canvases activos: el smoke comprobó que el canvas
2.5D se retira al entrar en 3D y el canvas World3D se destruye al volver.

## Smoke headed

Comando: `WORLD3D_PILOT_HEADFUL=1 node scripts/world3d-district-pilot-smoke.mjs`.

Con Chromium headed y seed 1:

1. Seleccionó la parcela `parcel_00000001` y la abrió en la vista 3D.
2. Despejó la selección y la volvió a seleccionar pulsando sobre su posición proyectada en World3D.
3. Seleccionó desde World3D el edificio `building_90003001`.
4. Compró la parcela desde el inspector compartido: caja 12.000 → 11.086 u.
5. Hizo diez ciclos 2.5D ↔ World3D; verificó el desmontaje del canvas inactivo.
6. En pausa, alternó vistas y comparó la serialización JSON completa de `ViewProjectionV3` antes y
   después. La proyección y el tick permanecieron byte a byte estables.
7. Reanudó la misma partida y verificó avance del tick.
8. Guardó en IndexedDB, recargó y restauró la sesión; caja 11.086 u. y modo 2.5D predeterminado.
9. Bloqueó WebGL en un contexto separado; el control recuperó la vista 2.5D con mensaje.

Resultado: 0 errores de página, 0 solicitudes fallidas de runtime. La compra se envió una vez; el
coste observado fue 914 u. El smoke verifica caja/proyección y selección; no exportó una comparación
canónica completa de `GameState` antes/después de un ciclo de guardado.

## Límites

El smoke confirma interacciones de un barrio, no cambio de distrito con cuadrilla/producción ni
colocación multiparcela desde la vista 3D. V15.5 registra la limitación de traslado de cuadrilla en
la UI multibarrio. La aceptación humana V.d queda `PENDING HUMAN ACCEPTANCE`.
