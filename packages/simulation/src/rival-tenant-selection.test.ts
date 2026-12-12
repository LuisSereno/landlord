import { describe, expect, it } from "vitest";

import {
  parseBuildingId,
  parseMoney,
  parseTenantId,
  parseTick,
  type Building,
  type Tenant,
} from "@landlord/shared";
import { GAME_DAY_TICKS, RIVAL_ORGANIZATION_ID } from "./game-data";
import { askingRentFor } from "./housing-market";
import { createInitialState, type GameState } from "./state";
import { advanceProductSystems } from "./systems";

function addRivalBuilding(
  state: GameState,
  id: string,
  type: Building["type"],
  parcelIndex: number,
  insertIntoMap: boolean,
): Building {
  const districtId = state.organizationBases.get(RIVAL_ORGANIZATION_ID)!.districtId;
  const parcel = [...state.phase2.parcels.values()]
    .filter((entry) => entry.districtId === districtId)
    .sort((left, right) => left.id.localeCompare(right.id))[parcelIndex]!;
  parcel.ownerOrganizationId = RIVAL_ORGANIZATION_ID;
  const building: Building = {
    id: parseBuildingId(id),
    parcelIds: [parcel.id],
    districtId,
    ownerOrganizationId: RIVAL_ORGANIZATION_ID,
    type,
    footprintCells: [{ ...parcel.anchorCell }],
    orientation: 0,
    floors: 1,
    form: "detached",
    level: 1,
    condition: 100,
    tenantId: null,
    tenantIds: [],
    upgraded: false,
    structuralIntegrity: 100,
    state: "operational",
    casualtiesTotal: { injured: 0, dead: 0 },
  };
  if (insertIntoMap) state.phase2.buildings.set(building.id, building);
  return building;
}

function scenario({
  profile = "conservative",
  reverseMapOrder = false,
  tenantType = "courtyard_home",
  tenantBudget,
  tenantDistrict = null,
}: {
  profile?: "conservative" | "expansionist";
  reverseMapOrder?: boolean;
  tenantType?: Tenant["preferredBuildingType"];
  tenantBudget?: number;
  tenantDistrict?: string | null;
} = {}) {
  const state = createInitialState(117);
  state.phase2.rivalAi.strategyProfile = profile;
  state.phase2.rivalAi.cooldownUntilTick = parseTick(0);
  state.phase2.balances.set(RIVAL_ORGANIZATION_ID, parseMoney(100_000));
  state.phase2.tenants.clear();
  const workshop = addRivalBuilding(state, "building_00000001", "workshop", 0, !reverseMapOrder);
  const housing = addRivalBuilding(
    state,
    "building_00000002",
    "courtyard_home",
    1,
    reverseMapOrder,
  );
  const tenant: Tenant = {
    id: parseTenantId("tenant_00000001"),
    profile: "household",
    budget: parseMoney(tenantBudget ?? 1000),
    preferredBuildingType: tenantType,
    activeContractBuildingId: null,
    marketDistrictId: tenantDistrict as never,
    satisfaction: 70,
    leaseRemaining: 0,
    status: "available",
    size: 3,
    segmentId: "household",
    searchMonths: 0,
    incomeFactorPercent: 100,
    origin: "authored",
  };
  state.phase2.tenants.set(tenant.id, tenant);
  if (reverseMapOrder) {
    state.phase2.buildings.set(workshop.id, workshop);
  } else {
    state.phase2.buildings.set(housing.id, housing);
  }
  const housingRent = askingRentFor(state, housing);
  state.clock = { ...state.clock, tick: parseTick(GAME_DAY_TICKS) };
  advanceProductSystems(state);
  return { state, workshop, housing, tenant, housingRent };
}

describe("selección de inquilinos del rival", () => {
  it.each([
    ["conservative", false],
    ["conservative", true],
    ["expansionist", false],
    ["expansionist", true],
  ] as const)(
    "encuentra la vivienda compatible con perfil %s y orden inverso=%s",
    (profile, reverseMapOrder) => {
      const result = scenario({ profile, reverseMapOrder });

      expect(result.state.phase2.rivalAi.lastAction).toBe("assign_tenant");
      expect(result.housing.tenantIds).toEqual([result.tenant.id]);
      expect(result.workshop.tenantIds).toEqual([]);
      expect(result.tenant.activeContractBuildingId).toBe(result.housing.id);
      expect(result.tenant.budget).toBeGreaterThanOrEqual(result.housingRent);
      expect(result.state.phase2.tenants.size).toBe(1);
      expect(result.state.phase2.rivalAi.lastFailureCode).toBeNull();
      expect(result.state.phase2.balances.get(RIVAL_ORGANIZATION_ID)).toBe(parseMoney(100_000));

      const reordered = scenario({ profile, reverseMapOrder: !reverseMapOrder });
      expect(reordered.state.phase2.rivalAi.lastAction).toBe(
        result.state.phase2.rivalAi.lastAction,
      );
      expect(reordered.tenant.activeContractBuildingId).toBe(
        result.tenant.activeContractBuildingId,
      );
    },
  );

  it("no asigna si el hogar no puede pagar o está vinculado a otro distrito", () => {
    const base = scenario({ tenantBudget: 0 });
    expect(base.housing.tenantIds).toEqual([]);
    expect(base.tenant.activeContractBuildingId).toBeNull();

    const incompatible = scenario({ tenantType: "cement_plant" });
    expect(incompatible.housing.tenantIds).toEqual([]);
    expect(incompatible.workshop.tenantIds).toEqual([]);
    expect(incompatible.state.phase2.tenants.size).toBe(1);

    const state = createInitialState(117);
    const otherDistrict = [...state.world.city.districtIds].find(
      (districtId) => districtId !== state.organizationBases.get(RIVAL_ORGANIZATION_ID)!.districtId,
    )!;
    const districtBound = scenario({ tenantDistrict: otherDistrict });
    expect(districtBound.housing.tenantIds).toEqual([]);
    expect(districtBound.tenant.activeContractBuildingId).toBeNull();
  });
});
