import { PLAYER_HOME_DISTRICT_ID } from "./city";
import { describe, expect, it } from "vitest";

import { parseCommandId, parseOrganizationId, parsePersonId } from "@landlord/shared";
import { ENGINE_VERSION } from "./snapshot";
import { SimulationWorkerRuntime } from "./worker-runtime";

const initialize = {
  protocolVersion: 3,
  requestId: "request-init",
  type: "InitializeGame" as const,
  payload: { seed: 1 },
};

const submit = {
  protocolVersion: 3,
  requestId: "request-command",
  type: "SubmitCommand" as const,
  payload: {
    command: {
      commandId: parseCommandId("command-1"),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "PlaceTestStructure" as const,
      payload: { districtId: PLAYER_HOME_DISTRICT_ID, cell: { x: 10, y: 12 } },
    },
  },
};

describe("simulation Worker runtime", () => {
  it("handshakes, initializes and publishes a projection", () => {
    const runtime = new SimulationWorkerRuntime();
    const responses = runtime.handle(initialize);
    expect(responses.map((response) => response.type)).toEqual([
      "RequestSucceeded",
      "ProjectionPublished",
    ]);
    expect(runtime.getState()?.seed).toBe(1);
  });

  it("bounds projection cadence: at most one per advance call and never closer than 2 ticks", () => {
    const runtime = new SimulationWorkerRuntime();
    runtime.handle(initialize);
    const countProjections = (responses: ReturnType<typeof runtime.advanceTicks>) =>
      responses.filter((response) => response.type === "ProjectionPublished").length;

    // Una tanda de 16 ticks (el peor caso de velocidad) publica exactamente una proyección.
    expect(countProjections(runtime.advanceTicks(16))).toBe(1);
    // Un solo tick justo después no vuelve a publicar: faltan 2 ticks de separación.
    expect(countProjections(runtime.advanceTicks(1))).toBe(0);
    // Al completar la separación mínima vuelve a publicar una sola vez.
    expect(countProjections(runtime.advanceTicks(1))).toBe(1);
  });

  it("preserves every logical tick and canonical state across 1x, 4x, 8x and 16x batches", async () => {
    const { canonicalizeState } = await import("./runner");
    for (const speed of [1, 4, 8, 16] as const) {
      const batched = new SimulationWorkerRuntime();
      const singleStep = new SimulationWorkerRuntime();
      batched.handle(initialize);
      singleStep.handle(initialize);
      for (const runtime of [batched, singleStep])
        runtime.handle({
          protocolVersion: 3,
          requestId: "request-run",
          type: "SetRunState",
          payload: { state: "running", speed },
        });

      for (let batch = 0; batch < 5; batch += 1) {
        batched.advanceTicks(speed);
        for (let tick = 0; tick < speed; tick += 1) singleStep.advanceTicks(1);
      }

      expect(batched.getState()?.clock.tick).toBe(speed * 5);
      expect(canonicalizeState(batched.getState()!)).toBe(
        canonicalizeState(singleStep.getState()!),
      );
    }
  });

  it("queues commands between ticks and correlates the result at the next tick", () => {
    const runtime = new SimulationWorkerRuntime();
    runtime.handle(initialize);
    expect(runtime.handle(submit)).toEqual([]);
    expect(runtime.advanceTicks(1)).toMatchObject([
      {
        type: "RequestSucceeded",
        requestId: "request-command",
        payload: { acceptedAtTick: 0 },
      },
    ]);
    expect(runtime.getState()?.structures.size).toBe(1);
  });

  it("rejects malformed protocol and duplicate pending commands without mutation", () => {
    const runtime = new SimulationWorkerRuntime();
    // v1 is the only version the runtime must refuse by name; a v2 envelope missing its
    // discriminant is a payload error, not a protocol error.
    expect(runtime.handle({ protocolVersion: 1, requestId: "request-bad" })).toMatchObject([
      { type: "RequestFailed", payload: { code: "UNSUPPORTED_PROTOCOL" } },
    ]);
    expect(runtime.handle({ protocolVersion: 3, requestId: "request-bad" })).toMatchObject([
      { type: "RequestFailed", payload: { code: "INVALID_PAYLOAD" } },
    ]);
    runtime.handle(initialize);
    expect(runtime.handle(submit)).toEqual([]);
    expect(runtime.handle({ ...submit, requestId: "request-duplicate" })).toMatchObject([
      { type: "RequestFailed", payload: { code: "DUPLICATE_COMMAND" } },
    ]);
  });

  it("publishes session metrics without adding them to game state or snapshots", () => {
    const runtime = new SimulationWorkerRuntime();
    runtime.handle(initialize);
    runtime.handle(submit);
    runtime.handle({ ...submit, requestId: "request-duplicate" });
    const notifications = runtime
      .advanceTicks(20)
      .filter((response) => response.type === "SimulationMetricsPublished");
    expect(notifications).toMatchObject([
      {
        payload: {
          acceptedCommands: 1,
          rejectedCommands: [{ code: "DUPLICATE_COMMAND", count: 1 }],
        },
      },
    ]);
    expect(
      runtime.handle({
        protocolVersion: 3,
        requestId: "request-metrics",
        type: "GetMetrics" as const,
        payload: {},
      })[0],
    ).toMatchObject({
      type: "RequestSucceeded",
      payload: { result: { tick: 20, acceptedCommands: 1 } },
    });
  });

  it("round-trips a snapshot and preserves the active state on invalid load", () => {
    const runtime = new SimulationWorkerRuntime();
    runtime.handle(initialize);
    runtime.handle(submit);
    runtime.advanceTicks(1);
    const saved = runtime.handle({
      protocolVersion: 3,
      requestId: "request-save",
      type: "SaveSnapshot" as const,
      payload: {},
    });
    expect(saved[0]).toMatchObject({
      type: "RequestSucceeded",
      payload: {
        result: { engineVersion: ENGINE_VERSION, schemaVersion: 3 },
      },
    });
    const snapshot = (saved[0] as { payload: { result: { snapshot: unknown } } }).payload.result
      .snapshot;
    expect(
      runtime.handle({
        protocolVersion: 3,
        requestId: "request-invalid-load",
        type: "LoadSnapshot" as const,
        payload: { snapshot: { schemaVersion: 3 } },
      }),
    ).toMatchObject([{ type: "RequestFailed", payload: { code: "INVALID_SNAPSHOT" } }]);
    expect(
      runtime.handle({
        protocolVersion: 3,
        requestId: "request-v1-load",
        type: "LoadSnapshot" as const,
        payload: { snapshot: { schemaVersion: 1 } },
      }),
    ).toMatchObject([{ type: "RequestFailed", payload: { code: "UNSUPPORTED_SNAPSHOT_VERSION" } }]);
    expect(runtime.getState()?.structures.size).toBe(1);
    expect(
      runtime
        .handle({
          protocolVersion: 3,
          requestId: "request-load",
          type: "LoadSnapshot" as const,
          payload: { snapshot },
        })
        .map((response) => response.type),
    ).toEqual(["RequestSucceeded", "ProjectionPublished"]);
  });

  it("persists the authoritative pending command queue", () => {
    const runtime = new SimulationWorkerRuntime();
    runtime.handle(initialize);
    runtime.handle(submit);
    const saved = runtime.handle({
      protocolVersion: 3,
      requestId: "request-save-pending",
      type: "SaveSnapshot" as const,
      payload: {},
    });
    const snapshot = (
      saved[0] as { payload: { result: { snapshot: { pendingCommands: unknown[] } } } }
    ).payload.result.snapshot;
    expect(snapshot.pendingCommands).toHaveLength(1);

    const restored = new SimulationWorkerRuntime();
    restored.handle(initialize);
    restored.handle({
      protocolVersion: 3,
      requestId: "request-load-pending",
      type: "LoadSnapshot" as const,
      payload: { snapshot },
    });
    restored.advanceTicks(1);
    expect(restored.getState()?.structures.size).toBe(1);
    expect(restored.getState()?.pendingCommands).toHaveLength(0);
  });
});

