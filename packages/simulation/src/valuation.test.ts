import { describe, expect, it } from "vitest";

import {
  parseCommandId,
  parseLoanId,
  parseMoney,
  parseOrganizationId,
  parseParcelId,
  parsePersonId,
  parseTick,
} from "@landlord/shared";
import { dispatchProductCommand } from "./commands";
import {
  CAMPAIGN_POLICY,
  GAME_MONTH_TICKS,
  PLAYER_ORGANIZATION_ID,
  RIVAL_ORGANIZATION_ID,
} from "./game-data";
import { createViewProjection } from "./projection";
import { restoreStateFromSnapshot, serializeSnapshot } from "./snapshot";
import { createInitialState } from "./state";
import { calculateOrganizationValuation } from "./valuation";

const actor = parsePersonId("person_00000001");

function commandId(value: number) {
  return parseCommandId(`valuation-${value}`);
}

describe("valoración común de organizaciones", () => {
  it("usa el mismo patrimonio en resumen financiero y campaña, con desglose trazable", () => {
    const state = createInitialState(2);
    state.clock = {
      ...state.clock,
      tick: parseTick(CAMPAIGN_POLICY.lengthMonths * GAME_MONTH_TICKS),
    };
    state.phase2.balances.set(PLAYER_ORGANIZATION_ID, parseMoney(20_000));
    state.phase2.balances.set(RIVAL_ORGANIZATION_ID, parseMoney(17_000));
    state.phase2.inventories.get(RIVAL_ORGANIZATION_ID)!.cement = 3;

    const projection = createViewProjection(state, true);
    const financials = projection.economy!.financials;
    const score = projection.economy!.campaign.score!;
    expect(financials.valuation).toEqual(score.player.valuation);
    expect(financials.equity).toBe(score.player.equity);
    expect(score.player.valuation!.assets).toBe(
      score.player.valuation!.cash +
        score.player.valuation!.inventory +
        score.player.valuation!.land +
        score.player.valuation!.improvements,
    );
    expect(score.rival.valuation!.inventory).toBeGreaterThan(0);
    expect(score.rival.equity).toBe(
      score.rival.valuation!.assets - score.rival.valuation!.liabilities,
    );
  });

  it("no publica caja ni patrimonio del rival antes del cierre", () => {
    const state = createInitialState(3);
    state.phase2.balances.set(RIVAL_ORGANIZATION_ID, parseMoney(987_654));
    const projection = createViewProjection(state, true);
    expect(projection.economy!.campaign.score).toBeNull();
    expect(JSON.stringify(projection)).not.toContain("987654");
  });

  it("valora materiales al mismo precio efectivo que se paga, incluso con descuento", () => {
    const state = createInitialState(4);
    state.phase2.inventories.set(PLAYER_ORGANIZATION_ID, {
      cement: 0,
      brick: 0,
      steel: 0,
      capacity: 100,
    });
    state.phase2.ordinance = {
      ...state.phase2.ordinance,
      status: "active",
      materialCostModifierPercent: -20,
    };
    const before = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    const result = dispatchProductCommand(state, {
      commandId: commandId(1),
      issuedByPersonId: actor,
      actingAsOrganizationId: PLAYER_ORGANIZATION_ID,
      type: "BuyMaterials",
      payload: { resource: "cement", amount: 2 },
    });
    expect(result.accepted).toBe(true);
    const after = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    expect(after.equity).toBe(before.equity);
  });

  it("iniciar una obra no añade valor de venta futuro ni vuelve a contar el suelo", () => {
    const state = createInitialState(11);
    const parcelId = parseParcelId("parcel_00000001");
    const before = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    const purchase = dispatchProductCommand(state, {
      commandId: commandId(2),
      issuedByPersonId: actor,
      actingAsOrganizationId: PLAYER_ORGANIZATION_ID,
      type: "BuyParcel",
      payload: { parcelId },
    });
    expect(purchase.accepted).toBe(true);
    const afterPurchase = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    expect(afterPurchase.equity).toBeLessThanOrEqual(before.equity);

    const construction = dispatchProductCommand(state, {
      commandId: commandId(3),
      issuedByPersonId: actor,
      actingAsOrganizationId: PLAYER_ORGANIZATION_ID,
      type: "StartConstruction",
      payload: { parcelIds: [parcelId], buildingType: "courtyard_home" },
    });
    expect(construction.accepted).toBe(true);
    const afterStart = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    expect(state.phase2.constructionSites.size).toBe(1);
    expect(afterStart.equity).toBeLessThanOrEqual(afterPurchase.equity);
    expect(afterStart.land).toBe(afterPurchase.land);
    expect(afterStart.improvements).toBe(afterPurchase.improvements);
  });

  it("reduce mejoras por deterioro y excluye la ruina sin borrar el suelo", () => {
    const state = createInitialState(5);
    const building = [...state.phase2.buildings.values()].find((entry) => entry.state !== "ruin")!;
    const parcel = state.phase2.parcels.get(building.parcelIds[0]!)!;
    building.ownerOrganizationId = PLAYER_ORGANIZATION_ID;
    building.type = "row_house";
    building.state = "operational";
    parcel.ownerOrganizationId = PLAYER_ORGANIZATION_ID;
    building.condition = 80;
    const maintained = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    building.condition = 60;
    const deteriorated = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    expect(deteriorated.improvements).toBeLessThan(maintained.improvements);
    building.state = "ruin";
    const ruined = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    expect(ruined.improvements).toBe(0);
    expect(ruined.land).toBe(deteriorated.land);
  });

  it("resta el principal vivo de la deuda y no resta un préstamo pagado", () => {
    const state = createInitialState(6);
    const before = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    state.phase2.loans.set(parseLoanId("loan_00000001"), {
      id: parseLoanId("loan_00000001"),
      borrowerOrganizationId: PLAYER_ORGANIZATION_ID,
      lenderOrganizationId: parseOrganizationId("org_00000003"),
      principal: parseMoney(900),
      outstandingPrincipal: parseMoney(600),
      annualInterestRateBps: 900,
      termMonths: 12,
      remainingMonths: 8,
      collateralParcelId: parseParcelId("parcel_00000001"),
      status: "active",
      offeredAtTick: parseTick(0),
      acceptedAtTick: parseTick(0),
      nextPaymentTick: parseTick(GAME_MONTH_TICKS),
      missedPayments: 0,
    });
    const indebted = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    expect(indebted.liabilities).toBe(600);
    expect(indebted.equity).toBe(before.equity - 600);
    state.phase2.loans.get(parseLoanId("loan_00000001"))!.status = "paid_off";
    expect(calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID).liabilities).toBe(0);
  });

  it("conserva la valoración al serializar y restaurar el snapshot existente", () => {
    const state = createInitialState(8);
    const before = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
    const restored = restoreStateFromSnapshot(serializeSnapshot(state));
    expect(calculateOrganizationValuation(restored, PLAYER_ORGANIZATION_ID)).toEqual(before);
  });
});
