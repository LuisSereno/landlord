import { describe, expect, it } from "vitest";
import {
  parseBlockId,
  parseCommandId,
  parseMoney,
  parseOrganizationId,
  parseParcelId,
  parsePersonId,
  type GridCell,
  type Parcel,
  type ProductCommand,
} from "@landlord/shared";
import { createInitialState } from "./state";
import { BUILDING_DEFINITIONS } from "./game-data";
import { DEVELOPMENT_CODES } from "./development-codes";
import { developmentAvailabilityFor } from "./development-placement";
import { enumeratePurchasableDevelopmentSites } from "./development-site";
import { developmentPlacementCandidatesFor } from "./development-placement";
import { districtObstacles, interactionCellCandidates } from "./district-obstacles";
import { findDeterministicPath } from "./navigation";
import { PLAYER_HOME_DISTRICT_ID, RIVAL_HOME_DISTRICT_ID } from "./city";
import { dispatchProductCommand } from "./commands";
import { serializeSnapshot, restoreStateFromSnapshot } from "./snapshot";
import { advanceProductSystems } from "./systems";
import { districtRoute, gatewayCell, TRANSFER_TICKS_PER_COST } from "./transfers";
import { districtIdForSlot } from "./city";
import { createViewProjection } from "./projection";
import { credit } from "./ledger";

const PLAYERS = [
  { organizationId: parseOrganizationId("org_00000001"), districtId: PLAYER_HOME_DISTRICT_ID },
  { organizationId: parseOrganizationId("org_00000002"), districtId: RIVAL_HOME_DISTRICT_ID },
] as const;

function rectangle(x: number, y: number, width: number, height: number): GridCell[] {
  const cells: GridCell[] = [];
  for (let row = 0; row < height; row += 1)
    for (let column = 0; column < width; column += 1) cells.push({ x: x + column, y: y + row });
  return cells;
}

function headquartersParcel(
  id: string,
  cells: GridCell[],
  ownerOrganizationId: Parcel["ownerOrganizationId"],
  developmentCodeId: Parcel["developmentCodeId"] = DEVELOPMENT_CODES.mixed_core_5f!.id,
): Parcel {
  return {
    id: parseParcelId(id),
    districtId: PLAYER_HOME_DISTRICT_ID,
    blockId: parseBlockId("block_00000001"),
    cells,
    anchorCell: cells[0]!,
    roadFrontages: [{ roadSegmentId: "road_fixture", cells: [cells[0]!] }],
    disposition: "marketable",
    baseLandValue: parseMoney(100),
    marketValue: parseMoney(100),
    developmentCodeId,
    currentUses: [],
    ownerOrganizationId,
    productionSuitability: { cement: 100, brick: 100, steel: 100 },
  };
}

function headquartersState(first: Parcel, second: Parcel) {
  const state = createInitialState(1);
  state.phase2.parcels.clear();
  state.phase2.parcels.set(first.id, first);
  state.phase2.parcels.set(second.id, second);
  return state;
}

