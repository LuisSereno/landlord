import {
  parseMoney,
  parseTick,
  roadCellsFromSegments,
  buildRoadSectionChannel,
  roadCellsDigest,
  roadSectionDigest,
  viewProjectionV3Schema,
  type DistrictId,
  type GridCell,
  type ParcelId,
  type OrganizationValuation,
  type PublicDistrictSummary,
  type UrbanFacility,
  type ViewProjectionV3,
} from "@landlord/shared";
import { districtStateOf, type GameState } from "./state";
import { buildBuildingIndex, buildingsOnParcel } from "./building-index";
import { canonicalGridCells } from "./urban-fabric";
import {
  developmentCodeById,
  isBuildingAllowedByDevelopmentCode,
  zoningFamilyForCode,
} from "./development-codes";
import { publishedPermitForParcel } from "./permitting";
import { canonicalSlots, PLAYER_HOME_DISTRICT_ID, resolveCityProfile } from "./city";
import {
  BUILDING_DEFINITIONS,
  ILLEGAL_ROUTE,
  PLAYER_CREW_CAPACITY,
  PLAYER_ORGANIZATION_ID,
  BANK_ORGANIZATION_ID,
  RIVAL_ORGANIZATION_ID,
  UPGRADE_RENT_BONUS_PERCENT,
  UPGRADE_RESOURCES,
  GAME_DAY_TICKS,
  GAME_HOUR_TICKS,
  GAME_MONTH_DAYS,
  GAME_MONTH_TICKS,
  MOVEMENT_TICKS_PER_CELL,
  REPAIR_COST,
  REPAIR_WORK_REQUIRED,
  calculateLoanPayment,
  calculateTax,
  effectiveTaxRateBps,
  MUNICIPALITY_ORGANIZATION_ID,
  MAINTENANCE_POLICY,
  CAMPAIGN_POLICY,
  INSURANCE_POLICY,
  calculateInsuranceOffer,
  LOAN_POLICY,
  regulatoryRiskPercent,
  MUNICIPAL_POLICY_CATALOG,
  deteriorationRiskPercent,
} from "./game-data";
import { calculateOrganizationValuation } from "./valuation";
import { describeEmployment } from "./employment";
import { AUTOMATION_POLICY, describeAutomation } from "./automation";
import { describeIntelligence } from "./information";
import { describeMunicipalBudget } from "./municipal-budget";
import { buildLandValueContext, landValueBreakdownFor } from "./land-value";
import { describeMunicipalPolitics } from "./municipal-politics";
import { describePublicContracts } from "./public-contracts";
import { describeReputation } from "./reputation";
import { buildCoverageIndex, describeUrbanServices } from "./urban-services";
import { facilityCoverageIndex } from "./facility-coverage";
import { districtRoute } from "./transfers";
import {
  askingRentFor,
  describeHousingMarket,
  HOUSING_MARKET_POLICY,
  vacancyPercentByBuildingType,
} from "./housing-market";
import {
  activeMacroModifiers,
  effectiveConstructionWorkRequired,
  effectiveMarketPriceFor,
  MACRO_EVENT_LABELS,
  materialCostModifierPercentFor,
} from "./macro-events";

/**
 * Solar publicado del proyecto: la reserva municipal explícita (`siteCells`) o la unión canónica
 * de las celdas de sus parcelas catastrales. Derivado, no persistido dos veces.
 */
function projectedSiteCells(
  state: GameState,
  parcelIds: readonly ParcelId[],
  explicitSiteCells?: GridCell[],
): GridCell[] {
  if (explicitSiteCells) return explicitSiteCells.map((cell) => ({ ...cell }));
  const cells: GridCell[] = [];
  for (const parcelId of parcelIds) {
    cells.push(...(state.phase2.parcels.get(parcelId)?.cells ?? []));
  }
  return canonicalGridCells(cells);
}

function currentPropertyTaxRateBps(state: GameState): number {
  return effectiveTaxRateBps(
    state.phase2.taxation.propertyRateBps,
    state.phase2.ordinance.status === "active"
      ? state.phase2.ordinance.propertyTaxModifierPercent
      : 0,
  );
}

function projectedMonthlyPropertyTax(
  state: GameState,
  rateBps = currentPropertyTaxRateBps(state),
): number {
  return [...state.phase2.parcels.values()]
    .filter((parcel) => parcel.ownerOrganizationId === PLAYER_ORGANIZATION_ID)
    .reduce((total, parcel) => total + calculateTax(parcel.marketValue, rateBps), 0);
}

/**
 * WP-6d · marcador de campaña para las dos organizaciones. Sólo se publica al terminar la campaña:
 * en juego el patrimonio del rival es información privada (antipatrón de arquitectura).
 */
function organizationScore(
  state: GameState,
  organizationId: string,
  valuation: OrganizationValuation,
) {
  const parcels = [...state.phase2.parcels.values()].filter(
    (parcel) => parcel.ownerOrganizationId === organizationId,
  );
  const buildings = [...state.phase2.buildings.values()].filter(
    (building) => building.ownerOrganizationId === organizationId && building.state !== "ruin",
  );
  return {
    equity: valuation.equity,
    valuation,
    cash: valuation.cash,
    parcels: parcels.length,
    buildings: buildings.length,
    occupiedUnits: buildings.reduce((total, building) => total + building.tenantIds.length, 0),
    debt: valuation.liabilities,
  };
}

function describeCampaign(state: GameState, playerValuation: OrganizationValuation) {
  const month = Math.floor(state.clock.tick / GAME_MONTH_TICKS) + 1;
  const finished = state.clock.tick >= CAMPAIGN_POLICY.lengthMonths * GAME_MONTH_TICKS;
  const score = finished
    ? {
        player: organizationScore(state, PLAYER_ORGANIZATION_ID, playerValuation),
        rival: organizationScore(
          state,
          RIVAL_ORGANIZATION_ID,
          calculateOrganizationValuation(state, RIVAL_ORGANIZATION_ID),
        ),
      }
    : null;
  const verdict: "player" | "rival" | "draw" | null = !score
    ? null
    : score.player.equity > score.rival.equity
      ? "player"
      : score.player.equity < score.rival.equity
        ? "rival"
        : "draw";
  return {
    lengthMonths: CAMPAIGN_POLICY.lengthMonths,
    currentMonth: month,
    finished,
    verdict,
    score,
  };
}

