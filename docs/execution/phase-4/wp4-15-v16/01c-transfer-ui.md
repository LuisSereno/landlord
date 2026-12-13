# WP4.15-V16.1C — traslado de cuadrillas en la interfaz

**Fecha:** 2026-12-13  
**Estado:** PASS para el contrato Worker/proyección/componente React; el flujo de ciudad de nueve
distritos queda pendiente de la prueba end-to-end V16.1D.

## Necesidad y cambio

La UI no ofrecía forma de usar `TransferCrew`, y la proyección no exponía estado de viaje por
cuadrilla. Se integró la acción al cliente Worker existente y la gestión de cuadrillas de la Cartera.
El motor sigue siendo autoritativo: los destinos se calculan con las rutas de ciudad ya vigentes y
el cliente sólo marca el comando aceptado tras recibir la respuesta correlacionada del Worker.

La proyección comparte con el jugador sólo las cuadrillas de su organización e incluye distrito
actual, destino/ETA, disponibilidad y destinos válidos. La UI presenta distrito y estado operativo,
obra asignada, destino y duración restante; oculta el control para cuadrillas ocupadas o en viaje,
deshabilita la solicitud mientras espera respuesta y muestra la aceptación hasta que llegue una
proyección que confirme el viaje. No se publica información privada del rival ni se muta estado de
simulación desde React.

## Archivos

- `packages/shared/src/projection.ts`
- `packages/simulation/src/projection.ts`
- `packages/simulation/src/projection.test.ts`
- `apps/web/src/worker/client.ts` y `client.test.ts`
- `apps/web/src/App.tsx`
- `apps/web/src/ui/types.ts`
- `apps/web/src/ui/hubs.tsx`
- `apps/web/src/ui/hubs-crew-transfer.test.tsx`
- `apps/web/src/styles.css`

## Evidencia y pruebas

- La prueba de proyección confirma roster propio, rutas publicadas, exclusión del distrito actual,
  disponibilidad y destino/ETA del viaje; el resultado valida `viewProjectionV3Schema`.
- La prueba del cliente confirma que se envía el comando `TransferCrew` con los IDs seleccionados.
- Las pruebas del componente confirman selección sólo de destinos conectados, espera de la respuesta,
  estado de aceptación, ETA de un viaje en curso y ausencia de acción para cuadrilla ocupada.
- `pnpm exec vitest run --config vitest.config.ts packages/simulation/src/projection.test.ts apps/web/src/worker/client.test.ts apps/web/src/ui/hubs-crew-transfer.test.tsx --reporter=verbose`: PASS, 31 pruebas.
- `pnpm typecheck`: PASS tras corregir el tipo del destino elegido y completar el fixture de calendario.
- ESLint focalizado y `git diff --check`: PASS.
- `pnpm --filter @landlord/web test`: PASS, 511 pruebas y 4 omitidas (62 archivos pasan, uno
  omitido).
- No se ha ejecutado aún Playwright de nueve distritos; esa aceptación corresponde a V16.1D.

## Siguiente paso

Ejecutar el flujo real de UI en una ciudad de nueve distritos: trasladar, esperar llegada, construir
en el destino, asignar la cuadrilla y comprobar save/load. La aceptación de gameplay multidistrito
no queda cerrada sólo por las pruebas unitarias de esta subfase.
