import { describe, expect, it } from "vitest";

import { SimulationWorkerClient, type WorkerPort } from "./client";

class FakeWorker implements WorkerPort {
  private listener: ((event: { data: unknown }) => void) | undefined;
  public sent: unknown[] = [];

  public postMessage(message: never): void {
    this.sent.push(message);
  }

  public addEventListener(_type: "message", listener: (event: { data: unknown }) => void): void {
    this.listener = listener;
  }

  public removeEventListener(_type: "message", listener: (event: { data: unknown }) => void): void {
    if (this.listener === listener) this.listener = undefined;
  }

  public emit(message: unknown): void {
    this.listener?.({ data: message });
  }
}

/** Proyección mínima válida; el tick se parametriza para probar la coalescencia. */
const projectionPayload = (tick: number) => ({
  projectionVersion: 3,
  observedDistrictId: "district_00000004",
  city: {
    id: "city_00000001",
    name: "Ciudad de prueba",
    layout: { columns: 3, rows: 3 },
    districts: Array.from({ length: 9 }, (_, index) => ({
      id: `district_${String(index + 1).padStart(8, "0")}`,
      name: `Distrito ${index + 1}`,
      slotX: index % 3,
      slotY: Math.floor(index / 3),
      role: "mixed_core",
      parcels: 0,
      marketableParcels: 0,
      ownParcels: 0,
      rivalParcels: 0,
      buildings: 0,
      ownBuildings: 0,
      rivalBuildings: 0,
      occupiedUnits: 0,
      vacantUnits: 0,
      rentIndexPercent: 100,
      averageLandValue: 0,
      facilities: 0,
      publicSpaces: 0,
      alerts: 0,
    })),
  },
  tick,
  // V.k.1 · la cadencia de paso viaja en la proyección: sin ella el worker no puede animar cuadrillas.
  movement: { ticksPerCell: 10 },
  bases: [],
  map: {
    width: 64,
    height: 64,
    roads: { revision: 0, digest: "811c9dc5", cells: [] },
    roadSection: { revision: 0, digest: "811c9dc5", profiles: [], segments: [] },
  },
  publicSpaces: [],
  facilities: [],
  structures: [],
  agents: [
    {
      id: "agent_00000001",
      districtId: "district_00000004",
      cell: { x: 3, y: 4 },
      nextCell: { x: 4, y: 4 },
      specialty: "supervisor",
      state: "moving",
      atBase: false,
      returningToBase: false,
    },
  ],
});

