import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  parseCityProfileId,
  parseCommandId,
  parsePersonId,
  parseSnapshotV3,
  parseTick,
  type SnapshotV3,
} from "@landlord/shared";
import { dispatchProductCommand } from "./commands";
import { GAME_HOUR_TICKS, PLAYER_ORGANIZATION_ID } from "./game-data";
import { createInitialState } from "./state";
import { serializeSnapshot } from "./snapshot";
import { advanceProductSystems } from "./systems";

const fixturePath = fileURLToPath(
  new URL("../../../scripts/fixtures/alpha-phase4.snapshot.json", import.meta.url),
);
// Leave a full contract window open for the browser smoke before the worker advances it.
const targetTick = 72_001;

function command(
  id: string,
  type: "BuyParcel" | "StartConstruction" | "AllocateCrew",
  payload: object,
) {
  return {
    commandId: parseCommandId(id),
    type,
    payload,
    issuedByPersonId: parsePersonId("person_00000001"),
    actingAsOrganizationId: PLAYER_ORGANIZATION_ID,
  } as never;
}

/**
 * Construye el snapshot del smoke del navegador con el productor actual. NO escribe: el golden
 * versionado sólo se regenera con `pnpm game:fixture:update` (ALPHA_FIXTURE_UPDATE=1).
 */
function buildAlphaSnapshot(): SnapshotV3 {
  const previous = JSON.parse(readFileSync(fixturePath, "utf8")) as {
    seed: number;
    world: { city: { generation: { profileId: string } } };
  };
  const state = createInitialState(previous.seed, {
    cityProfileId: parseCityProfileId(previous.world.city.generation.profileId),
  });
  const parcel = [...state.phase2.parcels.values()].find(
    (entry) => entry.disposition === "marketable" && entry.ownerOrganizationId === null,
  );
  expect(parcel).toBeDefined();
  const buyResult = dispatchProductCommand(
    state,
    command("alpha-fixture-buy", "BuyParcel", { parcelId: parcel!.id }),
  );
  expect(buyResult.accepted).toBe(true);
  const constructionResult = dispatchProductCommand(
    state,
    command("alpha-fixture-build", "StartConstruction", {
      parcelIds: [parcel!.id],
      buildingType: "courtyard_home",
    }),
  );
  expect(constructionResult.accepted).toBe(true);
  const site = [...state.phase2.constructionSites.values()][0];
  expect(site).toBeDefined();
  const crewResult = dispatchProductCommand(
    state,
    command("alpha-fixture-crew", "AllocateCrew", {
      constructionSiteId: site!.id,
      crewCapacity: 1,
    }),
  );
  expect(crewResult.accepted).toBe(true);
  site!.progress = site!.workRequired;
  state.clock = { ...state.clock, tick: parseTick(GAME_HOUR_TICKS) };
  advanceProductSystems(state);
  for (let tick = 0; tick < targetTick; tick += 1) advanceProductSystems(state);
  return serializeSnapshot(state);
}

describe("alpha fixture producer", () => {
  it("produces a fixture with the current simulation producer and validates its invariants", () => {
    const snapshot = buildAlphaSnapshot();
    const parsed = parseSnapshotV3(snapshot);
    if (!parsed.phase2 || !parsed.phase2.contracts)
      throw new Error("Generated alpha fixture has no phase2 state");
    const openContracts = Object.values(parsed.phase2.contracts.contracts).filter(
      (contract) => contract.status === "open",
    );
    expect(openContracts.length).toBeGreaterThan(0);
    expect(parsed.phase2.buildings.every((building) => building.parcelIds.length > 0)).toBe(true);
    expect(parsed.phase2.constructionSites.every((site) => site.parcelIds.length > 0)).toBe(true);
  });

  /**
   * Regresión del playtest del 2026-12-11: este test reescribía el golden en cada ejecución y
   * rompía `game-setup.test.ts` por orden de ejecución (el golden es a la vez artefacto histórico).
   * Ahora el golden sólo se toca con la regeneración deliberada (`pnpm game:fixture:update`).
   */
  it("never touches the versioned golden unless ALPHA_FIXTURE_UPDATE=1 is set", () => {
    const before = readFileSync(fixturePath, "utf8");
    const snapshot = buildAlphaSnapshot();
    const regenerated = `${JSON.stringify(snapshot, null, 2)}\n`;
    if (process.env.ALPHA_FIXTURE_UPDATE === "1") {
      writeFileSync(fixturePath, regenerated);
      expect(readFileSync(fixturePath, "utf8")).toBe(regenerated);
      return;
    }
    expect(readFileSync(fixturePath, "utf8")).toBe(before);
  });
});
