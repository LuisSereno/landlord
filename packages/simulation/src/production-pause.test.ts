import {
  parseBuildingId,
  parseCommandId,
  parseFacilityId,
  parseMoney,
  parseOrganizationId,
  parsePersonId,
  parseTick,
  type ProductCommand,
} from "@landlord/shared";
import { describe, expect, it } from "vitest";

import { dispatchProductCommand } from "./commands";
import { PLAYER_HOME_DISTRICT_ID } from "./city";
import { GAME_HOUR_TICKS, PLAYER_ORGANIZATION_ID } from "./game-data";
import { createInitialState, type GameState } from "./state";
import { advanceProductSystems } from "./systems";

/**
 * WP-6c (decisión del 2026-12-12): la producción arranca sola, pero puede detenerse para no quemar
 * caja en materiales que no se van a usar. Detener congela el ciclo y no cobra el coste operativo;
 * reanudar retoma el progreso donde quedó. Los guardados sin el campo cargan con producción en marcha.
 */

const actor = parsePersonId("person_00000001");
const organization = PLAYER_ORGANIZATION_ID as ProductCommand["actingAsOrganizationId"];

function command<T extends ProductCommand["type"]>(
  id: string,
  type: T,
  payload: Extract<ProductCommand, { type: T }>["payload"],
): Extract<ProductCommand, { type: T }> {
  return {
    commandId: parseCommandId(id),
    issuedByPersonId: actor,
    actingAsOrganizationId: organization,
    type,
    payload,
  } as Extract<ProductCommand, { type: T }>;
}

function stateWithPlant(): { state: GameState; buildingId: string; facilityId: string } {
  const state = createInitialState(1);
  state.phase2.rivalAi.cooldownUntilTick = parseTick(9_000_000);
  const parcel = [...state.phase2.parcels.values()]
    .filter(
      (entry) =>
        entry.disposition === "marketable" &&
        !entry.ownerOrganizationId &&
        entry.districtId === PLAYER_HOME_DISTRICT_ID,
    )
    .sort((left, right) => left.id.localeCompare(right.id))[0]!;
  parcel.ownerOrganizationId = PLAYER_ORGANIZATION_ID;
  const buildingId = parseBuildingId("building_00000001");
  const facilityId = parseFacilityId("facility_00000001");
  state.phase2.facilities.set(facilityId, {
    id: facilityId,
    ownerOrganizationId: PLAYER_ORGANIZATION_ID,
    operational: true,
    cycleProgress: 0,
    cycleLength: 36,
    output: "brick",
    outputAmount: 2,
    investmentCost: parseMoney(0),
    operatingCost: parseMoney(45),
    kind: "physical",
    buildingId,
    suitabilityPercent: 91,
    conditionPercent: 100,
    upgradePercent: 100,
    remainder: 0,
    paused: false,
  });
  state.phase2.buildings.set(buildingId, {
    id: buildingId,
    parcelIds: [parcel.id],
    districtId: parcel.districtId,
    ownerOrganizationId: PLAYER_ORGANIZATION_ID,
    productionFacilityId: facilityId,
    type: "brickworks",
    level: 1,
    condition: 100,
    structuralIntegrity: 100,
    state: "operational",
    upgraded: false,
    orientation: 0,
    floors: 1,
    form: "detached",
    headquartersAccess: null as never,
    footprintCells: [{ ...parcel.anchorCell }],
    tenantId: null,
    tenantIds: [],
    casualtiesTotal: { injured: 0, dead: 0 },
    siteCells: [{ ...parcel.anchorCell }],
  });
  return { state, buildingId: buildingId as never, facilityId: facilityId as never };
}

function advanceHours(state: GameState, hours: number): void {
  for (let tick = 0; tick < hours * GAME_HOUR_TICKS + 1; tick += 1) advanceProductSystems(state);
}

describe("WP-6c · SetProductionPaused", () => {
  it("una planta activa produce y cobra; detenida congela el ciclo y no cobra", () => {
    const { state, buildingId, facilityId } = stateWithPlant() as never as {
      state: GameState;
      buildingId: never;
      facilityId: never;
    };
    const inventory = state.phase2.inventories.get(PLAYER_ORGANIZATION_ID)!;
    const cashBefore = state.phase2.balances.get(PLAYER_ORGANIZATION_ID)!;

    advanceHours(state, 36);
    const plant = state.phase2.facilities.get(facilityId)!;
    expect(inventory.brick).toBeGreaterThan(0);
    expect(state.phase2.balances.get(PLAYER_ORGANIZATION_ID)!).toBeLessThan(cashBefore);
    const bricksAfterFirstCycle = inventory.brick;
    const cashAfterFirstCycle = state.phase2.balances.get(PLAYER_ORGANIZATION_ID)!;
    expect(plant.cycleProgress).toBeLessThan(plant.cycleLength);

    // Detener: ni avanza el ciclo ni cobra.
    const pause = dispatchProductCommand(
      state,
      command("command-pause-1", "SetProductionPaused", { buildingId: buildingId as never, paused: true }),
    );
    expect(pause.accepted).toBe(true);
    advanceHours(state, 36);
    expect(state.phase2.facilities.get(facilityId)!.paused).toBe(true);
    expect(state.phase2.facilities.get(facilityId)!.cycleProgress).toBe(plant.cycleProgress);
    expect(inventory.brick).toBe(bricksAfterFirstCycle);
    expect(state.phase2.balances.get(PLAYER_ORGANIZATION_ID)!).toBe(cashAfterFirstCycle);

    // Reanudar retoma el ciclo donde quedó.
    dispatchProductCommand(
      state,
      command("command-pause-2", "SetProductionPaused", { buildingId: buildingId as never, paused: false }),
    );
    advanceHours(state, 36);
    expect(inventory.brick).toBeGreaterThan(bricksAfterFirstCycle);
  });

  it("sólo el dueño puede detener y una instalación inexistente se rechaza", () => {
    const { state, buildingId } = stateWithPlant();
    const foreign = dispatchProductCommand(state, {
      commandId: parseCommandId("command-pause-3"),
      issuedByPersonId: parsePersonId("person_00000002"),
      actingAsOrganizationId: parseOrganizationId("org_00000002") as ProductCommand["actingAsOrganizationId"],
      type: "SetProductionPaused",
      payload: { buildingId: buildingId as never, paused: true },
    });
    expect(foreign.accepted).toBe(false);
    const missing = dispatchProductCommand(
      state,
      command("command-pause-4", "SetProductionPaused", {
        buildingId: parseBuildingId("building_99999999"),
        paused: true,
      }),
    );
    expect(missing.accepted).toBe(false);
    if (!missing.accepted) expect(missing.code).toBe("BUILDING_NOT_FOUND");
  });
});
