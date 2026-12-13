import { PLAYER_HOME_DISTRICT_ID, RIVAL_HOME_DISTRICT_ID } from "./city";
import { describe, expect, it } from "vitest";

import {
  parseCommandId,
  parseCrewId,
  parseDistrictId,
  parseFacilityId,
  parseLoanId,
  parseMoney,
  parseOrganizationId,
  parseParcelId,
  parsePersonId,
  parseTick,
  viewProjectionV3Schema,
} from "@landlord/shared";
import { dispatchPlaceTestStructure, dispatchProductCommand } from "./commands";
import { activateMacroEvent } from "./macro-events";
import { createViewProjection } from "./projection";
import { createInitialState } from "./state";
import { BUILDING_DEFINITIONS, MOVEMENT_TICKS_PER_CELL, PLAYER_ORGANIZATION_ID } from "./game-data";

/**
 * Rutas (`$..a.b[0]`) de un valor plano. Compara lo que el motor produce contra lo que el esquema
 * devuelve: `z.object` recorta en silencio lo que no está declarado, y un recorte en el viaje
 * worker→UI no da un error, da una cuadrilla que no se mueve.
 */
function keyPaths(value: unknown, prefix = "$"): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => keyPaths(item, `${prefix}[${index}]`));
  }
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => keyPaths(item, `${prefix}.${key}`));
  }
  return [prefix];
}

