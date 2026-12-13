import { describe, expect, it } from "vitest";

import { parseBuildingId, parseMoney, parseTick, type Building } from "@landlord/shared";
import {
  BUILDING_DEFINITIONS,
  GAME_DAY_TICKS,
  GAME_MONTH_TICKS,
  RIVAL_AI_POLICY,
  RIVAL_ORGANIZATION_ID,
} from "./game-data";
import { createInitialState, type GameState } from "./state";
import { advanceProductSystems } from "./systems";

function addVacantRivalPortfolio(state: GameState) {
  const districtId = state.organizationBases.get(RIVAL_ORGANIZATION_ID)!.districtId;
  const parcels = [...state.phase2.parcels.values()]
    .filter((parcel) => parcel.districtId === districtId)
    .sort((left, right) => left.id.localeCompare(right.id));
  const buildings: Building[] = [];
  for (const [index, type] of ["workshop", "courtyard_home"].entries()) {
    const parcel = parcels[index]!;
    parcel.ownerOrganizationId = RIVAL_ORGANIZATION_ID;
    const building: Building = {
      id: parseBuildingId(`building_${String(index + 1).padStart(8, "0")}`),
      parcelIds: [parcel.id],
      districtId,
      ownerOrganizationId: RIVAL_ORGANIZATION_ID,
      type: type as Building["type"],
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
    state.phase2.buildings.set(building.id, building);
    buildings.push(building);
  }
  const idleOwnedParcel = parcels[2]!;
  idleOwnedParcel.ownerOrganizationId = RIVAL_ORGANIZATION_ID;
  const availableParcel = parcels.find((parcel) => parcel.ownerOrganizationId === null)!;
  state.phase2.tenants.clear();
  return { buildings, idleOwnedParcel, availableParcel };
}

function stressedPortfolio(profile: "conservative" | "expansionist" = "conservative") {
  const state = createInitialState(17);
  const portfolio = addVacantRivalPortfolio(state);
  state.phase2.rivalAi.strategyProfile = profile;
  state.phase2.rivalAi.cooldownUntilTick = parseTick(0);
  state.phase2.balances.set(RIVAL_ORGANIZATION_ID, parseMoney(4000));
  // Dos cierres mensuales ya transcurrieron; la IA evalúa su cartera en el siguiente día.
  state.clock = { ...state.clock, tick: parseTick(GAME_MONTH_TICKS * 2 + GAME_DAY_TICKS) };
  return { state, ...portfolio };
}

describe("adaptación económica rival", () => {
  it.each(["conservative", "expansionist"] as const)(
    "liquida suelo ocioso ante vacancia persistente para el perfil %s",
    (profile) => {
      const { state, buildings, idleOwnedParcel, availableParcel } = stressedPortfolio(profile);
      const startingCash = state.phase2.balances.get(RIVAL_ORGANIZATION_ID)!;
      const salePrice = Math.floor(
        (idleOwnedParcel.marketValue * RIVAL_AI_POLICY.salePricePercent) / 100,
      );

      advanceProductSystems(state);

      expect(state.phase2.rivalAi.lastAction).toBe("sell_parcel");
      expect(state.phase2.rivalAi.lastFailureCode).toBeNull();
      expect(idleOwnedParcel.ownerOrganizationId).toBeNull();
      expect(availableParcel.ownerOrganizationId).toBeNull();
      expect(state.phase2.balances.get(RIVAL_ORGANIZATION_ID)).toBe(startingCash + salePrice);
      expect(
        [...state.phase2.buildings.values()].filter(
          (building) => building.ownerOrganizationId === RIVAL_ORGANIZATION_ID,
        ),
      ).toHaveLength(2);
      expect(buildings.every((building) => building.tenantIds.length === 0)).toBe(true);
    },
  );

  it("no compra ni construye otra promoción y no repite la venta al día siguiente", () => {
    const { state, idleOwnedParcel, availableParcel } = stressedPortfolio();
    advanceProductSystems(state);
    const cashAfterSale = state.phase2.balances.get(RIVAL_ORGANIZATION_ID);
    const buildingsAfterSale = [...state.phase2.buildings.values()].filter(
      (building) => building.ownerOrganizationId === RIVAL_ORGANIZATION_ID,
    ).length;

    state.clock = { ...state.clock, tick: parseTick(state.clock.tick + GAME_DAY_TICKS) };
    advanceProductSystems(state);

    expect(idleOwnedParcel.ownerOrganizationId).toBeNull();
    expect(availableParcel.ownerOrganizationId).toBeNull();
    const recoverySales = state.phase2.transactions.filter(
      (transaction) =>
        transaction.organizationId === RIVAL_ORGANIZATION_ID &&
        transaction.cause === "asset_sale" &&
        transaction.direction === "credit",
    );
    expect(recoverySales).toHaveLength(1);
    expect(
      [...state.phase2.buildings.values()].filter(
        (building) => building.ownerOrganizationId === RIVAL_ORGANIZATION_ID,
      ),
    ).toHaveLength(buildingsAfterSale);
    expect(state.phase2.balances.get(RIVAL_ORGANIZATION_ID)).toBe(cashAfterSale);
  });

  it("mantiene el resultado de la misma semilla en una campaña sin exceso persistente", () => {
    const state = createInitialState(17);
    const monthly: Array<{
      buildings: number;
      slots: number;
      occupied: number;
      cash: number;
      debt: number;
    }> = [];
    for (let tick = 0; tick < GAME_MONTH_TICKS * 6; tick += 1) {
      advanceProductSystems(state);
      if (state.clock.tick === (monthly.length + 1) * GAME_MONTH_TICKS) {
        const buildings = [...state.phase2.buildings.values()].filter(
          (building) =>
            building.ownerOrganizationId === RIVAL_ORGANIZATION_ID &&
            building.state === "operational",
        );
        const slots = buildings.reduce(
          (total, building) => total + BUILDING_DEFINITIONS[building.type].capacity,
          0,
        );
        const debt = [...state.phase2.loans.values()]
          .filter(
            (loan) =>
              loan.borrowerOrganizationId === RIVAL_ORGANIZATION_ID &&
              ["active", "delinquent"].includes(loan.status),
          )
          .reduce((total, loan) => total + loan.outstandingPrincipal, 0);
        monthly.push({
          buildings: buildings.length,
          slots,
          occupied: buildings.reduce((total, building) => total + building.tenantIds.length, 0),
          cash: state.phase2.balances.get(RIVAL_ORGANIZATION_ID) ?? 0,
          debt,
        });
      }
    }

    expect(monthly).toEqual([
      { buildings: 2, slots: 4, occupied: 0, cash: 2852, debt: 0 },
      { buildings: 2, slots: 4, occupied: 4, cash: 2824, debt: 0 },
      { buildings: 3, slots: 6, occupied: 4, cash: 220, debt: 600 },
      // The corrected schedule settles each installment at the next monthly close.
      { buildings: 3, slots: 6, occupied: 6, cash: 777, debt: 550 },
      { buildings: 3, slots: 6, occupied: 6, cash: 1621, debt: 500 },
      { buildings: 3, slots: 6, occupied: 6, cash: 2245, debt: 450 },
    ]);
  }, 60_000);
});