describe("organization headquarters", () => {
  it("publica una cartera de organización que incluye parcelas de otros distritos", () => {
    const state = createInitialState(9);
    const organizationId = PLAYERS[0].organizationId;
    const farParcel = [...state.phase2.parcels.values()].find(
      (parcel) =>
        parcel.districtId !== PLAYER_HOME_DISTRICT_ID && parcel.ownerOrganizationId === null,
    )!;
    farParcel.ownerOrganizationId = organizationId;
    const view = createViewProjection(state, true, PLAYER_HOME_DISTRICT_ID);
    const localCount = view.economy!.parcels.filter(
      (parcel) => parcel.ownerOrganizationId === organizationId,
    ).length;
    const globalCount = [...state.phase2.parcels.values()].filter(
      (parcel) => parcel.ownerOrganizationId === organizationId,
    ).length;
    expect(view.economy!.organizationOverview?.organizationId).toBe(organizationId);
    expect(view.economy!.organizationOverview?.parcels).toBe(globalCount);
    expect(globalCount).toBeGreaterThan(localCount);
  });

  it("no registra un préstamo recibido como gasto del mes", () => {
    const state = createInitialState(9);
    const organizationId = PLAYERS[0].organizationId;
    const before = createViewProjection(state, true).economy!.financials.period;
    expect(credit(state, organizationId, parseMoney(500), "loan_disbursement", "loan-test")).toBe(
      true,
    );
    const after = createViewProjection(state, true).economy!.financials.period;
    expect(after.income).toBe(before.income);
    expect(after.expenses).toBe(before.expenses);
    expect(after.netIncome).toBe(before.netIncome);
  });
  it("rechaza 61+16 celdas cuando ninguna huella legal ocupa ambas parcelas", () => {
    const organizationId = PLAYERS[0].organizationId;
    const strip = headquartersParcel(
      "parcel_00000001",
      Array.from({ length: 61 }, (_, y) => ({ x: 20, y })),
      organizationId,
    );
    const block = headquartersParcel("parcel_00000002", rectangle(21, 0, 16, 1), organizationId);
    const state = headquartersState(strip, block);
    expect(strip.cells).toHaveLength(61);
    expect(block.cells).toHaveLength(16);
    expect(
      developmentAvailabilityFor(state, {
        districtId: PLAYER_HOME_DISTRICT_ID,
        anchorParcelId: strip.id,
        buildingType: "headquarters",
        organizationId,
      }),
    ).toMatchObject({ available: false, rejection: "NO_BUILDABLE_ENVELOPE" });
  });

  it("acepta 61+16 celdas comprables cuando la geometría sí permite una huella compartida", () => {
    const organizationId = PLAYERS[0].organizationId;
    const large = headquartersParcel(
      "parcel_00000001",
      [...rectangle(20, 10, 4, 15), { x: 24, y: 10 }],
      organizationId,
    );
    const purchasable = headquartersParcel("parcel_00000002", rectangle(20, 6, 4, 4), null);
    const state = headquartersState(large, purchasable);
    expect(
      developmentAvailabilityFor(state, {
        districtId: PLAYER_HOME_DISTRICT_ID,
        anchorParcelId: large.id,
        buildingType: "headquarters",
        organizationId,
      }),
    ).toMatchObject({
      available: true,
      parcelIds: [large.id, purchasable.id],
      purchaseParcelIds: [purchasable.id],
      acquisitionCost: 102,
      rejection: null,
    });
  });

  it("distingue códigos de la misma familia y solares separados por una calle", () => {
    const organizationId = PLAYERS[0].organizationId;
    const anchor = headquartersParcel("parcel_00000001", rectangle(20, 10, 4, 15), organizationId);
    const otherCode = headquartersParcel(
      "parcel_00000002",
      rectangle(20, 6, 4, 4),
      organizationId,
      DEVELOPMENT_CODES.commercial_corridor_4f!.id,
    );
    const mixedState = headquartersState(anchor, otherCode);
    expect(
      developmentAvailabilityFor(mixedState, {
        districtId: PLAYER_HOME_DISTRICT_ID,
        anchorParcelId: anchor.id,
        buildingType: "headquarters",
        organizationId,
      }).rejection,
    ).toBe("MIXED_DEVELOPMENT_CODES");

    const separated = headquartersParcel("parcel_00000002", rectangle(25, 6, 4, 4), organizationId);
    const separatedState = headquartersState(anchor, separated);
    expect(
      developmentAvailabilityFor(separatedState, {
        districtId: PLAYER_HOME_DISTRICT_ID,
        anchorParcelId: anchor.id,
        buildingType: "headquarters",
        organizationId,
      }).rejection,
    ).toBe("PARCELS_NOT_EDGE_CONTIGUOUS");
  });

  it("keeps at least one legal, reachable headquarters site in both initial districts across 60 seeds", () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const state = createInitialState(seed);
      for (const player of PLAYERS) {
        const parcelSets = enumeratePurchasableDevelopmentSites({
          state,
          definition: BUILDING_DEFINITIONS.headquarters,
          districtIds: new Set([player.districtId]),
        });
        expect(
          parcelSets.length,
          `seed ${seed}, ${player.districtId}: parcelas contiguas`,
        ).toBeGreaterThan(0);
        let placed = false;
        for (const parcelIds of parcelSets) {
          for (const parcelId of parcelIds)
            state.phase2.parcels.get(parcelId)!.ownerOrganizationId = player.organizationId;
          const placement = developmentPlacementCandidatesFor(state, {
            districtId: player.districtId,
            parcelIds,
            buildingType: "headquarters",
            organizationId: player.organizationId,
          });
          const footprint = placement.candidates[0]?.footprintCells;
          if (!footprint) continue;
          const obstacles = districtObstacles(state, player.districtId);
          const blocked = new Set(obstacles.impassable);
          for (const cell of footprint) blocked.add(`${cell.x}:${cell.y}`);
          const accesses = interactionCellCandidates(
            footprint,
            { occupied: new Set(), impassable: blocked },
            64,
            64,
          );
          const provisional = state.organizationBases.get(
            player.organizationId,
          )!.serviceEntranceCell;
          const service = accesses.find(
            (cell) =>
              (cell.x === provisional.x && cell.y === provisional.y) ||
              findDeterministicPath(provisional, cell, blocked).length > 0,
          );
          if (service) {
            placed = true;
            break;
          }
        }
        expect(placed, `seed ${seed}, ${player.districtId}: colocación legal y acceso`).toBe(true);
      }
    }
  }, 120_000);

  it("defines a non-rent headquarters with the agreed footprint, cost, materials, and work", () => {
    expect(BUILDING_DEFINITIONS.headquarters).toMatchObject({
      type: "headquarters",
      cost: 4500,
      workRequired: 96,
      capacity: 0,
      baseRent: 0,
      resources: { cement: 4, brick: 8, steel: 2 },
      preferredFootprint: { width: 4, height: 2 },
      siteRequirements: {
        requiredParcels: 2,
        minCombinedAreaCells: 16,
        requireEdgeContiguous: true,
      },
    });
  });

  it("requires a chosen architecture, charges the company, enforces uniqueness, and saves the variant", () => {
    const state = createInitialState(1);
    const organizationId = PLAYERS[0].organizationId;
    const parcelIds = enumeratePurchasableDevelopmentSites({
      state,
      definition: BUILDING_DEFINITIONS.headquarters,
      districtIds: new Set([PLAYER_HOME_DISTRICT_ID]),
    }).find((ids) => {
      for (const id of ids) state.phase2.parcels.get(id)!.ownerOrganizationId = organizationId;
      return (
        developmentPlacementCandidatesFor(state, {
          districtId: PLAYER_HOME_DISTRICT_ID,
          parcelIds: ids,
          buildingType: "headquarters",
          organizationId,
        }).candidates.length > 0
      );
    })!;
    const balance = state.phase2.balances.get(organizationId)!;
    const inventory = state.phase2.inventories.get(organizationId)!;
    const submit = (id: string, variantId?: "cupola" | "courtyard") =>
      dispatchProductCommand(state, {
        commandId: parseCommandId(id),
        issuedByPersonId: parsePersonId("person_00000001"),
        actingAsOrganizationId: organizationId,
        type: "StartConstruction",
        payload: {
          parcelIds,
          buildingType: "headquarters",
          ...(variantId ? { headquartersVariantId: variantId } : {}),
        },
      } as Extract<ProductCommand, { type: "StartConstruction" }>);

    expect(submit("headquarters-missing-variant")).toMatchObject({
      accepted: false,
      code: "INVALID_BUILDING_VARIANT",
    });
    expect(submit("headquarters-cupola", "cupola").accepted).toBe(true);
    const site = [...state.phase2.constructionSites.values()].find(
      (entry) => entry.buildingType === "headquarters",
    )!;
    expect(site.headquartersVariantId).toBe("cupola");
    expect(site.headquartersAccess?.service).toBeDefined();
    expect(state.phase2.balances.get(organizationId)).toBe(balance - 4500);
    expect(inventory).toMatchObject({ cement: 4, brick: 8, steel: 4 });
    expect(submit("headquarters-duplicate", "courtyard")).toMatchObject({
      accepted: false,
      code: "BUILDING_CAPACITY_FULL",
    });

    const restored = restoreStateFromSnapshot(serializeSnapshot(state));
    const restoredSite = [...restored.phase2.constructionSites.values()].find(
      (entry) => entry.buildingType === "headquarters",
    )!;
    expect(restoredSite.headquartersVariantId).toBe("cupola");
    expect(restoredSite.headquartersAccess).toEqual(site.headquartersAccess);
    expect(restored.organizationBases.get(organizationId)?.provisional).toBe(true);
  });

  it("resumes and completes an interdistrital base return after loading a save", () => {
    const state = createInitialState(9);
    const agent = [...state.agents.values()].find(
      (entry) => entry.organizationId === PLAYERS[0].organizationId,
    )!;
    const farDistrict = districtIdForSlot(2, 2);
    const route = districtRoute(state, farDistrict, PLAYERS[0].districtId)!;
    const entry = gatewayCell(state, farDistrict, route.route[0]!)!;
    agent.districtId = farDistrict;
    agent.cell = entry;
    agent.atBase = false;
    agent.returningToBase = true;
    agent.task = null;

    const restored = restoreStateFromSnapshot(serializeSnapshot(state));
    const returning = restored.agents.get(agent.id)!;
    const transferTicks = route.cost * TRANSFER_TICKS_PER_COST + 2000;
    for (let tick = 0; tick < transferTicks && returning.returningToBase; tick += 1)
      advanceProductSystems(restored);

    expect(returning.districtId).toBe(PLAYERS[0].districtId);
    expect(
      returning.returningToBase,
      JSON.stringify({
        cell: returning.cell,
        target: returning.target,
        path: returning.path,
        task: returning.task,
        travel: returning.travel,
      }),
    ).toBe(false);
    expect(returning.atBase).toBe(true);
    expect(returning.task).toBeNull();
  });
});