describe("simulation view projection", () => {
  it("projects confirmed state in stable entity order", () => {
    const state = createInitialState(1);
    dispatchPlaceTestStructure(state, {
      commandId: parseCommandId("command-1"),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "PlaceTestStructure",
      payload: { districtId: PLAYER_HOME_DISTRICT_ID, cell: { x: 3, y: 4 } },
    });
    const projection = createViewProjection(state);
    expect(projection).toMatchObject({
      projectionVersion: 3,
      tick: 0,
      observedDistrictId: PLAYER_HOME_DISTRICT_ID,
      map: expect.objectContaining({ width: 64, height: 64, roads: expect.any(Object) }),
      structures: [
        { id: "structure_00000001", ownerOrganizationId: "org_00000001", cell: { x: 3, y: 4 } },
      ],
    });
    expect(projection.city.districts).toHaveLength(9);
    expect(projection.city.districts.map((district) => district.name)).toContain(
      "Barrio del Umbral",
    );
    /**
     * V.k.1 · el roster inicial son 8 agentes propios en el distrito del jugador y 8 rivales en el
     * suyo; `cell` es una coordenada LOCAL a `Agent.districtId`, así que la lista publicada es sólo
     * la mitad local. Antes se publicaban los 16 y el blitter los pintaba todos encima de la ciudad
     * jugada.
     */
    expect(projection.agents).toHaveLength(8);
  });

  it("publishes only the player's crew transfer availability, targets and arrival tick", () => {
    const state = createInitialState(17);
    const crew = state.phase2.crews.get(parseCrewId("crew_00000001"))!;
    const initial = createViewProjection(state, true);
    const projectedCrew = initial.economy!.crews.find((entry) => entry.id === crew.id)!;
    expect(projectedCrew).toMatchObject({
      districtId: PLAYER_HOME_DISTRICT_ID,
      travel: null,
      availableForTransfer: true,
    });
    expect(projectedCrew.transferDestinationIds).toContain(RIVAL_HOME_DISTRICT_ID);
    expect(projectedCrew.transferDestinationIds).not.toContain(PLAYER_HOME_DISTRICT_ID);
    expect(
      initial.economy!.crews.every((entry) => entry.organizationId === PLAYER_ORGANIZATION_ID),
    ).toBe(true);

    dispatchProductCommand(state, {
      commandId: parseCommandId("projection-transfer"),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: PLAYER_ORGANIZATION_ID,
      type: "TransferCrew",
      payload: {
        crewId: crew.id,
        toDistrictId: parseDistrictId(RIVAL_HOME_DISTRICT_ID),
      },
    });
    const authoritativeArrivalTick = Number(
      state.agents.get(crew.supervisorAgentId)!.travel!.arriveAtTick,
    );
    const travelling = createViewProjection(state, true);
    const travellingCrew = travelling.economy!.crews.find((entry) => entry.id === crew.id)!;
    expect(travellingCrew.availableForTransfer).toBe(false);
    expect(travellingCrew.transferDestinationIds).toEqual([]);
    expect(travellingCrew.travel).toMatchObject({
      toDistrictId: RIVAL_HOME_DISTRICT_ID,
      arriveAtTick: authoritativeArrivalTick,
    });
    expect(() => viewProjectionV3Schema.parse(travelling)).not.toThrow();
  });

  it("projects a signed period result and a conservative financial position", () => {
    const state = createInitialState(2);
    const initial = createViewProjection(state, true);
    expect(initial.economy?.financials).toMatchObject({
      assets: 14560,
      liabilities: 0,
      equity: 14560,
      period: { month: 1, income: 0, expenses: 0, netIncome: 0, cashFlow: 0 },
      forecast: { income: 0, expenses: 0, netCashFlow: 0, closingCash: 12000, shortfall: 0 },
    });

    dispatchProductCommand(state, {
      commandId: parseCommandId("finance-buy"),
      issuedByPersonId: parsePersonId("person_00000001"),
      actingAsOrganizationId: parseOrganizationId("org_00000001"),
      type: "BuyParcel",
      payload: { parcelId: parseParcelId("parcel_00000005") },
    });
    const afterPurchase = createViewProjection(state, true);
    expect(afterPurchase.economy?.financials).toMatchObject({
      assets: 14548,
      liabilities: 0,
      equity: 14548,
      period: { expenses: 812, netIncome: -812, cashFlow: -812 },
    });
    expect(() => viewProjectionV3Schema.parse(afterPurchase)).not.toThrow();
  });

  it("projects authoritative parcel frontages and construction site requirements for the UI", () => {
    const state = createInitialState(12);
    const economy = createViewProjection(state, true).economy!;
    const parcel = economy.parcels.find((entry) => entry.roadFrontages.length > 0)!;
    const source = state.phase2.parcels.get(parcel.id as never)!;
    expect(parcel.roadFrontages).toEqual(source.roadFrontages);

    const option = economy.constructionOptions.find((entry) => entry.type === "steelworks")!;
    expect(option.siteRequirements).toEqual(BUILDING_DEFINITIONS.steelworks.siteRequirements);
    expect(() => viewProjectionV3Schema.parse(createViewProjection(state, true))).not.toThrow();
  });

  it("forecasts a shortfall without creating a negative authoritative balance", () => {
    const state = createInitialState(3);
    state.phase2.balances.set(parseOrganizationId("org_00000001"), parseMoney(10));
    state.phase2.facilities.set(parseFacilityId("facility_00000001"), {
      id: parseFacilityId("facility_00000001"),
      ownerOrganizationId: parseOrganizationId("org_00000001"),
      operational: true,
      cycleProgress: 0,
      cycleLength: 24,
      output: "cement",
      outputAmount: 2,
      kind: "legacy",
      investmentCost: parseMoney(0),
      operatingCost: parseMoney(80),
      buildingId: null,
      suitabilityPercent: 100,
      conditionPercent: 100,
      upgradePercent: 100,
      remainder: 0,
      paused: false,
    });

    const financials = createViewProjection(state, true).economy!.financials;
    expect(financials.forecast).toMatchObject({
      expenses: 2400,
      netCashFlow: -2400,
      closingCash: 0,
      shortfall: 2390,
    });
    expect(createViewProjection(state, true).economy?.cash).toBe(10);
  });

  it("projects debt as a liability and financing cost, not operating income", () => {
    const state = createInitialState(4);
    const parcelId = parseParcelId("parcel_00000001");
    state.phase2.parcels.get(parcelId)!.ownerOrganizationId = parseOrganizationId("org_00000001");
    state.phase2.loans.set(parseLoanId("loan_00000001"), {
      id: parseLoanId("loan_00000001"),
      borrowerOrganizationId: parseOrganizationId("org_00000001"),
      lenderOrganizationId: parseOrganizationId("org_00000003"),
      principal: parseMoney(600),
      outstandingPrincipal: parseMoney(600),
      annualInterestRateBps: 900,
      termMonths: 12,
      remainingMonths: 12,
      collateralParcelId: parcelId,
      status: "active",
      offeredAtTick: parseTick(0),
      acceptedAtTick: parseTick(0),
      nextPaymentTick: parseTick(36000),
      missedPayments: 0,
    });

    const economy = createViewProjection(state, true).economy!;
    expect(economy.financials).toMatchObject({
      liabilities: 600,
      equity: 14860,
      period: { income: 0 },
      forecast: { expenses: 62 },
    });
    expect(economy.banking.loans[0]).toMatchObject({
      status: "active",
      outstandingPrincipal: 600,
      monthlyPayment: 51,
    });
    expect(() => viewProjectionV3Schema.parse(createViewProjection(state, true))).not.toThrow();
  });

  it("publica los macroeventos activos sin exponer el arroyo del sorteo", () => {
    const state = createInitialState(6);
    state.phase2.macroEvents = activateMacroEvent(
      state.phase2.macroEvents,
      "economic_recession",
      parseTick(0),
      0.8,
    );
    const projection = createViewProjection(state, true);
    expect(projection.economy?.macroEvents.active).toEqual([
      expect.objectContaining({
        type: "economic_recession",
        label: "Recesión económica",
        intensity: 0.8,
        startTick: 0,
      }),
    ]);
    expect(projection.economy?.macroEvents.aggregatedModifiers.rentModifierPercent).toBeCloseTo(
      -12,
      5,
    );
    expect(() => viewProjectionV3Schema.parse(projection)).not.toThrow();
    /** El arroyo del sorteo y la probabilidad mensual son superficie privada del motor. */
    expect(JSON.stringify(projection)).not.toMatch(/xoshiro|prng|triggerChance/i);
  });
});

