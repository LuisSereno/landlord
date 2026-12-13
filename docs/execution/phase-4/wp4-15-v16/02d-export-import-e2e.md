# WP4.15-V16.2D — exportación e importación pública

**Fecha:** 2026-12-13
**Estado:** PASS; SnapshotV3 exportado e importado mediante controles públicos, con continuidad productiva.

## Escenario

`scripts/v16-import-snapshot-e2e.mjs` usa el archivo producido por el E2E 2C, no una fixture
construida a mano. El archivo SnapshotV3 schema 3, seed 7 y tick 9.532 se comprueba por tamaño y
SHA-256 antes de importarlo con el input `#start-file-input` y el botón «Continuar».
SHA-256 observado: `42103ea7fa60c912639029cc3b36479e97e8d79022b705be35f4769738a1fe96`.

- Se conserva la identidad `building_00000001`, tipo Planta de cemento y las parcelas
  `parcel_00000005` y `parcel_00000023`.
- Caja 23.727 u., inventario cemento 9/ladrillo 11/acero 2 y cuadrillas
  `crew_00000001` y `crew_00000002` coinciden con el snapshot.
- La instalación continúa operativa y activa; el progreso 16/24 restaurado se observa en 17/24 al
  capturar porque la carga pública vuelve a iniciar el reloj antes de la pausa de inspección.
- Al continuar la partida importada, el ciclo produce 2 u. de cemento y descuenta 80 u., igual al
  comportamiento medido en el E2E 2C. Caja final 23.647 u.; inventario de cemento 11.
- `pageErrors=[]`.

## Verificación

- E2E: `node scripts/v16-import-snapshot-e2e.mjs`: PASS, dos hitos.
- Evidencia JSON y capturas: `artifacts/qa-playtest/wp4-15-v16/02d-export-import/`.
- Archivo fuente exportado por el juego y conservado como artefacto local:
  `artifacts/qa-playtest/wp4-15-v16/02c-production/production-snapshot-v3.json`.

La importación se efectuó desde la portada del juego. La comparación cubre caja, inventario,
edificios, solares, cuadrillas, estado de producción y el siguiente ciclo, sin ejecutar una segunda
partida equivalente completa; la determinación del motor y el snapshot también se cubre en las
pruebas canónicas y de conservación de ticks señaladas en 2C.