describe("SimulationWorkerClient", () => {
  it("envía el comando de traslado con los IDs de cuadrilla y destino validados", async () => {
    const worker = new FakeWorker();
    const client = new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
    );
    const response = client.transferCrew("crew_00000001", "district_00000005");
    const request = worker.sent[0] as {
      requestId: string;
      payload: { command: { type: string; payload: Record<string, unknown> } };
    };

    expect(request).toMatchObject({
      type: "SubmitCommand",
      protocolVersion: 3,
      payload: {
        command: {
          type: "TransferCrew",
          payload: { crewId: "crew_00000001", toDistrictId: "district_00000005" },
        },
      },
    });
    worker.emit({
      protocolVersion: 3,
      requestId: request.requestId,
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 0 },
    });
    await expect(response).resolves.toMatchObject({ type: "RequestSucceeded" });
  });

  it("sends versioned requests and resolves correlated responses", async () => {
    const worker = new FakeWorker();
    const projections: unknown[] = [];
    const errors: string[] = [];
    const client = new SimulationWorkerClient(
      worker,
      (projection) => projections.push(projection),
      (error) => errors.push(error),
    );
    const promise = client.initialize(1);
    expect(worker.sent[0]).toMatchObject({ type: "InitializeGame", protocolVersion: 3 });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-1",
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 0 },
    });
    await expect(promise).resolves.toMatchObject({ type: "RequestSucceeded" });
    worker.emit({
      protocolVersion: 3,
      requestId: null,
      type: "ProjectionPublished",
      payload: projectionPayload(0),
    });
    // La proyección se entrega coalescida en el siguiente macrotask (backpressure del WP-1).
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(projections).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  it("coalesces a burst of projections into the latest one", async () => {
    const worker = new FakeWorker();
    const projections: Array<{ tick: number }> = [];
    const errors: string[] = [];
    const client = new SimulationWorkerClient(
      worker,
      (projection) => projections.push(projection as unknown as { tick: number }),
      (error) => errors.push(error),
    );
    void client;
    for (let tick = 10; tick <= 1008; tick += 2) {
      worker.emit({
        protocolVersion: 3,
        requestId: null,
        type: "ProjectionPublished",
        payload: projectionPayload(tick),
      });
    }
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(projections).toHaveLength(1);
    expect(projections[0]?.tick).toBe(1008);
    expect(errors).toEqual([]);
  });

  it("preserves command, save and district responses during a projection burst", async () => {
    const worker = new FakeWorker();
    const projections: Array<{ tick: number }> = [];
    const diagnostics: unknown[] = [];
    const client = new SimulationWorkerClient(
      worker,
      (projection) => projections.push(projection as unknown as { tick: number }),
      () => undefined,
      (diagnostic) => diagnostics.push(diagnostic),
    );
    const district = client.setObservedDistrict("district_00000004");
    const saved = client.saveSnapshot();
    const command = client.buyParcel("parcel_00000001");
    const availability = client.getDevelopmentAvailability({
      buildingType: "courtyard_home",
      districtId: "district_00000004",
      anchorParcelId: "parcel_00000001",
    });

    for (let tick = 20; tick < 220; tick += 2) {
      worker.emit({
        protocolVersion: 3,
        requestId: null,
        type: "ProjectionPublished",
        payload: projectionPayload(tick),
      });
    }
    worker.emit({
      protocolVersion: 3,
      requestId: "request-3",
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 219, result: { parcelId: "parcel_00000001", balance: 8_000 } },
    });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-2",
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 219, result: { snapshot: { schemaVersion: 3 }, bytes: 512 } },
    });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-4",
      type: "RequestFailed",
      payload: { code: "DISTRICT_NOT_FOUND", message: "Distrito inexistente." },
    });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-1",
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 219 },
    });

    await expect(district).resolves.toMatchObject({ type: "RequestSucceeded" });
    await expect(saved).resolves.toMatchObject({
      type: "RequestSucceeded",
      payload: { result: { snapshot: { schemaVersion: 3 }, bytes: 512 } },
    });
    await expect(command).resolves.toMatchObject({
      type: "RequestSucceeded",
      payload: {
        acceptedAtTick: 219,
        result: { parcelId: "parcel_00000001", balance: 8_000 },
      },
    });
    await expect(availability).resolves.toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(projections).toHaveLength(1);
    expect(projections[0]?.tick).toBe(218);
    expect(diagnostics).toContainEqual(
      expect.objectContaining({ kind: "commandRejected", code: "DISTRICT_NOT_FOUND" }),
    );
  });

  it("does not deliver a scheduled projection after the client is disposed", async () => {
    const worker = new FakeWorker();
    const projections: unknown[] = [];
    const client = new SimulationWorkerClient(
      worker,
      (projection) => projections.push(projection),
      () => undefined,
    );
    worker.emit({
      protocolVersion: 3,
      requestId: null,
      type: "ProjectionPublished",
      payload: projectionPayload(10),
    });

    client.dispose();
    worker.emit({
      protocolVersion: 3,
      requestId: null,
      type: "ProjectionPublished",
      payload: projectionPayload(12),
    });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(projections).toEqual([]);
  });

  it("shapes public bid and intelligence commands with the player identity", () => {
    const worker = new FakeWorker();
    const client = new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
    );
    void client.submitPublicBid("contract_00000001", 260);
    void client.commissionIntelligence("org_00000002", "balance");
    expect(worker.sent[0]).toMatchObject({
      type: "SubmitCommand",
      payload: {
        command: {
          type: "SubmitPublicBid",
          issuedByPersonId: "person_00000001",
          actingAsOrganizationId: "org_00000001",
          payload: { contractId: "contract_00000001", amount: 260 },
        },
      },
    });
    expect(worker.sent[1]).toMatchObject({
      type: "SubmitCommand",
      payload: {
        command: {
          type: "CommissionIntelligence",
          payload: { subjectOrganizationId: "org_00000002", kind: "balance" },
        },
      },
    });
  });

  it("reports malformed Worker messages without mutating client state", () => {
    const worker = new FakeWorker();
    const errors: string[] = [];
    new SimulationWorkerClient(
      worker,
      () => undefined,
      (error) => errors.push(error),
    );
    worker.emit({ invalid: true });
    expect(errors).toEqual(["El Worker devolvió un mensaje inválido."]);
  });

  it("forwards validated session metrics without treating them as a request response", () => {
    const worker = new FakeWorker();
    const diagnostics: unknown[] = [];
    new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
      (entry) => diagnostics.push(entry),
    );
    worker.emit({
      protocolVersion: 3,
      requestId: null,
      type: "SimulationMetricsPublished",
      payload: {
        tick: 20,
        pendingCommands: 0,
        structures: 1,
        acceptedCommands: 1,
        rejectedCommands: [{ code: "DUPLICATE_COMMAND", count: 1 }],
      },
    });
    expect(diagnostics).toEqual([
      {
        kind: "metrics",
        metrics: {
          tick: 20,
          pendingCommands: 0,
          structures: 1,
          acceptedCommands: 1,
          rejectedCommands: [{ code: "DUPLICATE_COMMAND", count: 1 }],
        },
      },
    ]);
  });

  it("uses a fresh command namespace after recreating the client", () => {
    const firstWorker = new FakeWorker();
    const secondWorker = new FakeWorker();
    const first = new SimulationWorkerClient(
      firstWorker,
      () => undefined,
      () => undefined,
    );
    const second = new SimulationWorkerClient(
      secondWorker,
      () => undefined,
      () => undefined,
    );
    void first.buyParcel("parcel_00000001");
    void second.buyParcel("parcel_00000001");
    const firstId = (firstWorker.sent[0] as { payload: { command: { commandId: string } } }).payload
      .command.commandId;
    const secondId = (secondWorker.sent[0] as { payload: { command: { commandId: string } } })
      .payload.command.commandId;
    expect(firstId).not.toBe(secondId);
  });
});