describe("V.d.0 resúmenes de ciudad", () => {
  it("no publica caja, estrategia ni memoria privada del rival en los resúmenes distritales", () => {
    const state = createInitialState(5);
    state.phase2.rivalAi.lastReason = "RAZON-PRIVADA-RIVAL";
    state.phase2.rivalAi.lastAction = "accion-privada-rival";
    const projection = createViewProjection(state);
    const summaries = JSON.stringify(projection.city);
    expect(summaries).not.toContain("RAZON-PRIVADA-RIVAL");
    expect(summaries).not.toContain("accion-privada-rival");
    expect(JSON.stringify(projection)).not.toContain("RAZON-PRIVADA-RIVAL");
    expect(JSON.stringify(projection)).not.toContain("accion-privada-rival");
    for (const forbidden of ["cash", "balance", "strategy", "memory", "reserve"]) {
      expect(summaries.toLowerCase()).not.toContain(`"${forbidden}`);
    }
  });

  it("publica sólo las parcelas y edificios del distrito observado", () => {
    const state = createInitialState(6);
    const projection = createViewProjection(state);
    const observed = projection.observedDistrictId;
    for (const parcel of projection.economy?.parcels ?? []) {
      expect(
        state.phase2.parcels.get(parcel.id as never)?.districtId,
        `parcela ${parcel.id} fuera del distrito observado`,
      ).toBe(observed);
    }
    for (const building of projection.economy?.buildings ?? []) {
      const parent = state.phase2.parcels.get(
        state.phase2.buildings.get(building.id as never)!.parcelIds[0]!,
      )!;
      expect(parent.districtId).toBe(observed);
    }
  });
});

