# WP4.15-V16.1A — auditoría del traslado de cuadrillas

**Fecha:** 2026-12-13
**Estado:** PASS de auditoría; V16.1B requiere corrección localizada de dominio.
**HEAD de entrada:** `567c060`.

## Contrato comprobado

- `TransferCrew` recibe `{ crewId, toDistrictId }`; `TransferAgent` recibe `{ agentId,
  toDistrictId }`. Ambos incluyen `commandId`, `issuedByPersonId` y
  `actingAsOrganizationId` mediante `DomainCommandBase` y se validan con Zod.
- `dispatchProductCommand` comprueba titularidad de la cuadrilla, existencia del destino,
  existencia/co-localización de miembros y viajes previos. `startAgentTravel` obtiene una ruta
  determinista Dijkstra sobre `City.connections`, calcula la llegada en ticks y deja a cada agente
  no disponible hasta entrar por el gateway final. No cambia caja ni inventario.
- `advanceTransfers` procesa la llegada desde el sistema táctico antes del trabajo del tick.
  `serializeSnapshot` y la restauración conservan origen, destino, ticks y ruta pendientes.
- `transfers.test.ts` cubre ruta y desempate, gateway de llegada, disponibilidad durante viaje y
  continuidad básica tras snapshot. El dispatcher común rechaza `commandId` ya procesados.

## Causas encontradas

La limitación no es sólo de interfaz:

1. `TransferCrew` no comprueba si la cuadrilla está asignada a una obra. En tal caso `startAgentTravel`
   limpia `agent.task` y marca a los agentes en movimiento, pero la orden conserva el ID de cuadrilla;
   esto puede dejar una obra asignada a personal que ya no está disponible. Tampoco se validan de
   forma conjunta estados de lesión/retorno de todos los miembros. V16.1B debe reproducirlo con una
   regresión antes de cambiar el dispatcher.
2. No hay `transferCrew` en `SimulationWorkerClient` ni acción equivalente en `PanelActions`/`App.tsx`.
3. `ViewProjectionV3.agents` incluye los agentes propios en todos los distritos, pero omite el
   destino y `arriveAtTick`; la UI no puede informar viaje ni ETA a partir del contrato actual.
4. El roster actual de la sede es agregado por especialidad. `economy.crews` sí proyecta las
   cuadrillas propias y su obra asignada, por lo que puede ampliarse ese panel de gestión existente
   sin crear un segundo estado ni una nueva pantalla.

## Cobertura pendiente para V16.1B/C

Añadir pruebas explícitas para destino inexistente, destino sin ruta, cuadrilla ocupada, miembro no
disponible, repetición de comando, tiempo de llegada determinista y restauración en viaje. Verificar
que el flujo UI sólo ofrezca cuadrillas propias libres, muestre destino/ETA desde proyección, espere
la respuesta del motor y permita asignar al llegar en el distrito nuevo. Mantener el viaje pendiente
persistido en SnapshotV3.

## Evidencia y límites

La corrida completa `pnpm test` de V16.0 ya pasó incluyendo `transfers.test.ts`; no se repitió en esta
subfase. La reproducción del caso de cuadrilla asignada se hará como test de regresión en V16.1B.
No se modificó código ni se cambia D-088/D-110.