describe("V.d-7C · colocación interactiva en el cliente del Worker", () => {
  const candidateResult = {
    districtId: "district_00000001",
    parcelIds: ["parcel_00000001"],
    buildingType: "courtyard_home",
    candidates: [
      {
        id: "placement_0000000000000001",
        districtId: "district_00000001",
        parcelIds: ["parcel_00000001"],
        footprintCells: [{ x: 4, y: 4 }],
        siteCells: [{ x: 4, y: 4 }],
        orientation: 0,
        floors: 1,
        recommended: true,
      },
    ],
    totalCandidates: 1,
    rejection: null,
  };

  it("envía la petición de sólo lectura y valida la respuesta", async () => {
    const worker = new FakeWorker();
    const client = new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
    );
    const pending = client.getDevelopmentPlacementCandidates({
      buildingType: "courtyard_home",
      districtId: "district_00000001",
      parcelIds: ["parcel_00000001"],
    });
    expect(worker.sent[0]).toMatchObject({
      protocolVersion: 3,
      type: "GetDevelopmentPlacementCandidates",
      payload: {
        districtId: "district_00000001",
        parcelIds: ["parcel_00000001"],
        buildingType: "courtyard_home",
      },
    });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-1",
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 0, result: candidateResult },
    });
    await expect(pending).resolves.toEqual(candidateResult);
  });

  it("devuelve null cuando el Worker rechaza o entrega algo que no es este contrato", async () => {
    const worker = new FakeWorker();
    const client = new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
    );
    const rejected = client.getDevelopmentPlacementCandidates({
      buildingType: "courtyard_home",
      districtId: "district_00000001",
      parcelIds: ["parcel_00000001"],
    });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-1",
      type: "RequestFailed",
      payload: { code: "DISTRICT_NOT_FOUND", message: "El distrito indicado no existe." },
    });
    await expect(rejected).resolves.toBeNull();

    const garbage = client.getDevelopmentPlacementCandidates({
      buildingType: "courtyard_home",
      districtId: "district_00000001",
      parcelIds: ["parcel_00000001"],
    });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-2",
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 0, result: { candidates: "muchas" } },
    });
    await expect(garbage).resolves.toBeNull();
  });

  it("envía y valida la consulta de disponibilidad sin tratarla como un comando", async () => {
    const worker = new FakeWorker();
    const client = new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
    );
    const result = {
      districtId: "district_00000001",
      anchorParcelId: "parcel_00000001",
      buildingType: "headquarters",
      available: false,
      parcelIds: [],
      purchaseParcelIds: [],
      acquisitionCost: 0,
      rejection: "PARCELS_NOT_EDGE_CONTIGUOUS",
    };
    const pending = client.getDevelopmentAvailability({
      buildingType: "headquarters",
      districtId: "district_00000001",
      anchorParcelId: "parcel_00000001",
    });
    expect(worker.sent[0]).toMatchObject({
      protocolVersion: 3,
      type: "GetDevelopmentAvailability",
      payload: {
        districtId: "district_00000001",
        anchorParcelId: "parcel_00000001",
        buildingType: "headquarters",
      },
    });
    worker.emit({
      protocolVersion: 3,
      requestId: "request-1",
      type: "RequestSucceeded",
      payload: { acceptedAtTick: 0, result },
    });
    await expect(pending).resolves.toEqual(result);
  });

  it("sólo añade placementId al comando cuando el jugador confirmó una colocación", async () => {
    const worker = new FakeWorker();
    const client = new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
    );
    void client.startConstruction(["parcel_00000001"], "courtyard_home");
    expect(
      (worker.sent[0] as { payload: { command: { payload: Record<string, unknown> } } }).payload
        .command.payload,
    ).not.toHaveProperty("placementId");
    void client.startConstruction(
      ["parcel_00000001"],
      "courtyard_home",
      "placement_0000000000000001",
    );
    expect(
      (worker.sent[1] as { payload: { command: { payload: Record<string, unknown> } } }).payload
        .command.payload,
    ).toMatchObject({ placementId: "placement_0000000000000001" });
  });

  it("rechaza por schema un placementId que no tiene forma canónica", async () => {
    const worker = new FakeWorker();
    const client = new SimulationWorkerClient(
      worker,
      () => undefined,
      () => undefined,
    );
    expect(() =>
      client.startConstruction(["parcel_00000001"], "courtyard_home", "placement-1"),
    ).toThrow();
  });
});
