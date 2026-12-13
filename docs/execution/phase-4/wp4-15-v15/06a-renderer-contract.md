# WP4.15-V15.6A — Contrato de representación y barrio piloto

Fecha: 2026-12-13
Estado: **PASS técnico de separación/adaptación; las pruebas integrales de V15.6 siguen pendientes**

## Fuente y límite

La aplicación recibe `ViewProjectionV3` desde `useGameSession` y la pasa al renderer 2.5D existente
mediante `MapViewport` → `updateIsometricProjection`. El nuevo adaptador
`projectWorld3DPilot` consume esa misma proyección pública y publica sólo calles, celdas de parcelas,
espacios públicos, huellas/estados de edificios y obras del distrito observado. No importa
`GameState`, simulation ni contratos de comandos, y no decide propiedad o legalidad.

La identidad de selección continúa como `SpatialSelection` en React. El renderer piloto devuelve el
ID proyectado de parcela, edificio u obra; el panel contextual, HUD y acciones siguen siendo los
existentes. El modo de vista vive en estado efímero de interfaz. No se guarda en snapshots ni cambia
el cliente Worker.

## Barrio piloto

Al llegar la primera proyección de una ciudad, la sesión fija como piloto el `observedDistrictId`
publicado en ese momento. No se presupone un ID de seed ni se fabrica otro. World3D se habilita sólo
si la sesión continúa observando esa misma pareja ciudad/distrito; al cambiar de distrito, la UI
vuelve a 2.5D y mantiene la selección de distrito existente. Esto permite pilotar el primer barrio
observado de una ciudad mayor sin habilitar los demás.

La prueba automatizada V15.5 usó `ciudad_del_umbral_barrio_v1`. La prueba del adaptador usa la seed
42 del estado inicial real y comprueba la copia de las calles, parcelas, espacios, edificios y obras
publicados, sin depender de un identificador de distrito fijado a mano.

## Ciclo de vida

`World3DDistrictPilot` crea Phaser/World3D sólo al seleccionar la vista experimental. Actualiza la
misma instancia a partir de proyecciones posteriores; reconstruye mallas sólo cuando cambia la
geometría/identidad estructural. Cambios de estado/progreso actualizan tintes/altura. Al regresar a
2.5D, desmonta World3D y destruye el juego Phaser; la vista 2.5D se vuelve a montar con el mismo
Worker y selección React. Si WebGL no está disponible o se pierde el contexto, el estado de interfaz
regresa a 2.5D con mensaje.

## Archivos

- `apps/web/src/world3d/district-pilot-adapter.ts`: modelo espacial derivado de proyección.
- `apps/web/src/world3d/World3DDistrictScene.ts`: escena nativa Phaser World3D, geometría proxy,
  cámara orbital/desplazable y picking por intersección del rayo de cámara con la cuadrícula del
  suelo, resuelto a IDs proyectados.
- `apps/web/src/world3d/World3DDistrictPilot.tsx`: montaje/desmontaje, actualización, métricas y
  fallback de WebGL.
- `apps/web/src/App.tsx`: modo efímero, distrito piloto, toggle y selección compartida.

La comprobación de código local de Phaser 4.3 confirma `Camera3D.getRay`, `Mesh3D.setSize`,
`World3D.remove` y `World3D.addBox/addPlane`. La selección usa el rayo para obtener la celda del suelo
y después resuelve el ID por las celdas publicadas; no implementa selección geométrica de cada cara.

## Verificación de subfase

- Prueba pura `district-pilot-adapter.test.ts`: comprueba que la adaptación conserva las listas e
  IDs de la proyección del distrito observado.
- Typecheck y smoke browser de selección/alternancia se registran en las actas 06b–06d después de
  ejecutar la integración completa.
- Los volúmenes son geometría proxy explícita; no son arte aprobado ni reemplazan sprites/licencias.

La ausencia de un fixture de interacción World3D en esta subfase impide declarar funcional completa
la selección hasta V15.6B/C. El renderer 2.5D y su código no se han modificado.