describe("V.k.1 · contrato de agentes de la proyección", () => {
  it("publica el roster local, con su distrito y el paso que va a dar", () => {
    const state = createInitialState(1);
    const local = [...state.agents.values()].filter(
      (agent) => agent.districtId === PLAYER_HOME_DISTRICT_ID,
    );
    /** Condición de STOP del plan: si una cuadrilla propia dejara de proyectarse, esto es rojo. */
    expect(local).toHaveLength(8);
    expect(local).toHaveLength(state.agents.size / 2);

    const supervisor = local.find((agent) => agent.specialty === "supervisor")!;
    const step = { x: supervisor.cell.x + 1, y: supervisor.cell.y };
    supervisor.path = [step];
    const projection = createViewProjection(state);

    expect(projection.agents.map((agent) => agent.id)).toEqual(
      [...local.map((agent) => agent.id)].sort((left, right) => left.localeCompare(right)),
    );
    for (const agent of projection.agents) {
      expect(agent.districtId).toBe(PLAYER_HOME_DISTRICT_ID);
      expect(agent.nextCell, `agente ${agent.id}`).toEqual(
        agent.id === supervisor.id ? step : null,
      );
    }
    expect(projection.movement).toEqual({ ticksPerCell: MOVEMENT_TICKS_PER_CELL });
  });

  /**
   * El filtro por distrito observado arregla el punto falso sobre el mapa, pero no puede romper la
   * UI: `RivalPanel` busca su propio enforcer por id para habilitar el sabotaje, así que los agentes
   * de la organización del jugador se publicen estén en el distrito que estén.
   */
  it("publica los agentes del distrito observado más los propios, y nunca rivales de viaje", () => {
    const state = createInitialState(1);
    const own = [...state.agents.values()].filter(
      (agent) => agent.organizationId === PLAYER_ORGANIZATION_ID,
    );
    const projection = createViewProjection(state, true, RIVAL_HOME_DISTRICT_ID);
    const published = new Map(projection.agents.map((agent) => [agent.id, agent]));

    for (const agent of own) {
      expect(published.get(agent.id)?.districtId, `propio ${agent.id}`).toBe(agent.districtId);
    }
    for (const agent of [...state.agents.values()]) {
      if (agent.organizationId === PLAYER_ORGANIZATION_ID) continue;
      expect(published.has(agent.id), `rival ${agent.id} en ${agent.districtId}`).toBe(
        agent.districtId === RIVAL_HOME_DISTRICT_ID,
      );
    }
  });

  /**
   * V.l.3 (D-104) · la sección transversal es un canal aditivo: el eje y su digesto no se tocan, y
   * cada segmento publica el perfil que le corresponde para que el render derive aceras y carriles.
   */
  it("publica la sección transversal del distrito observado sin tocar el eje ni su digesto", () => {
    const state = createInitialState(1337);
    const projection = createViewProjection(state, true);
    const district = state.world.districts.get(projection.observedDistrictId)!;
    const section = projection.map.roadSection;

    expect(section.segments).toHaveLength(district.map.roads.segments.length);
    expect(section.profiles.map((profile) => profile.id)).toEqual(["street", "avenue"]);
    for (const [index, segment] of district.map.roads.segments.entries()) {
      expect(section.segments[index]!.id).toBe(segment.id);
      expect(section.segments[index]!.from).toEqual(segment.from);
      expect(section.segments[index]!.to).toEqual(segment.to);
      expect(section.segments[index]!.profile).toBe(segment.class);
    }
    for (const profile of section.profiles) {
      expect(profile.roles).toHaveLength(profile.width);
      expect(profile.laneSenses).toHaveLength(profile.width);
    }
    expect(section.digest).toMatch(/^[0-9a-f]{8}$/);

    const again = createViewProjection(state, true);
    expect(again.map.roads).toEqual(projection.map.roads);
    expect(again.map.roadSection).toEqual(section);
  });

  it("no recorta ninguna ruta del objeto producido al pasar por el esquema", () => {
    const produced = createViewProjection(createInitialState(2), true);
    expect(keyPaths(viewProjectionV3Schema.parse(produced)).sort()).toEqual(
      keyPaths(produced).sort(),
    );
  });

  it("distingue las causas de alerta con un discriminador tipado, no con el id", () => {
    const state = createInitialState(2);
    /** El jugador arranca sin edificios: se autoriza uno existente como fixture del contrato. */
    const building = [...state.phase2.buildings.values()].sort((a, b) =>
      a.id.localeCompare(b.id),
    )[0];
    expect(building).toBeDefined();
    building!.ownerOrganizationId = PLAYER_ORGANIZATION_ID;
    building!.state = "operational";
    building!.condition = 40;
    delete state.phase2.insurance.contractsByBuildingId[building!.id];
    const alerts = createViewProjection(state, true).economy?.alerts ?? [];
    /**
     * Condición 40 dispara las DOS causas de mantenimiento a la vez (≤55 y riesgo de deterioro
     * ≥35 sin seguro). Comparten `kind` y `targetId`: lo único que las separa es `reason`.
     */
    const reasons = alerts
      .filter((entry) => entry.kind === "maintenance" && entry.targetId === building!.parcelIds[0])
      .map((entry) => entry.reason);
    expect(reasons).toContain("building_condition");
    expect(reasons).toContain("uninsured_building");
    const allowed: Record<string, readonly string[]> = {
      liquidity: ["cash_shortfall"],
      debt: ["tax_arrears", "loan_delinquent"],
      maintenance: ["building_condition", "uninsured_building"],
      permit: ["permit_denied", "permit_expired"],
      auction: ["auction_open"],
      occupancy: ["vacant_unit"],
    };
    for (const alert of alerts) expect(allowed[alert.kind]).toContain(alert.reason);
  });
});