function createFinancialSummary(
  state: GameState,
  valuation: OrganizationValuation,
): NonNullable<NonNullable<ViewProjectionV3["economy"]>["financials"]> {
  const cash = valuation.cash;
  const periodStartTick = Math.floor(state.clock.tick / GAME_MONTH_TICKS) * GAME_MONTH_TICKS;
  let periodIncome = 0;
  let periodExpenses = 0;
  for (const transaction of state.phase2.transactions) {
    if (transaction.organizationId !== PLAYER_ORGANIZATION_ID || transaction.tick < periodStartTick)
      continue;
    // El capital recibido de un préstamo aumenta la caja y la deuda, pero no es ingreso ni gasto.
    if (transaction.cause === "loan_disbursement") continue;
    if (transaction.direction === "credit") periodIncome += transaction.amount;
    else periodExpenses += transaction.amount;
  }

  const { assets, liabilities, equity } = valuation;

  const forecastIncome = [...state.phase2.buildings.values()]
    .filter(
      (building) =>
        building.ownerOrganizationId === PLAYER_ORGANIZATION_ID &&
        building.state !== "ruin" &&
        building.tenantIds.length > 0,
    )
    .reduce(
      (total, building) => total + askingRentFor(state, building) * building.tenantIds.length,
      0,
    );
  const forecastExpenses = [...state.phase2.facilities.values()]
    .filter(
      (facility) => facility.ownerOrganizationId === PLAYER_ORGANIZATION_ID && facility.operational,
    )
    .reduce((total, facility) => {
      const building = facility.buildingId
        ? state.phase2.buildings.get(facility.buildingId)
        : undefined;
      if (building && (building.state !== "operational" || building.condition <= 0)) return total;
      const monthlyCycles = Math.ceil(GAME_MONTH_TICKS / GAME_HOUR_TICKS / facility.cycleLength);
      return total + facility.operatingCost * monthlyCycles;
    }, 0);
  const loanExpenses = [...state.phase2.loans.values()]
    .filter(
      (loan) =>
        loan.borrowerOrganizationId === PLAYER_ORGANIZATION_ID &&
        ["active", "delinquent"].includes(loan.status),
    )
    .reduce((total, loan) => total + calculateLoanPayment(loan).total, 0);
  const propertyTaxRateBps = currentPropertyTaxRateBps(state);
  const propertyTaxExpense = projectedMonthlyPropertyTax(state, propertyTaxRateBps);
  const maintenanceExpense =
    state.phase2.maintenance.policy === "balanced"
      ? [...state.phase2.buildings.values()]
          .filter(
            (building) =>
              building.ownerOrganizationId === PLAYER_ORGANIZATION_ID && building.state !== "ruin",
          )
          .reduce(
            (total, building) =>
              total +
              MAINTENANCE_POLICY.costsByBuildingType[building.type] +
              (state.phase2.maintenance.backlogByBuildingId[building.id] ?? 0),
            0,
          )
      : 0;
  const insuranceExpense = Object.values(state.phase2.insurance.contractsByBuildingId)
    .filter(
      (contract) =>
        contract.status === "active" &&
        state.phase2.buildings.get(contract.buildingId)?.ownerOrganizationId ===
          PLAYER_ORGANIZATION_ID,
    )
    .reduce((total, contract) => total + contract.premium, 0);
  const totalForecastExpenses =
    forecastExpenses + loanExpenses + propertyTaxExpense + maintenanceExpense + insuranceExpense;
  const netIncome = periodIncome - periodExpenses;
  const netCashFlow = forecastIncome - totalForecastExpenses;
  const projectedCash = cash + netCashFlow;

  return {
    assets,
    liabilities,
    equity,
    valuation,
    period: {
      month: Math.floor(state.clock.tick / GAME_MONTH_TICKS) + 1,
      income: periodIncome,
      expenses: periodExpenses,
      netIncome,
      cashFlow: netIncome,
    },
    forecast: {
      income: forecastIncome,
      expenses: totalForecastExpenses,
      netCashFlow,
      closingCash: Math.max(0, projectedCash),
      shortfall: Math.max(0, -projectedCash),
    },
  };
}

/**
 * District the projection describes by default. V.d renders one district at a time (D-088); the
 * player's roster district is the natural starting view and `SetObservedDistrict` overrides it
 * without touching `GameState`.
 */

/**
 * Resumen público de los nueve distritos (D-088, plan §3.5). Sólo agregados: nada de caja, estrategia
 * ni memoria privada del rival. En V.d.0 el índice de renta sigue siendo municipal, así que el mismo
 * valor aparece en los nueve; V.d.2 lo convierte en índice por distrito con su fallback declarado.
 */
function buildCitySummaries(state: GameState): PublicDistrictSummary[] {
  const profile = resolveCityProfile(state.world.city.generation.profileId);
  const slots = canonicalSlots(profile);
  const parcelById = new Map(
    [...state.phase2.parcels.values()].map((parcel) => [parcel.id, parcel] as const),
  );
  const rentIndices = Object.values(state.phase2.housingMarket.rentIndexPercentByBuildingType);
  const rentIndexPercent =
    rentIndices.length === 0
      ? 100
      : Math.round(rentIndices.reduce((total, value) => total + value, 0) / rentIndices.length);

  return state.world.city.districtIds.map((districtId, index) => {
    const slot = slots[index]!;
    const district = state.world.districts.get(districtId)!;
    const parcels = [...state.phase2.parcels.values()].filter(
      (parcel) => parcel.districtId === districtId,
    );
    const buildings = [...state.phase2.buildings.values()].filter((building) =>
      building.parcelIds.some((parcelId) => parcelById.get(parcelId)?.districtId === districtId),
    );
    const occupiedUnits = buildings.reduce(
      (total, building) => total + building.tenantIds.length,
      0,
    );
    const totalUnits = buildings.reduce(
      (total, building) => total + BUILDING_DEFINITIONS[building.type].capacity,
      0,
    );
    return {
      id: districtId,
      name: district.district.name,
      slotX: slot.slotX,
      slotY: slot.slotY,
      role: slot.dominantRole,
      parcels: parcels.length,
      marketableParcels: parcels.filter(
        (parcel) => parcel.disposition === "marketable" && parcel.ownerOrganizationId === null,
      ).length,
      ownParcels: parcels.filter((parcel) => parcel.ownerOrganizationId === PLAYER_ORGANIZATION_ID)
        .length,
      rivalParcels: parcels.filter((parcel) => parcel.ownerOrganizationId === RIVAL_ORGANIZATION_ID)
        .length,
      buildings: buildings.length,
      ownBuildings: buildings.filter(
        (building) => building.ownerOrganizationId === PLAYER_ORGANIZATION_ID,
      ).length,
      rivalBuildings: buildings.filter(
        (building) => building.ownerOrganizationId === RIVAL_ORGANIZATION_ID,
      ).length,
      occupiedUnits,
      vacantUnits: Math.max(0, totalUnits - occupiedUnits),
      rentIndexPercent,
      averageLandValue: parseMoney(
        parcels.length === 0
          ? 0
          : Math.round(
              parcels
                .filter((parcel) => parcel.disposition === "marketable")
                .reduce((total, parcel) => total + parcel.marketValue, 0) /
                Math.max(1, parcels.filter((parcel) => parcel.disposition === "marketable").length),
            ),
      ),
      facilities: district.facilities.size,
      publicSpaces: district.publicSpaces.size,
      alerts: buildings.filter((building) => building.state !== "operational").length,
    };
  });
}

/** Road cells from which the V.d.5 service graph will reach a municipal facility. */
function facilityAccessCells(state: GameState, facility: UrbanFacility): GridCell[] {
  const cells = new Map<string, GridCell>();
  for (const parcelId of facility.parcelIds) {
    const parcel = state.phase2.parcels.get(parcelId);
    if (!parcel) continue;
    for (const frontage of parcel.roadFrontages) {
      for (const cell of frontage.cells) cells.set(`${cell.x}:${cell.y}`, { ...cell });
    }
  }
  return [...cells.values()].sort((left, right) => left.y - right.y || left.x - right.x);
}

