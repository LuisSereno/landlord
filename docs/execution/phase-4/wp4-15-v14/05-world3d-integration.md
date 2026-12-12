# WP4.15-V.14.05 — Visor World3D ligado a edificio proyectado

**Fecha:** 2026-12-12  
**Estado:** `PASS` como integración experimental QA  
**HEAD de entrada:** `7113ea1`

## Integración

Con `?world3d=1`, el inspector de edificios privados y el inspector de equipamientos municipales
pueden abrir un visor 3D contenido. La prueba selecciona el Ayuntamiento desde el mapa y representa
el edificio `building_90003003` de la proyección. La escena deriva anchura/profundidad de las
coordenadas de `footprintCells`, altura del número de plantas y color base del tipo/estado publicado.
El id queda asociado al visor en DOM para trazabilidad de QA.

Las cajas son una aproximación geométrica, no una réplica del sprite ni el modelo Blender aprobado;
la vista lo declara. El plano isométrico conserva su selección y navegación. Sin el flag, no se monta
ni aparece la funcionalidad. El componente consume la proyección y sólo controla su cámara: no importa
el motor de simulación, no emite comandos y no escribe snapshots.

## Verificación

- `pnpm typecheck`: PASS.
- `pnpm build`: PASS; bundle principal 3,248.34 kB / 792.45 kB gzip; persiste el aviso >500 kB.
- `pnpm exec eslint apps/web/src/art-lab/World3DLab.tsx apps/web/src/art-lab/World3DLabScene.ts apps/web/src/ui/panels.tsx scripts/world3d-building-smoke.mjs`: PASS.
- `pnpm smoke:world3d-building`: PASS en Chromium. Selección real del Ayuntamiento, renderer WebGL,
  acercamiento de cámara, tres aperturas/cierres balanceados, caja antes/después 12 000 u., cero
  errores de página y picking 2.5D recuperado al seleccionar después una parcela disponible.
- `pnpm smoke:art-lab`: PASS; conserva el laboratorio QA anterior, fallback WebGL y lifecycle smoke.
- `pnpm check:architecture`: PASS para las fronteras de simulación/shared.
- Captura revisada: `artifacts/v14-world3d-building-preview.png` (local/ignorada). Tras revisar se
  corrigió el contraste del panel; la captura final muestra el Ayuntamiento y la maqueta contenida.

La caja observada es un control de no mutación durante el smoke, no una prueba formal de equivalencia
byte a byte de snapshots. El aislamiento del componente y la ausencia de acciones de dominio sostienen
el límite arquitectónico; una promoción a jugador normal sigue fuera de alcance.

## Pendiente

No se integró textura/modelo 3D aprobado: el catálogo runtime contiene sprites 2.5D y World3D no
aporta un cargador general de modelos. La aproximación usa sólo campos geométricos proyectados. La
revisión estética humana decidirá si esta superficie merece continuar. `firebase-debug.log` queda
fuera del commit.