describe("V.d.0 distrito observado", () => {
  it("cambia la vista sin tocar el estado canónico y rechaza distritos inexistentes", async () => {
    const { canonicalizeState } = await import("./runner");
    const { PLAYER_HOME_DISTRICT_ID, districtIdForSlot } = await import("./city");
    const runtime = new SimulationWorkerRuntime();
    runtime.handle(initialize);
    const before = canonicalizeState(runtime.getState()!);
    const target = districtIdForSlot(2, 2);

    const responses = runtime.handle({
      protocolVersion: 3,
      requestId: "request-observed",
      type: "SetObservedDistrict",
      payload: { districtId: target },
    });
    expect(responses.map((response) => response.type)).toEqual([
      "RequestSucceeded",
      "ProjectionPublished",
    ]);
    const projection = (responses[1] as { payload: { observedDistrictId: string } }).payload;
    expect(projection.observedDistrictId).toBe(target);

    // La vista es una petición técnica: el estado canónico ni se mueve.
    expect(canonicalizeState(runtime.getState()!)).toBe(before);
    expect(runtime.getState()!.world.districts.has(PLAYER_HOME_DISTRICT_ID)).toBe(true);

    const rejected = runtime.handle({
      protocolVersion: 3,
      requestId: "request-observed-bad",
      type: "SetObservedDistrict",
      payload: { districtId: "district_99999999" },
    });
    expect(rejected).toMatchObject([
      { type: "RequestFailed", payload: { code: "DISTRICT_NOT_FOUND" } },
    ]);
  });
});