export function createViewProjection(
  state: GameState,
  includeEconomy = false,
  observedDistrictId: DistrictId = PLAYER_HOME_DISTRICT_ID,
): ViewProjectionV3 {
  const observedDistrict = districtStateOf(state, observedDistrictId);
  /**
   * El mapa, las parcelas, los edificios y las obras publicados son sólo del distrito observado
   * (plan §3.5). Los agregados económicos del jugador siguen siendo de ciudad.
   */
  const observedParcels = [...state.phase2.parcels.values()].filter(
    (parcel) => parcel.districtId === observedDistrictId,
  );
  const observedParcelIds = new Set(observedParcels.map((parcel) => parcel.id));
  const buildingIndex = buildBuildingIndex(state);
  const observedDistrictBlocks = districtStateOf(state, observedDistrictId).blocks;
  const landValueContext = includeEconomy
    ? buildLandValueContext(state, observedDistrictId)
    : undefined;
  const facilityCoverage = includeEconomy ? facilityCoverageIndex(state) : undefined;
  const urbanCoverage = includeEconomy ? buildCoverageIndex(state) : undefined;
  const observedBuildings = [...state.phase2.buildings.values()].filter((building) =>
    building.parcelIds.some((parcelId) => observedParcelIds.has(parcelId)),
  );
  const observedSiteIds = new Set(
    [...state.phase2.constructionSites.values()]
      .filter((site) => site.parcelIds.some((parcelId) => observedParcelIds.has(parcelId)))
      .map((site) => site.id),
  );
  const playerInventory = state.phase2.inventories.get(PLAYER_ORGANIZATION_ID)!;
  const playerValuation = calculateOrganizationValuation(state, PLAYER_ORGANIZATION_ID);
  const propertyTaxRateBps = currentPropertyTaxRateBps(state);
  const propertyTaxExpense = projectedMonthlyPropertyTax(state, propertyTaxRateBps);
  const maintenanceExpense =
    state.phase2.maintenance.policy === "balanced"
      ? [...state.phase2.buildings.values()]
          .filter(
            (building) =>
              building.ownerOrganizationId === PLAYER_ORGANIZATION_ID && building.state !== "ruin",
          )
          .reduce(
            (total, building) =>
              total +
              MAINTENANCE_POLICY.costsByBuildingType[building.type] +
              (state.phase2.maintenance.backlogByBuildingId[building.id] ?? 0),
            0,
          )
      : 0;
  const financialSummary = createFinancialSummary(state, playerValuation);
  const organizationBuildings = [...state.phase2.buildings.values()].filter(
    (building) => building.ownerOrganizationId === PLAYER_ORGANIZATION_ID,
  );
  const organizationOverview = {
    organizationId: PLAYER_ORGANIZATION_ID,
    parcels: [...state.phase2.parcels.values()].filter(
      (parcel) => parcel.ownerOrganizationId === PLAYER_ORGANIZATION_ID,
    ).length,
    buildings: organizationBuildings.length,
    operationalBuildings: organizationBuildings.filter(
      (building) => building.state === "operational",
    ).length,
    ruinedBuildings: organizationBuildings.filter((building) => building.state === "ruin").length,
    constructionSites: [...state.phase2.constructionSites.values()].filter(
      (site) => site.ownerOrganizationId === PLAYER_ORGANIZATION_ID,
    ).length,
    occupiedUnits: organizationBuildings.reduce(
      (total, building) => total + building.tenantIds.length,
      0,
    ),
    rentableCapacity: organizationBuildings.reduce(
      (total, building) => total + BUILDING_DEFINITIONS[building.type].capacity,
      0,
    ),
    productionBuildings: organizationBuildings.filter(
      (building) => building.state === "operational" && Boolean(building.productionFacilityId),
    ).length,
    insuredBuildings: organizationBuildings.filter(
      (building) => state.phase2.insurance.contractsByBuildingId[building.id]?.status === "active",
    ).length,
    uninsuredBuildings: organizationBuildings.filter(
      (building) =>
        building.state !== "ruin" &&
        state.phase2.insurance.contractsByBuildingId[building.id]?.status !== "active",
    ).length,
    buildingsWithMaintenanceBacklog: organizationBuildings.filter(
      (building) => (state.phase2.maintenance.backlogByBuildingId[building.id] ?? 0) > 0,
    ).length,
  };
  const alerts: NonNullable<NonNullable<ViewProjectionV3["economy"]>["alerts"]> = [];
  if (financialSummary.forecast.shortfall > 0)
    alerts.push({
      id: "liquidity-forecast",
      severity: "high",
      kind: "liquidity",
      reason: "cash_shortfall",
      buildingId: null,
      message: `La previsión mensual queda corta en ${financialSummary.forecast.shortfall} u.`,
      targetId: null,
    });
  const playerArrears = state.phase2.taxation.arrearsByOrganizationId[PLAYER_ORGANIZATION_ID] ?? 0;
  if (playerArrears > 0)
    alerts.push({
      id: "tax-arrears",
      severity: "high",
      kind: "debt",
      reason: "tax_arrears",
      buildingId: null,
      message: `Hay ${playerArrears} u. de atrasos fiscales pendientes.`,
      targetId: null,
    });
  for (const loan of [...state.phase2.loans.values()]
    .filter(
      (entry) =>
        entry.borrowerOrganizationId === PLAYER_ORGANIZATION_ID &&
        ["delinquent", "defaulted"].includes(entry.status),
    )
    .sort((left, right) => left.id.localeCompare(right.id)))
    alerts.push({
      id: `loan-${loan.id}`,
      severity: "high",
      kind: "debt",
      reason: "loan_delinquent",
      buildingId: null,
      message: `El préstamo ${loan.id} está ${loan.status}; quedan ${loan.outstandingPrincipal} u.`,
      targetId: loan.collateralParcelId,
    });
  for (const building of [...state.phase2.buildings.values()]
    .filter(
      (entry) =>
        entry.ownerOrganizationId === PLAYER_ORGANIZATION_ID &&
        entry.state !== "ruin" &&
        entry.condition <= 55,
    )
    .sort((left, right) => left.id.localeCompare(right.id)))
    alerts.push({
      id: `condition-${building.id}`,
      severity: "medium",
      kind: "maintenance",
      reason: "building_condition",
      buildingId: building.id,
      message: `${building.id} está al ${building.condition}% de condición; reparar evita más deterioro.`,
      targetId: building.parcelIds[0]!,
    });
  for (const building of [...state.phase2.buildings.values()]
    .filter(
      (entry) =>
        entry.ownerOrganizationId === PLAYER_ORGANIZATION_ID &&
        entry.state === "operational" &&
        state.phase2.insurance.contractsByBuildingId[entry.id]?.status !== "active" &&
        deteriorationRiskPercent(entry.condition) >=
          AUTOMATION_POLICY.exception.insuranceRiskWarning,
    )
    .sort((left, right) => left.id.localeCompare(right.id)))
    alerts.push({
      id: `insurance-${building.id}`,
      severity: "medium",
      kind: "maintenance",
      reason: "uninsured_building",
      buildingId: building.id,
      message: `${building.id} no tiene seguro y su riesgo de deterioro es ${deteriorationRiskPercent(building.condition)}%.`,
      targetId: building.parcelIds[0]!,
    });
  for (const parcel of [...state.phase2.parcels.values()]
    .filter((entry) => entry.ownerOrganizationId === PLAYER_ORGANIZATION_ID)
    .sort((left, right) => left.id.localeCompare(right.id))) {
    /**
     * Cualquier decisión negativa sin resolver del expediente de la parcela: los permisos ya no se
     * sobreescriben, así que hay que mirar la colección y no un único registro por parcela.
     */
    const denied = Object.values(state.phase2.permitting.permitsById)
      .filter(
        (entry) =>
          entry.parcelIds.includes(parcel.id) &&
          (entry.status === "denied" || entry.status === "expired"),
      )
      .sort((left, right) => left.id.localeCompare(right.id))[0];
    if (denied)
      alerts.push({
        id: `permit-${parcel.id}`,
        severity: "medium",
        kind: "permit",
        reason: denied.status === "denied" ? "permit_denied" : "permit_expired",
        buildingId: null,
        message: `El permiso de ${parcel.id} está ${denied.status}; revisa el uso antes de construir.`,
        targetId: parcel.id,
      });
  }
  for (const auction of Object.values(state.phase2.insolvency.auctionsByLoanId)
    .filter(
      (entry) => entry.status === "open" && entry.sellerOrganizationId === PLAYER_ORGANIZATION_ID,
    )
    .sort((left, right) => left.loanId.localeCompare(right.loanId)))
    alerts.push({
      id: `auction-${auction.loanId}`,
      severity: "high",
      kind: "auction",
      reason: "auction_open",
      buildingId: null,
      message: `La garantía ${auction.collateralParcelId} está en subasta; reserva ${auction.reservePrice} u.`,
      targetId: auction.collateralParcelId,
    });
  for (const building of [...state.phase2.buildings.values()]
    .filter(
      (entry) =>
        entry.ownerOrganizationId === PLAYER_ORGANIZATION_ID &&
        entry.state === "operational" &&
        entry.tenantIds.length < BUILDING_DEFINITIONS[entry.type].capacity,
    )
    .sort((left, right) => left.id.localeCompare(right.id)))
    alerts.push({
      id: `occupancy-${building.id}`,
      severity: "low",
      kind: "occupancy",
      reason: "vacant_unit",
      buildingId: building.id,
      message: `${building.id} tiene ${BUILDING_DEFINITIONS[building.type].capacity - building.tenantIds.length} plaza(s) vacante(s).`,
      targetId: building.parcelIds[0]!,
    });
  const roadCells = [...roadCellsFromSegments(observedDistrict.map.roads.segments)].sort(
    (left, right) => {
      const [leftX, leftY] = left.split(":").map(Number) as [number, number];
      const [rightX, rightY] = right.split(":").map(Number) as [number, number];
      return leftY - rightY || leftX - rightX;
    },
  );
  const roadDigest = roadCellsDigest(roadCells);
  /**
   * V.l.3 (D-104) · sección transversal. El canal lo construye el helper puro de shared desde la
   * topología persistida (misma fuente que los fixtures QA); el corredor expandido NO viaja, lo
   * deriva el render con `road-cross-section.ts`.
   */
  const sectionChannel = buildRoadSectionChannel(observedDistrict.map.roads);
  const sectionDigest = roadSectionDigest(sectionChannel);
  const projection: ViewProjectionV3 = {
    projectionVersion: 3,
    observedDistrictId,
    city: {
      id: state.world.city.id,
      name: state.world.city.name,
      layout: { ...state.world.city.layout },
      districts: buildCitySummaries(state),
    },
    tick: parseTick(state.clock.tick),
    movement: { ticksPerCell: MOVEMENT_TICKS_PER_CELL },
    bases: [...state.organizationBases.values()]
      .sort((left, right) => left.organizationId.localeCompare(right.organizationId))
      .map((base) => {
        const headquarters = base.headquartersBuildingId
          ? state.phase2.buildings.get(base.headquartersBuildingId)
          : undefined;
        const operational =
          headquarters?.state === "operational" && headquarters.type === "headquarters";
        return {
          organizationId: base.organizationId,
          visualIdentityId: state.organizations.get(base.organizationId)?.visualIdentityId ?? null,
          districtId: operational ? headquarters.districtId : base.districtId,
          mainEntranceCell: operational
            ? { ...headquarters.headquartersAccess!.main }
            : { ...base.mainEntranceCell },
          serviceEntranceCell: operational
            ? { ...headquarters.headquartersAccess!.service }
            : { ...base.serviceEntranceCell },
          provisional: !operational,
          headquartersBuildingId: operational ? headquarters.id : null,
          headquartersVariantId: operational ? (headquarters.headquartersVariantId ?? null) : null,
          staffCount: [...state.agents.values()].filter(
            (agent) => agent.organizationId === base.organizationId && agent.state !== "dead",
          ).length,
        };
      }),
    map: {
      width: 64,
      height: 64,
      roads: { revision: 0, digest: roadDigest, cells: roadCells },
      roadSection: {
        revision: 0,
        digest: sectionDigest,
        profiles: sectionChannel.profiles,
        segments: sectionChannel.segments,
      },
    },
    publicSpaces: [...observedDistrict.publicSpaces.values()]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((space) => ({
        id: space.id,
        kind: space.kind,
        blockId: space.blockId,
        cells: space.cells.map((cell) => ({ ...cell })),
        operatorOrganizationId: space.operatorOrganizationId,
      })),
    facilities: [...observedDistrict.facilities.values()]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((facility) => ({
        id: facility.id,
        kind: facility.kind,
        districtId: facility.districtId,
        parcelIds: [...facility.parcelIds],
        buildingIds: [...facility.buildingIds],
        publicSpaceIds: [...facility.publicSpaceIds],
        operatorOrganizationId: facility.operatorOrganizationId,
        capacity: facility.capacity,
        serviceProfileId: facility.serviceProfileId,
        accessCells: facilityAccessCells(state, facility),
        serviceMetrics: (() => {
          const report = facilityCoverage?.facilities.get(facility.id);
          return report
            ? {
                firstChoiceDemand: report.firstChoiceDemand,
                effectiveCapacity: report.effectiveCapacity,
                served: report.served,
                utilizationPercent: report.utilizationPercent,
                saturated: report.saturated,
              }
            : null;
        })(),
      })),
    structures: [...state.structures.values()]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((structure) => ({
        id: structure.id,
        ownerOrganizationId: structure.ownerOrganizationId,
        cell: { ...structure.cell },
      })),
    /**
     * V.k.1 · dos criterios, no uno: los agentes físicamente en el distrito observado **más** los de
     * la propia organización, estén donde estén. `cell` es una coordenada LOCAL a `Agent.districtId`
     * (D-088), así que publicar el roster entero dibujaba rivales de viaje encima del mapa jugado; el
     * arreglo de ese defecto no puede en cambio ocultar al jugador dónde está su propia cuadrilla,
     * porque la UI de sabotaje y el resumen de cuadrillas (panels.tsx) buscan a los suyos por id. El
     * render pinta solo los cuyo `districtId` coincide con `observedDistrictId`. `nextCell` es el
     * siguiente paso, nunca la ruta.
     */
    agents: [...state.agents.values()]
      .filter(
        (agent) =>
          agent.districtId === observedDistrictId ||
          agent.organizationId === PLAYER_ORGANIZATION_ID,
      )
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((agent) => ({
        id: agent.id,
        districtId: agent.districtId,
        cell: { ...agent.cell },
        nextCell: agent.path?.length ? { ...agent.path[0]! } : null,
        ...(agent.organizationId ? { organizationId: agent.organizationId } : {}),
        ...(agent.specialty ? { specialty: agent.specialty } : {}),
        health: agent.health ?? 100,
        state: agent.state ?? "idle",
        atBase: agent.atBase ?? false,
        returningToBase: agent.returningToBase ?? false,
      })),
    ...(includeEconomy
      ? {
          economy: {
            gameTime: {
              month: Math.floor(state.clock.tick / GAME_MONTH_TICKS) + 1,
              day: Math.floor((state.clock.tick % GAME_MONTH_TICKS) / GAME_DAY_TICKS) + 1,
              hour: Math.floor((state.clock.tick % GAME_DAY_TICKS) / GAME_HOUR_TICKS),
              ticksPerMonth: GAME_MONTH_TICKS,
              ticksPerDay: GAME_DAY_TICKS,
              daysPerMonth: GAME_MONTH_DAYS,
            },
            district: {
              id: observedDistrict.district.id,
              name: observedDistrict.district.name,
            },
            parcels: observedParcels
              .sort((left, right) => left.id.localeCompare(right.id))
              .map((parcel) => {
                const block = observedDistrictBlocks.get(parcel.blockId);
                const code = developmentCodeById(parcel.developmentCodeId);
                const parcelBuildings = buildingsOnParcel(buildingIndex, parcel.id);
                /**
                 * Se publica el permiso vigente más reciente de la parcela resolviendo la colección,
                 * no un registro único por parcela: con varios tipos en juego la inspección necesita
                 * saber a qué decisión corresponde el estado que muestra.
                 */
                const permit = publishedPermitForParcel(state, parcel.id, state.clock.tick);
                const permitStatus =
                  permit === null
                    ? null
                    : permit.status === "approved" &&
                        permit.expiresAtTick !== null &&
                        permit.expiresAtTick <= state.clock.tick
                      ? "expired"
                      : permit.status;
                return {
                  id: parcel.id,
                  cell: { ...parcel.anchorCell },
                  cells: parcel.cells.map((cell) => ({ ...cell })),
                  roadFrontages: parcel.roadFrontages.map((frontage) => ({
                    roadSegmentId: frontage.roadSegmentId,
                    cells: frontage.cells.map((cell) => ({ ...cell })),
                  })),
                  baseLandValue: parcel.baseLandValue,
                  marketValue: parcel.marketValue,
                  landValueBreakdown: landValueBreakdownFor(parcel, landValueContext!),
                  serviceCoverage: {
                    transport: urbanCoverage!.byParcelId.get(parcel.id)?.transport ?? 0,
                    security: facilityCoverage!.byParcelId.get(parcel.id)?.security ?? 0,
                    fire: facilityCoverage!.byParcelId.get(parcel.id)?.fire ?? 0,
                    health: facilityCoverage!.byParcelId.get(parcel.id)?.health ?? 0,
                    education: facilityCoverage!.byParcelId.get(parcel.id)?.education ?? 0,
                    market: facilityCoverage!.byParcelId.get(parcel.id)?.market ?? 0,
                    parks: facilityCoverage!.byParcelId.get(parcel.id)?.parks ?? 0,
                  },
                  /**
                   * H2-10: una parcela DESARROLLADA tiene `potentialService = 0` porque su
                   * servicio real ya viaja en `serviceCoverage`. Una VACANTE arrastra la
                   * cobertura potencial: qué facilities alcanzables tienen capacidad residual
                   * para atenderla el día que el jugador construya.
                   */
                  potentialService: {
                    security: facilityCoverage!.potentialByParcelId.get(parcel.id)?.security ?? 0,
                    fire: facilityCoverage!.potentialByParcelId.get(parcel.id)?.fire ?? 0,
                    health: facilityCoverage!.potentialByParcelId.get(parcel.id)?.health ?? 0,
                    education: facilityCoverage!.potentialByParcelId.get(parcel.id)?.education ?? 0,
                    market: facilityCoverage!.potentialByParcelId.get(parcel.id)?.market ?? 0,
                  },
                  zoning: zoningFamilyForCode(code),
                  disposition: parcel.disposition,
                  urbanRole: block?.urbanRole ?? "urban_residential",
                  developmentCodeId: code.id,
                  allowedUses: [...code.allowedUses],
                  currentUses: [...parcel.currentUses],
                  ownerOrganizationId: parcel.ownerOrganizationId,
                  buildingId: parcelBuildings[0]?.id ?? null,
                  buildingIds: parcelBuildings.map((building) => building.id),
                  productionSuitability: {
                    cement: parcel.productionSuitability?.cement ?? 100,
                    brick: parcel.productionSuitability?.brick ?? 100,
                    steel: parcel.productionSuitability?.steel ?? 100,
                  },
                  permittedBuildingTypes: Object.values(BUILDING_DEFINITIONS)
                    .filter((definition) => isBuildingAllowedByDevelopmentCode(definition, code))
                    .map((definition) => definition.type),
                  permitStatus,
                  permitId: permit?.id ?? null,
                  permitExpiresAtTick: permit?.expiresAtTick ?? null,
                  regulatoryRiskPercent: regulatoryRiskPercent(
                    block?.urbanRole ?? "urban_residential",
                  ),
                  estimatedTransferTax: calculateTax(
                    parcel.marketValue,
                    effectiveTaxRateBps(
                      state.phase2.taxation.transferRateBps,
                      state.phase2.ordinance.status === "active"
                        ? state.phase2.ordinance.transferTaxModifierPercent
                        : 0,
                    ),
                  ),
                  estimatedMonthlyPropertyTax: calculateTax(parcel.marketValue, propertyTaxRateBps),
                };
              }),
            cash: state.phase2.balances.get(PLAYER_ORGANIZATION_ID) ?? 0,
            financials: financialSummary,
            campaign: describeCampaign(state, playerValuation),
            organizationOverview,
            alerts,
            banking: {
              bankOrganizationId: BANK_ORGANIZATION_ID,
              offers: [...state.phase2.loans.values()]
                .filter(
                  (loan) =>
                    loan.borrowerOrganizationId === PLAYER_ORGANIZATION_ID &&
                    loan.status === "offered",
                )
                .map((loan) => ({
                  id: loan.id,
                  principal: loan.principal,
                  annualInterestRateBps: loan.annualInterestRateBps,
                  termMonths: loan.termMonths,
                  collateralParcelId: loan.collateralParcelId,
                })),
              loans: [...state.phase2.loans.values()]
                .filter(
                  (loan) =>
                    loan.borrowerOrganizationId === PLAYER_ORGANIZATION_ID &&
                    loan.status !== "offered",
                )
                .map((loan) => ({
                  id: loan.id,
                  status: loan.status as "active" | "delinquent" | "paid_off" | "defaulted",
                  outstandingPrincipal: loan.outstandingPrincipal,
                  monthlyPayment: loan.status === "paid_off" ? 0 : calculateLoanPayment(loan).total,
                  remainingMonths: loan.remainingMonths,
                  missedPayments: loan.missedPayments,
                  collateralParcelId: loan.collateralParcelId,
                  nextPaymentTick: loan.nextPaymentTick,
                })),
              auctions: Object.values(state.phase2.insolvency.auctionsByLoanId)
                .filter(
                  (auction) =>
                    auction.status === "open" ||
                    auction.sellerOrganizationId === PLAYER_ORGANIZATION_ID ||
                    auction.highestBidderOrganizationId === PLAYER_ORGANIZATION_ID,
                )
                .sort((left, right) => left.loanId.localeCompare(right.loanId))
                .map((auction) => ({
                  loanId: auction.loanId,
                  collateralParcelId: auction.collateralParcelId,
                  sellerOrganizationId: auction.sellerOrganizationId,
                  reservePrice: auction.reservePrice,
                  highestBid: auction.highestBid,
                  highestBidderOrganizationId: auction.highestBidderOrganizationId,
                  status: auction.status,
                  closesAtTick: auction.closesAtTick,
                })),
              loanPolicy: {
                minimumPrincipal: LOAN_POLICY.minimumPrincipal,
                maximumPrincipal: LOAN_POLICY.maximumPrincipal,
                allowedTermsMonths: [...LOAN_POLICY.allowedTermsMonths],
                collateralLoanToValuePercent: LOAN_POLICY.collateralLoanToValuePercent,
                maximumDebt: LOAN_POLICY.maximumDebt,
              },
            },
            taxation: {
              beneficiaryOrganizationId: MUNICIPALITY_ORGANIZATION_ID,
              propertyRateBps: propertyTaxRateBps,
              transferRateBps: effectiveTaxRateBps(
                state.phase2.taxation.transferRateBps,
                state.phase2.ordinance.status === "active"
                  ? state.phase2.ordinance.transferTaxModifierPercent
                  : 0,
              ),
              nextSettlementTick: state.phase2.taxation.nextSettlementTick,
              lastSettlementTick: state.phase2.taxation.lastSettlementTick,
              totalCollected: state.phase2.taxation.totalCollected,
              playerArrears:
                state.phase2.taxation.arrearsByOrganizationId[PLAYER_ORGANIZATION_ID] ?? 0,
              projectedMonthlyPropertyTax: propertyTaxExpense,
            },
            inventory: { ...playerInventory },
            production: [...state.phase2.facilities.values()]
              .filter(
                (facility) =>
                  facility.ownerOrganizationId === PLAYER_ORGANIZATION_ID &&
                  facility.kind === "physical",
              )
              .sort((left, right) => left.id.localeCompare(right.id))
              .map((facility) => {
                const building = facility.buildingId
                  ? state.phase2.buildings.get(facility.buildingId)
                  : undefined;
                const conditionPercent = building?.condition ?? facility.conditionPercent;
                const numerator =
                  facility.outputAmount *
                  facility.suitabilityPercent *
                  conditionPercent *
                  facility.upgradePercent;
                return {
                  paused: facility.paused,
                  output: facility.output,
                  cycleProgress: facility.cycleProgress,
                  cycleLength: facility.cycleLength,
                  baseOutputAmount: facility.outputAmount,
                  averageOutputAmount: numerator / 1_000_000,
                  nextCycleOutputAmount: Math.floor((numerator + facility.remainder) / 1_000_000),
                  operational: facility.operational,
                  investmentCost: facility.investmentCost,
                  operatingCost: facility.operatingCost,
                  buildingId: facility.buildingId,
                  suitabilityPercent: facility.suitabilityPercent,
                  conditionPercent,
                  upgradePercent: facility.upgradePercent,
                  remainder: facility.remainder,
                };
              }),
            crew: {
              capacity: PLAYER_CREW_CAPACITY,
              used: [...state.phase2.constructionSites.values()].reduce(
                (total, site) =>
                  total +
                  (site.ownerOrganizationId === PLAYER_ORGANIZATION_ID
                    ? site.assignedCrewIds.length
                    : 0),
                0,
              ),
            },
            crews: [...state.phase2.crews.values()]
              .filter((crew) => crew.organizationId === PLAYER_ORGANIZATION_ID)
              .sort((a, b) => a.id.localeCompare(b.id))
              .map((crew) => {
                const memberIds = [crew.supervisorAgentId, ...crew.workerAgentIds];
                const members = memberIds
                  .map((agentId) => state.agents.get(agentId))
                  .filter((agent): agent is NonNullable<typeof agent> => agent !== undefined);
                const assignedWorkOrderId =
                  [...state.phase2.constructionSites.values()].find((site) =>
                    site.assignedCrewIds.includes(crew.id),
                  )?.id ?? null;
                const districtId =
                  members.length === memberIds.length &&
                  members.every((agent) => agent.districtId === members[0]!.districtId)
                    ? members[0]!.districtId
                    : null;
                const firstTravel = members[0]?.travel;
                const travel = firstTravel
                  ? members.every(
                      (agent) =>
                        agent.travel?.toDistrictId === firstTravel.toDistrictId &&
                        agent.travel.arriveAtTick === firstTravel.arriveAtTick,
                    )
                    ? {
                        toDistrictId: firstTravel.toDistrictId,
                        arriveAtTick: firstTravel.arriveAtTick,
                      }
                    : null
                  : null;
                const availableForTransfer =
                  districtId !== null &&
                  assignedWorkOrderId === null &&
                  members.every(
                    (agent) =>
                      !agent.travel &&
                      agent.state === "idle" &&
                      agent.task === null &&
                      !agent.returningToBase,
                  );
                const transferDestinationIds =
                  availableForTransfer && districtId
                    ? state.world.city.districtIds.filter(
                        (destinationId) =>
                          destinationId !== districtId &&
                          districtRoute(state, districtId, destinationId) !== null,
                      )
                    : [];
                return {
                  ...crew,
                  workerAgentIds: [...crew.workerAgentIds],
                  assignedWorkOrderId,
                  districtId,
                  travel,
                  availableForTransfer,
                  transferDestinationIds,
                };
              }),
            influence: state.phase2.influenceByOrganizationId.get(PLAYER_ORGANIZATION_ID) ?? 0,
            constructionOptions: Object.values(BUILDING_DEFINITIONS)
              .filter((definition) => !definition.municipal)
              .map((definition) => ({
                type: definition.type,
                name: definition.name,
                allowedUses: [...definition.allowedUses],
                municipal: definition.municipal,
                densityBonusFloors:
                  state.phase2.ordinance.status === "active"
                    ? state.phase2.ordinance.densityBonusFloors
                    : 0,
                densityBonusFarPercent:
                  state.phase2.ordinance.status === "active"
                    ? state.phase2.ordinance.densityBonusFarPercent
                    : 0,
                cost: Math.round(
                  definition.cost * (1 + materialCostModifierPercentFor(state) / 100),
                ),
                baseCost: definition.cost,
                workRequired: Math.round(effectiveConstructionWorkRequired(state, definition) / 2),
                capacity: definition.capacity,
                baseRent: definition.baseRent,
                resources: { ...definition.resources },
                upgradeCost: definition.upgradeCost,
                upgradeWorkRequired: definition.upgradeWorkRequired,
                upgradeResources: { ...UPGRADE_RESOURCES },
                upgradeRentBonusPercent: UPGRADE_RENT_BONUS_PERCENT,
                production: definition.production ? { ...definition.production } : null,
                siteRequirements: { ...definition.siteRequirements },
              })),
            buildings: observedBuildings
              .sort((left, right) => left.id.localeCompare(right.id))
              .map((building) => ({
                /**
                 * Publicación explícita (H2-01): los campos geométricos del dominio viajan hasta el
                 * renderer para que un edificio multi-celda se coloque y ordene por su huella real y
                 * no por el anchor de la parcela. Se acabó el `{...building}` que dependía de
                 * propiedades que el schema no declaraba y que Zod filtraba en el navegador.
                 */
                id: building.id,
                ownerOrganizationId: building.ownerOrganizationId,
                productionFacilityId: building.productionFacilityId ?? null,
                parcelIds: [...building.parcelIds],
                districtId: building.districtId,
                type: building.type,
                headquartersVariantId: building.headquartersVariantId ?? null,
                headquartersAccess: building.headquartersAccess
                  ? {
                      main: { ...building.headquartersAccess.main },
                      service: { ...building.headquartersAccess.service },
                    }
                  : null,
                footprintCells: building.footprintCells.map((cell) => ({ ...cell })),
                siteCells: projectedSiteCells(state, building.parcelIds, building.siteCells),
                orientation: building.orientation,
                floors: building.floors,
                form: building.form,
                level: building.level,
                condition: building.condition,
                tenantIds:
                  building.ownerOrganizationId === PLAYER_ORGANIZATION_ID
                    ? [...building.tenantIds]
                    : [],
                tenantId:
                  building.ownerOrganizationId === PLAYER_ORGANIZATION_ID
                    ? building.tenantId
                    : null,
                capacity: BUILDING_DEFINITIONS[building.type].capacity,
                upgraded: building.upgraded,
                structuralIntegrity: building.structuralIntegrity,
                state: building.state,
                casualtiesTotal: { ...building.casualtiesTotal },
                effectiveRent:
                  building.ownerOrganizationId === PLAYER_ORGANIZATION_ID
                    ? askingRentFor(state, building)
                    : 0,
                maintenanceCost: MAINTENANCE_POLICY.costsByBuildingType[building.type],
                maintenanceDue:
                  MAINTENANCE_POLICY.costsByBuildingType[building.type] +
                  (state.phase2.maintenance.backlogByBuildingId[building.id] ?? 0),
              })),
            constructionSites: [...state.phase2.constructionSites.values()]
              .filter((site) => observedSiteIds.has(site.id))
              .sort((left, right) => left.id.localeCompare(right.id))
              .map((site) => ({
                id: site.id,
                parcelIds: [...site.parcelIds],
                districtId: site.districtId,
                ownerOrganizationId: site.ownerOrganizationId,
                buildingType: site.buildingType,
                headquartersVariantId: site.headquartersVariantId ?? null,
                headquartersAccess: site.headquartersAccess
                  ? {
                      main: { ...site.headquartersAccess.main },
                      service: { ...site.headquartersAccess.service },
                    }
                  : null,
                footprintCells: site.footprintCells.map((cell) => ({ ...cell })),
                siteCells: projectedSiteCells(state, site.parcelIds),
                orientation: site.orientation,
                floors: site.floors,
                form: site.form,
                progress: site.progress,
                workRequired: site.workRequired,
                upgradeBuildingId: site.upgradeBuildingId,
                repairBuildingId: site.repairBuildingId,
                crewCapacity: site.crewCapacity,
                kind: site.kind,
                assignedCrewIds: [...site.assignedCrewIds],
                assignedTechnicianId: site.assignedTechnicianId,
              })),
            tenants: [...state.phase2.tenants.values()]
              .sort((left, right) => left.id.localeCompare(right.id))
              .map((tenant) => ({
                id: tenant.id,
                profile: tenant.profile,
                preferredBuildingType: tenant.preferredBuildingType,
                activeContractBuildingId: tenant.activeContractBuildingId,
                leaseRemaining: tenant.leaseRemaining,
                budget: tenant.budget,
                satisfaction: tenant.satisfaction,
                status: tenant.status,
                size: tenant.size,
                segmentId: tenant.segmentId,
                searchMonths: tenant.searchMonths,
                incomeFactorPercent: tenant.incomeFactorPercent,
                origin: tenant.origin,
                marketDistrictId: tenant.marketDistrictId,
              })),
            municipal: describeMunicipalBudget(state),
            politics: describeMunicipalPolitics(state),
            urbanServices: describeUrbanServices(state),
            employment: describeEmployment(state),
            housingMarket: {
              lastSettlementTick: state.phase2.housingMarket.lastSettlementTick,
              arrivalsTotal: state.phase2.housingMarket.arrivalsTotal,
              departuresTotal: state.phase2.housingMarket.departuresTotal,
              maximumSearchMonths: HOUSING_MARKET_POLICY.maximumSearchMonths,
              rentIndexPercentByBuildingType: {
                ...state.phase2.housingMarket.rentIndexPercentByBuildingType,
              },
              vacancyPercentByBuildingType: vacancyPercentByBuildingType(state),
              segments: describeHousingMarket(state),
            },
            macroEvents: {
              active: state.phase2.macroEvents.events.map((event) => ({
                id: event.id,
                type: event.type,
                label: MACRO_EVENT_LABELS[event.type],
                startTick: event.startTick,
                endTick: event.endTick,
                intensity: event.intensity,
                modifiers: { ...event.modifiers },
              })),
              aggregatedModifiers: { ...activeMacroModifiers(state) },
              nextCheckTick: state.phase2.macroEvents.nextCheckTick,
            },
            automation: {
              policies: { ...state.phase2.automation },
              routineTaskCount: describeAutomation(state).routineTaskCount,
            },
            publicContracts: (() => {
              const report = describePublicContracts(state);
              return {
                open: report.open.map((contract) => ({
                  id: contract.id,
                  kind: contract.kind,
                  title: contract.title,
                  budget: contract.budget,
                  bond: contract.bond,
                  requiredBuildings: contract.requiredBuildings,
                  closesAtTick: contract.closesAtTick,
                  executesAtTick: contract.executesAtTick,
                  status: contract.status as "open" | "awarded",
                  awardedToOrganizationId: contract.awardedToOrganizationId,
                  awardedAmount: contract.awardedAmount,
                  bidCount: contract.bids.length,
                  playerBid:
                    contract.bids.find((bid) => bid.organizationId === PLAYER_ORGANIZATION_ID)
                      ?.amount ?? null,
                })),
                history: report.history.map((contract) => ({
                  id: contract.id,
                  kind: contract.kind,
                  title: contract.title,
                  status: contract.status as "completed" | "failed" | "defaulted",
                  awardedToOrganizationId: contract.awardedToOrganizationId,
                  awardedAmount: contract.awardedAmount,
                })),
                reliability: report.reliability,
              };
            })(),
            reputation: (() => {
              const report = describeReputation(state);
              return {
                standingByGroup: report.standingByGroup,
                bankRateModifierBps: report.bankRateModifierBps,
                residentFactorPercent: report.residentFactorPercent,
                influenceGainPerMonth: report.influenceGainPerMonth,
                facts: report.facts,
              };
            })(),
            intelligence: (() => {
              const report = describeIntelligence(state);
              return {
                commissionCost: report.commissionCost,
                cooldownRemainingTicks: report.cooldownRemainingTicks,
                staleAfterMonths: report.staleAfterMonths,
                kinds: report.kinds,
                estimates: report.estimates,
              };
            })(),
            ordinance: {
              id: state.phase2.ordinance.id,
              name: state.phase2.ordinance.name,
              status: state.phase2.ordinance.status,
              expiresAtTick: state.phase2.ordinance.expiresAtTick,
              materialCostModifierPercent: state.phase2.ordinance.materialCostModifierPercent,
              rentModifierPercent: state.phase2.ordinance.rentModifierPercent,
              influenceRequired: state.phase2.ordinance.influenceRequired,
              approvalChancePercent: state.phase2.ordinance.approvalChancePercent,
              propertyTaxModifierPercent: state.phase2.ordinance.propertyTaxModifierPercent,
              transferTaxModifierPercent: state.phase2.ordinance.transferTaxModifierPercent,
              permitApprovalModifierPercent: state.phase2.ordinance.permitApprovalModifierPercent,
              densityBonusFloors: state.phase2.ordinance.densityBonusFloors,
              densityBonusFarPercent: state.phase2.ordinance.densityBonusFarPercent,
              densityAppliesToRole: state.phase2.ordinance.densityAppliesToRole,
            },
            policyOptions: MUNICIPAL_POLICY_CATALOG.map((policy) => ({
              id: policy.id,
              name: policy.name,
              materialCostModifierPercent: policy.materialCostModifierPercent,
              rentModifierPercent: policy.rentModifierPercent,
              influenceRequired: policy.influenceRequired,
              approvalChancePercent: policy.approvalChancePercent,
              propertyTaxModifierPercent: policy.propertyTaxModifierPercent,
              transferTaxModifierPercent: policy.transferTaxModifierPercent,
              permitApprovalModifierPercent: policy.permitApprovalModifierPercent,
              densityBonusFloors: policy.densityBonusFloors,
              densityBonusFarPercent: policy.densityBonusFarPercent,
              densityAppliesToRole: policy.densityAppliesToRole,
            })),
            illegalRoute: {
              detectionChancePercent: Math.min(
                100,
                ILLEGAL_ROUTE.baseDetectionChancePercent +
                  (state.phase2.crime.heatByOrganizationId[PLAYER_ORGANIZATION_ID] ?? 0) * 5 +
                  state.phase2.crime.policePressure * 3,
              ),
              benefitOnSuccess: ILLEGAL_ROUTE.benefitOnSuccess,
              heatOnAttempt: ILLEGAL_ROUTE.heatOnAttempt,
              fineOnDetection: ILLEGAL_ROUTE.fineOnDetection,
              cooldownRemainingTicks: Math.max(
                0,
                (state.phase2.crime.nextAvailableTickByOrganizationId[PLAYER_ORGANIZATION_ID] ??
                  0) - state.clock.tick,
              ),
            },
            market: {
              prices: {
                cement: effectiveMarketPriceFor(state, "cement"),
                brick: effectiveMarketPriceFor(state, "brick"),
                steel: effectiveMarketPriceFor(state, "steel"),
              },
            },
            maintenance: {
              policy: state.phase2.maintenance.policy,
              nextSettlementTick: state.phase2.maintenance.nextSettlementTick,
              lastSettlementTick: state.phase2.maintenance.lastSettlementTick,
              monthlyCost: maintenanceExpense,
              backlog: Object.entries(state.phase2.maintenance.backlogByBuildingId).reduce(
                (total, [buildingId, amount]) =>
                  state.phase2.buildings.get(buildingId as import("@landlord/shared").BuildingId)
                    ?.ownerOrganizationId === PLAYER_ORGANIZATION_ID
                    ? total + amount
                    : total,
                0,
              ),
              repairCost: REPAIR_COST,
              repairWorkRequired: REPAIR_WORK_REQUIRED,
            },
            insurance: {
              insurerOrganizationId: INSURANCE_POLICY.insurerOrganizationId,
              offers: [...state.phase2.buildings.values()]
                .filter(
                  (building) =>
                    building.ownerOrganizationId === PLAYER_ORGANIZATION_ID &&
                    building.state !== "ruin" &&
                    !["active", "lapsed"].includes(
                      state.phase2.insurance.contractsByBuildingId[building.id]?.status ?? "",
                    ),
                )
                .flatMap((building) =>
                  (["fire_basic", "fire_plus"] as const).map((coverage) => ({
                    buildingId: building.id,
                    coverage,
                    ...calculateInsuranceOffer(building, coverage),
                  })),
                ),
              contracts: Object.values(state.phase2.insurance.contractsByBuildingId)
                .filter(
                  (contract) =>
                    state.phase2.buildings.get(contract.buildingId)?.ownerOrganizationId ===
                    PLAYER_ORGANIZATION_ID,
                )
                .sort((left, right) => left.buildingId.localeCompare(right.buildingId))
                .map((contract) => ({ ...contract, exclusions: [...contract.exclusions] })),
              claims: Object.values(state.phase2.insurance.claimsByIncidentId)
                .filter(
                  (claim) =>
                    state.phase2.buildings.get(claim.buildingId)?.ownerOrganizationId ===
                    PLAYER_ORGANIZATION_ID,
                )
                .sort((left, right) => left.incidentId.localeCompare(right.incidentId))
                .map((claim) => ({ ...claim })),
            },
            recentTransactions: state.phase2.transactions
              .filter((transaction) => transaction.organizationId === PLAYER_ORGANIZATION_ID)
              .slice(-24)
              .reverse()
              .map(({ tick, cause, amount, direction }) => ({ tick, cause, amount, direction })),
            incidents: [...state.phase2.incidents.values()]
              .sort((a, b) => b.createdAtTick - a.createdAtTick || a.id.localeCompare(b.id))
              .slice(0, 20)
              .map((incident) => ({
                id: incident.id,
                buildingId: incident.buildingId,
                origin: incident.origin,
                intensity: incident.intensity,
                status: incident.status,
                casualties: { ...incident.casualties },
                createdAtTick: incident.createdAtTick,
              })),
            /** Sólo huella observable: la intención y el razonamiento del rival no salen del motor. */
            rival: {
              parcels: [...state.phase2.parcels.values()].filter(
                (parcel) => parcel.ownerOrganizationId === RIVAL_ORGANIZATION_ID,
              ).length,
              buildings: [...state.phase2.buildings.values()].filter(
                (building) => building.ownerOrganizationId === RIVAL_ORGANIZATION_ID,
              ).length,
              occupiedBuildings: [...state.phase2.buildings.values()].filter(
                (building) =>
                  building.ownerOrganizationId === RIVAL_ORGANIZATION_ID &&
                  building.tenantIds.length > 0,
              ).length,
            },
            heat: state.phase2.crime.heatByOrganizationId[PLAYER_ORGANIZATION_ID] ?? 0,
            policePressure: state.phase2.crime.policePressure,
            lastCrimeOutcome: state.phase2.crime.lastOutcome,
            publicOpportunity: {
              policyId: state.phase2.ordinance.id,
              name: state.phase2.ordinance.name,
            },
          },
        }
      : {}),
  };
  /**
   * Autovalidación en el productor (V.k.1), limitada al slice contractual. Validar la proyección
   * entera costaba en el worker 4,95 ms p50 / 7,57 ms p95 con el distrito inicial y 28,24 / 36,56 ms
   * con la ciudad densa de 800 parcelas —y el payload se publica cada 2 ticks—, muy por encima del
   * presupuesto < 2 ms que D-085 fijó para la red viarial. El slice cuesta 0,024 ms p50 /
   * 0,041 ms p95 (200 muestras, seed 7) y es donde vive el riesgo que D-085 documentó: un campo de
   * agente declarado sólo en el tipo desaparece en silencio en el viaje worker→UI. La cobertura del
   * objeto completo no se pierde, vive en el test versionado `no recorta ninguna ruta del objeto
   * producido al pasar por el esquema`, que compara el `keyPaths` producido contra el del esquema.
   */
  viewProjectionV3Schema.shape.agents.parse(projection.agents);
  viewProjectionV3Schema.shape.movement.parse(projection.movement);
  return projection;
}
