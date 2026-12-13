import { describe, expect, it } from "vitest";
import {
  parseCommandId,
  parseMoney,
  parsePersonId,
  parseCityProfileId,
  parseOrganizationId,
  type CityProfileId,
  type FactionProfileId,
  type AutomationFinanceMode,
  type AutomationPropertyMode,
  type BuildingDefinition,
  type BuildingType,
  type ConstructionSiteId,
  type CrewId,
  type MaintenancePolicy,
  type Money,
  type Parcel,
  type ParcelId,
  type ProductCommand,
  type ResourceKind,
} from "@landlord/shared";
import { detectInvariantViolations, measureBalance, type BalanceMetrics } from "./balance";
import { buildBuildingIndex, buildingsOnParcel } from "./building-index";
import { developmentCodeById, isBuildingAllowedByDevelopmentCode } from "./development-codes";
import { dispatchProductCommand, type ProductCommandResult } from "./commands";
import {
  BUILDING_DEFINITIONS,
  GAME_DAY_TICKS,
  GAME_MONTH_TICKS,
  RIVAL_ORGANIZATION_ID,
  PLAYER_ORGANIZATION_ID,
  calculateTax,
  effectiveTaxRateBps,
} from "./game-data";
import { effectiveMarketPriceFor, materialCostModifierPercentFor } from "./macro-events";
import { createInitialState, type GameState } from "./state";
import { advanceProductSystems } from "./systems";
import { calculateOrganizationValuation } from "./valuation";

const environment = globalThis as typeof globalThis & {
  process?: { env?: Record<string, string | undefined> };
  console?: { log(value: string): void };
};

/**
 * Campaña de balance **jugable**: arranca de `createInitialState(seed)` (distrito generado, 12 000 de
 * caja, inventario y cuadrillas autoradas) y sólo actúa mediante comandos reales despachados como la
 * persona/organización del jugador. No usa `createScaledCity`: ese mundo es un arnés de carga con
 * 5 000 000 de caja y activos regalados, y su campaña vive aparte en `balance.test.ts`.
 */

const PLAYER_PERSON_ID = parsePersonId("person_00000001");
const RESOURCES: readonly ResourceKind[] = ["cement", "brick", "steel"];
const STARTING_CASH = 12_000;
const FINANCE_CASH_FLOOR = parseMoney(2_000);

type StrategyId = "passive" | "maintained" | "delegated_deferred" | "delegated_balanced";

type StrategyDefinition = {
  id: StrategyId;
  maintenance: MaintenancePolicy;
  property: AutomationPropertyMode;
  finance: AutomationFinanceMode;
  maintenanceRepairThreshold: number | null;
};

/**
 * Las cuatro políticas comparables, expresadas sólo con `SetMaintenancePolicy` y
 * `SetAutomationPolicy`. `passive` reproduce la postura inicial de la partida salvo el mantenimiento,
 * que se fija en diferido para que la pareja passive/maintained aísle esa política.
 */
const STRATEGIES: readonly StrategyDefinition[] = [
  {
    id: "passive",
    maintenance: "deferred",
    property: "manual",
    finance: "manual",
    maintenanceRepairThreshold: null,
  },
  {
    id: "maintained",
    maintenance: "balanced",
    property: "manual",
    finance: "manual",
    maintenanceRepairThreshold: null,
  },
  {
    id: "delegated_deferred",
    maintenance: "deferred",
    property: "fill_vacancies",
    finance: "cover_shortfall",
    maintenanceRepairThreshold: null,
  },
  {
    id: "delegated_balanced",
    maintenance: "balanced",
    property: "fill_vacancies",
    finance: "cover_shortfall",
    maintenanceRepairThreshold: 40,
  },
];

const STRATEGY_IDS: readonly StrategyId[] = STRATEGIES.map((strategy) => strategy.id);

type CommandTally = {
  accepted: number;
  rejected: number;
  rejectionCodes: Record<string, number>;
};

type CommandAudit = Record<string, CommandTally>;

type PlayableCommand = Exclude<ProductCommand, { type: "PlaceTestStructure" }>;

/** El borrador que escribe la campaña; la identidad la añade siempre el emisor. */
type CommandDraft = {
  [TType in PlayableCommand["type"]]: Omit<
    Extract<PlayableCommand, { type: TType }>,
    "commandId" | "issuedByPersonId" | "actingAsOrganizationId"
  >;
}[PlayableCommand["type"]];

type CommandSender = {
  setMaintenancePolicy(policy: MaintenancePolicy): ProductCommandResult;
  setAutomationPolicy(payload: {
    property: AutomationPropertyMode;
    finance: AutomationFinanceMode;
    maintenanceRepairThreshold: number | null;
    financeCashFloor: Money;
  }): ProductCommandResult;
  buyParcel(parcelId: ParcelId): ProductCommandResult;
  buyMaterials(resource: ResourceKind, amount: number): ProductCommandResult;
  requestPermit(parcelIds: [ParcelId], buildingType: BuildingType): ProductCommandResult;
  startConstruction(parcelIds: [ParcelId], buildingType: BuildingType): ProductCommandResult;
  allocateCrew(constructionSiteId: ConstructionSiteId, crewCapacity: 1 | 2): ProductCommandResult;
  assignCrewToWorkOrder(crewId: CrewId, workOrderId: ConstructionSiteId): ProductCommandResult;
};

/**
 * Despacha comandos reales del jugador y contabiliza aceptados/rechazados por tipo y código, para que
 * el dataset pueda auditar que cada estrategia hizo algo y no quedó bloqueada en silencio.
 */
function createCommandSender(state: GameState, prefix: string, audit: CommandAudit): CommandSender {
  let counter = 0;
  const emit = (command: PlayableCommand): ProductCommandResult => {
    const result = dispatchProductCommand(state, command);
    const tally = (audit[command.type] ??= {
      accepted: 0,
      rejected: 0,
      rejectionCodes: {},
    });
    if (result.accepted) {
      tally.accepted += 1;
      return result;
    }
    tally.rejected += 1;
    tally.rejectionCodes[result.code] = (tally.rejectionCodes[result.code] ?? 0) + 1;
    return result;
  };
  const withIdentity = (draft: CommandDraft): PlayableCommand => {
    counter += 1;
    return {
      ...draft,
      commandId: parseCommandId(`${prefix}-${counter}`),
      issuedByPersonId: PLAYER_PERSON_ID,
      actingAsOrganizationId: PLAYER_ORGANIZATION_ID,
    } as PlayableCommand;
  };
  return {
    setMaintenancePolicy: (policy) =>
      emit(withIdentity({ type: "SetMaintenancePolicy", payload: { policy } })),
    setAutomationPolicy: (payload) =>
      emit(withIdentity({ type: "SetAutomationPolicy", payload: { ...payload } })),
    buyParcel: (parcelId) => emit(withIdentity({ type: "BuyParcel", payload: { parcelId } })),
    buyMaterials: (resource, amount) =>
      emit(withIdentity({ type: "BuyMaterials", payload: { resource, amount } })),
    requestPermit: (parcelIds, buildingType) =>
      emit(withIdentity({ type: "RequestPermit", payload: { parcelIds, buildingType } })),
    startConstruction: (parcelIds, buildingType) =>
      emit(withIdentity({ type: "StartConstruction", payload: { parcelIds, buildingType } })),
    allocateCrew: (constructionSiteId, crewCapacity) =>
      emit(withIdentity({ type: "AllocateCrew", payload: { constructionSiteId, crewCapacity } })),
    assignCrewToWorkOrder: (crewId, workOrderId) =>
      emit(withIdentity({ type: "AssignCrewToWorkOrder", payload: { crewId, workOrderId } })),
  };
}

function playerCash(state: GameState): number {
  return state.phase2.balances.get(PLAYER_ORGANIZATION_ID) ?? 0;
}

function playerInventory(state: GameState) {
  return state.phase2.inventories.get(PLAYER_ORGANIZATION_ID)!;
}

/** Edificio rentable más barato que el código admite; `null` si la parcela sólo permite producción. */
function rentableDefinitionFor(codeId: Parcel["developmentCodeId"]): BuildingDefinition | null {
  const code = developmentCodeById(codeId);
  const candidates = Object.values(BUILDING_DEFINITIONS)
    .filter(
      (definition) =>
        definition.capacity > 0 && isBuildingAllowedByDevelopmentCode(definition, code),
    )
    .sort((left, right) => left.cost - right.cost || left.type.localeCompare(right.type));
  return candidates[0] ?? null;
}

/**
 * Ciclo de expansión más barato disponible. Termina primero lo que la organización ya posee (parcela
 * propia sin edificio ni obra) y sólo después compra suelo libre: el mismo criterio para las cuatro
 * estrategias, ordenado por coste total del ciclo y desempate por id de parcela.
 */
function expansionTarget(
  state: GameState,
): { parcel: Parcel; definition: BuildingDefinition; owned: boolean } | null {
  const busyParcelIds = new Set(
    [...state.phase2.constructionSites.values()].map((site) => site.parcelIds[0]!),
  );
  /** V.d: la cuadrilla sólo trabaja en su distrito, así que la rutina no compra suelo inalcanzable. */
  const playerDistricts = new Set(
    [...state.agents.values()]
      .filter(
        (agent) =>
          agent.organizationId === PLAYER_ORGANIZATION_ID &&
          agent.state !== "dead" &&
          agent.state !== "injured",
      )
      .map((agent) => agent.districtId),
  );
  const buildingIndex = buildBuildingIndex(state);
  const candidates = [...state.phase2.parcels.values()]
    .filter(
      (parcel) =>
        buildingsOnParcel(buildingIndex, parcel.id).length === 0 &&
        !busyParcelIds.has(parcel.id) &&
        playerDistricts.has(parcel.districtId),
    )
    .filter(
      (parcel) =>
        parcel.ownerOrganizationId === PLAYER_ORGANIZATION_ID ||
        parcel.ownerOrganizationId === null,
    )
    .map((parcel) => ({
      parcel,
      definition: rentableDefinitionFor(parcel.developmentCodeId),
      owned: parcel.ownerOrganizationId === PLAYER_ORGANIZATION_ID,
    }))
    .filter(
      (entry): entry is { parcel: Parcel; definition: BuildingDefinition; owned: boolean } =>
        entry.definition !== null,
    )
    .map((entry) => ({ ...entry, total: expansionBudget(state, entry.parcel, entry.definition) }))
    .sort(
      (left, right) =>
        left.total.total - right.total.total || left.parcel.id.localeCompare(right.parcel.id),
    );
  const cheapest = candidates[0];
  return cheapest
    ? { parcel: cheapest.parcel, definition: cheapest.definition, owned: cheapest.owned }
    : null;
}

/**
 * Presupuesto exacto del ciclo de expansión con los mismos modificadores que aplican los comandos
 * (ordenanza y macroeventos), para que la rutina no gaste en materiales y luego no pueda construir.
 */
function expansionBudget(
  state: GameState,
  parcel: Parcel,
  definition: BuildingDefinition,
): {
  total: number;
  missing: Record<ResourceKind, number>;
  materialsFit: boolean;
} {
  const owned = parcel.ownerOrganizationId === PLAYER_ORGANIZATION_ID;
  const transferRateBps = effectiveTaxRateBps(
    state.phase2.taxation.transferRateBps,
    state.phase2.ordinance.status === "active"
      ? state.phase2.ordinance.transferTaxModifierPercent
      : 0,
  );
  const transferTax = owned ? 0 : calculateTax(parcel.marketValue, transferRateBps);
  const inventory = playerInventory(state);
  const missing = { cement: 0, brick: 0, steel: 0 } as Record<ResourceKind, number>;
  for (const resource of RESOURCES) {
    missing[resource] = Math.max(0, definition.resources[resource] - inventory[resource]);
  }
  const materialCost = RESOURCES.reduce(
    (total, resource) => total + missing[resource] * effectiveMarketPriceFor(state, resource),
    0,
  );
  const buildCost = parseMoney(
    Math.max(0, Math.round(definition.cost * (1 + materialCostModifierPercentFor(state) / 100))),
  );
  const used = inventory.cement + inventory.brick + inventory.steel;
  const missingTotal = RESOURCES.reduce((total, resource) => total + missing[resource], 0);
  return {
    total: (owned ? 0 : parcel.marketValue) + transferTax + materialCost + buildCost,
    missing,
    materialsFit: missingTotal <= inventory.capacity - used,
  };
}

function playerConstructionSites(state: GameState) {
  return [...state.phase2.constructionSites.values()]
    .filter((site) => site.ownerOrganizationId === PLAYER_ORGANIZATION_ID)
    .sort((left, right) => left.id.localeCompare(right.id));
}

/**
 * Suma de los valores de catálogo autorados del suelo y los edificios del jugador. Es una lectura
 * derivada para poder comparar estrategias que reinvierten de forma distinta: no es una tasación, no
 * entra en el estado y no cambia ninguna regla económica.
 */
function playerAssetBookValue(state: GameState): number {
  let total = 0;
  const index = buildBuildingIndex(state);
  for (const parcel of state.phase2.parcels.values()) {
    if (parcel.ownerOrganizationId !== PLAYER_ORGANIZATION_ID) continue;
    total += parcel.marketValue;
    for (const building of buildingsOnParcel(index, parcel.id)) {
      total += BUILDING_DEFINITIONS[building.type].cost;
    }
  }
  return total;
}

function freePlayerCrew(state: GameState) {
  const busy = new Set(
    [...state.phase2.constructionSites.values()].flatMap((site) => site.assignedCrewIds),
  );
  return (
    [...state.phase2.crews.values()]
      .filter((crew) => crew.organizationId === PLAYER_ORGANIZATION_ID && !busy.has(crew.id))
      .sort((left, right) => left.id.localeCompare(right.id))[0] ?? null
  );
}

/**
 * Rutina de crecimiento común e idéntica para las cuatro estrategias: cerrar el ciclo de expansión más
 * barato (comprar la parcela si no es propia, comprar los materiales que faltan, pedir el permiso,
 * iniciar la obra y asignar una cuadrilla), un ciclo por día de juego y sólo mientras la caja cubra el
 * coste exacto. No toca el mantenimiento, la ocupación ni la financiación: ésas son la política que se
 * compara, y ninguna estrategia obtiene recursos gratis ni se salta una validación.
 */
function runGrowthRoutine(state: GameState, send: CommandSender): void {
  const ownSiteInProgress = playerConstructionSites(state).some(
    (site) => site.kind === "construction",
  );
  if (!ownSiteInProgress) {
    const target = expansionTarget(state);
    if (target) {
      const budget = expansionBudget(state, target.parcel, target.definition);
      if (budget.materialsFit && playerCash(state) >= budget.total) {
        const ready = target.owned || send.buyParcel(target.parcel.id).accepted;
        if (ready) {
          for (const resource of RESOURCES) {
            const amount = budget.missing[resource];
            if (amount > 0) send.buyMaterials(resource, amount);
          }
          send.requestPermit([target.parcel.id], target.definition.type);
          send.startConstruction([target.parcel.id], target.definition.type);
        }
      }
    }
  }
  // Sólo las obras nuevas que abre esta rutina: los partes de reparación los gestiona la política.
  for (const site of playerConstructionSites(state)) {
    if (site.kind !== "construction" || site.assignedCrewIds.length > 0) continue;
    const crew = freePlayerCrew(state);
    if (!crew) break;
    send.allocateCrew(site.id, 2);
    send.assignCrewToWorkOrder(crew.id, site.id);
  }
}

type PlayableOutcome = {
  strategy: StrategyId;
  seed: number;
  cityProfileId: string;
  rivalStrategy: FactionProfileId;
  playerCash: number;
  /** Deuda viva de la organización del jugador; `metrics.debt` suma la de todo el distrito. */
  playerDebt: number;
  worldParcelCount: number;
  playerParcels: number;
  playerBuildings: number;
  playerAssetBookValue: number;
  playerMetrics: OrganizationCampaignMetrics;
  rivalMetrics: OrganizationCampaignMetrics;
  acceptedCommands: number;
  rejectedCommands: number;
  audit: CommandAudit;
  metrics: BalanceMetrics;
  violations: string[];
  milestones: CampaignMilestone[];
};

type OrganizationCampaignMetrics = {
  equity: number;
  cash: number;
  parcels: number;
  buildings: number;
  occupiedUnits: number;
  vacantUnits: number;
  rentalIncome: number;
  monthsWithoutRent: number;
  outstandingDebt: number;
  defaultedLoans: number;
  productionFacilities: number;
  rejectedDecisions: number;
  economicInactivityAtClose: boolean;
};

type CampaignMilestone = {
  month: number;
  player: OrganizationCampaignMetrics;
  rival: OrganizationCampaignMetrics;
  playerInventory: ReturnType<typeof playerInventory>;
  production: {
    playerOperationCount: number;
    rivalOperationCount: number;
    playerOperatingCost: number;
    rivalOperatingCost: number;
  };
  works: {
    playerOpen: number;
    playerUnassigned: number;
    rivalOpen: number;
    rivalUnassigned: number;
  };
  crews: {
    playerTotal: number;
    playerAvailable: number;
    playerAssigned: number;
    playerTravellingAgents: number;
    rivalTotal: number;
    rivalAvailable: number;
    rivalAssigned: number;
    rivalTravellingAgents: number;
  };
  incidents: { total: number; active: number };
};

const CAMPAIGN_MILESTONES = [1, 6, 12, 18, 24] as const;

function campaignOrganizationMetrics(
  state: GameState,
  organizationId: ReturnType<typeof parseOrganizationId>,
  months: number,
  rejectedDecisions: number,
): OrganizationCampaignMetrics {
  const valuation = calculateOrganizationValuation(state, organizationId);
  const buildings = [...state.phase2.buildings.values()].filter(
    (building) => building.ownerOrganizationId === organizationId,
  );
  const occupiedUnits = buildings.reduce((total, building) => total + building.tenantIds.length, 0);
  const vacantUnits = buildings
    .filter((building) => building.state === "operational")
    .reduce(
      (total, building) =>
        total +
        Math.max(0, BUILDING_DEFINITIONS[building.type].capacity - building.tenantIds.length),
      0,
    );
  const monthlyRent = Array.from({ length: months }, (_, month) =>
    state.phase2.transactions
      .filter(
        (transaction) =>
          transaction.organizationId === organizationId &&
          transaction.cause === "rent_collection" &&
          transaction.direction === "credit" &&
          transaction.tick > month * GAME_MONTH_TICKS &&
          transaction.tick <= (month + 1) * GAME_MONTH_TICKS,
      )
      .reduce((total, transaction) => total + transaction.amount, 0),
  );
  const loans = [...state.phase2.loans.values()].filter(
    (loan) => loan.borrowerOrganizationId === organizationId,
  );
  const rejected =
    rejectedDecisions ||
    (organizationId === RIVAL_ORGANIZATION_ID ? state.phase2.rivalAi.memory.lossCount : 0);
  return {
    equity: valuation.equity,
    cash: valuation.cash,
    parcels: [...state.phase2.parcels.values()].filter(
      (parcel) => parcel.ownerOrganizationId === organizationId,
    ).length,
    buildings: buildings.length,
    occupiedUnits,
    vacantUnits,
    rentalIncome: monthlyRent.reduce((total, income) => total + income, 0),
    monthsWithoutRent: monthlyRent.filter((income) => income === 0).length,
    outstandingDebt: loans
      .filter((loan) => loan.status === "active" || loan.status === "delinquent")
      .reduce((total, loan) => total + loan.outstandingPrincipal, 0),
    defaultedLoans: loans.filter((loan) => loan.status === "defaulted").length,
    productionFacilities: [...state.phase2.facilities.values()].filter(
      (facility) => facility.ownerOrganizationId === organizationId,
    ).length,
    rejectedDecisions: rejected,
    economicInactivityAtClose:
      monthlyRent.at(-1) === 0 &&
      !state.phase2.transactions.some(
        (transaction) =>
          transaction.organizationId === organizationId &&
          transaction.tick > Math.max(0, months - 1) * GAME_MONTH_TICKS &&
          transaction.tick <= state.clock.tick,
      ),
  };
}

function campaignMilestone(
  state: GameState,
  month: number,
  audit: CommandAudit,
): CampaignMilestone {
  const organizationStats = (organizationId: ReturnType<typeof parseOrganizationId>) => {
    const sites = [...state.phase2.constructionSites.values()].filter(
      (site) => site.ownerOrganizationId === organizationId && site.kind === "construction",
    );
    const crews = [...state.phase2.crews.values()].filter(
      (crew) => crew.organizationId === organizationId,
    );
    const busyCrewIds = new Set(
      [...state.phase2.constructionSites.values()].flatMap((site) => site.assignedCrewIds),
    );
    const agents = [...state.agents.values()].filter(
      (agent) => agent.organizationId === organizationId,
    );
    const monthStartTick = (month - 1) * GAME_MONTH_TICKS;
    const productionTransactions = state.phase2.transactions.filter(
      (transaction) =>
        transaction.organizationId === organizationId &&
        transaction.cause === "production_operation" &&
        transaction.direction === "debit" &&
        transaction.tick > monthStartTick &&
        transaction.tick <= month * GAME_MONTH_TICKS,
    );
    return {
      open: sites.length,
      unassigned: sites.filter((site) => site.assignedCrewIds.length === 0).length,
      totalCrews: crews.length,
      availableCrews: crews.filter((crew) => !busyCrewIds.has(crew.id)).length,
      assignedCrews: crews.filter((crew) => busyCrewIds.has(crew.id)).length,
      travellingAgents: agents.filter((agent) => agent.travel).length,
      productionCount: productionTransactions.length,
      operatingCost: productionTransactions.reduce(
        (sum, transaction) => sum + transaction.amount,
        0,
      ),
    };
  };
  const player = organizationStats(PLAYER_ORGANIZATION_ID);
  const rival = organizationStats(RIVAL_ORGANIZATION_ID);
  return {
    month,
    player: campaignOrganizationMetrics(state, PLAYER_ORGANIZATION_ID, month, rejectedTotal(audit)),
    rival: campaignOrganizationMetrics(
      state,
      RIVAL_ORGANIZATION_ID,
      month,
      state.phase2.rivalAi.memory.lossCount,
    ),
    playerInventory: { ...playerInventory(state) },
    production: {
      playerOperationCount: player.productionCount,
      rivalOperationCount: rival.productionCount,
      playerOperatingCost: player.operatingCost,
      rivalOperatingCost: rival.operatingCost,
    },
    works: {
      playerOpen: player.open,
      playerUnassigned: player.unassigned,
      rivalOpen: rival.open,
      rivalUnassigned: rival.unassigned,
    },
    crews: {
      playerTotal: player.totalCrews,
      playerAvailable: player.availableCrews,
      playerAssigned: player.assignedCrews,
      playerTravellingAgents: player.travellingAgents,
      rivalTotal: rival.totalCrews,
      rivalAvailable: rival.availableCrews,
      rivalAssigned: rival.assignedCrews,
      rivalTravellingAgents: rival.travellingAgents,
    },
    incidents: {
      total: state.phase2.incidents.size,
      active: [...state.phase2.incidents.values()].filter(
        (incident) => incident.status === "active",
      ).length,
    },
  };
}

function acceptedTotal(audit: CommandAudit): number {
  return Object.values(audit).reduce((total, tally) => total + tally.accepted, 0);
}

function rejectedTotal(audit: CommandAudit): number {
  return Object.values(audit).reduce((total, tally) => total + tally.rejected, 0);
}

/**
 * Una campaña jugable completa: posición inicial legítima, políticas por comando, rutina de crecimiento
 * común y `months` meses de sistemas de producto.
 */
function runPlayableCampaign(
  strategy: StrategyDefinition,
  seed: number,
  months: number,
  options: { cityProfileId?: CityProfileId; rivalStrategy?: FactionProfileId } = {},
): PlayableOutcome {
  const state = createInitialState(seed, options);
  const audit: CommandAudit = {};
  const milestones: CampaignMilestone[] = [];
  const send = createCommandSender(state, `playable-${strategy.id}-${seed}`, audit);
  send.setMaintenancePolicy(strategy.maintenance);
  send.setAutomationPolicy({
    property: strategy.property,
    finance: strategy.finance,
    maintenanceRepairThreshold: strategy.maintenanceRepairThreshold,
    financeCashFloor: FINANCE_CASH_FLOOR,
  });
  for (let month = 1; month <= months; month += 1) {
    for (let tick = 0; tick < GAME_MONTH_TICKS; tick += 1) {
      advanceProductSystems(state);
      if (state.clock.tick % GAME_DAY_TICKS === 0) runGrowthRoutine(state, send);
    }
    if ((CAMPAIGN_MILESTONES as readonly number[]).includes(month))
      milestones.push(campaignMilestone(state, month, audit));
  }
  const metrics = measureBalance(state);
  const player = metrics.organizations.find(
    (entry) => entry.organizationId === PLAYER_ORGANIZATION_ID,
  );
  return {
    strategy: strategy.id,
    seed,
    cityProfileId: state.world.city.generation.profileId,
    rivalStrategy: state.phase2.rivalAi.strategyProfile,
    playerCash: playerCash(state),
    playerDebt: player?.debt ?? 0,
    worldParcelCount: state.phase2.parcels.size,
    playerParcels: player?.parcels ?? 0,
    playerBuildings: player?.buildings ?? 0,
    playerAssetBookValue: playerAssetBookValue(state),
    playerMetrics: campaignOrganizationMetrics(
      state,
      PLAYER_ORGANIZATION_ID,
      months,
      rejectedTotal(audit),
    ),
    rivalMetrics: campaignOrganizationMetrics(
      state,
      RIVAL_ORGANIZATION_ID,
      months,
      state.phase2.rivalAi.memory.lossCount,
    ),
    acceptedCommands: acceptedTotal(audit),
    rejectedCommands: rejectedTotal(audit),
    audit,
    metrics,
    violations: detectInvariantViolations(state),
    milestones,
  };
}

/**
 * Semillas registradas de la campaña jugable. 16 semillas × 12 meses × 4 estrategias tardan ~70 s en
 * un portátil de desarrollo, muy por debajo del techo de 10 minutos que se fija esta herramienta; cada
 * semilla genera su propio distrito (`worldParcelCount` varía entre 18 y 36 parcelas).
 */
const CAMPAIGN_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const CAMPAIGN_MONTHS = 12;

/** Cada estrategia debe actuar de verdad: sin compras ni obras aceptadas la campaña no mide nada. */
function expectStrategyActed(outcome: PlayableOutcome): void {
  const accepted = (type: string): number => outcome.audit[type]?.accepted ?? 0;
  const label = `${outcome.strategy}:${outcome.seed}`;
  expect(accepted("SetMaintenancePolicy"), label).toBe(1);
  expect(accepted("SetAutomationPolicy"), label).toBe(1);
  expect(accepted("BuyParcel"), label).toBeGreaterThan(0);
  expect(accepted("StartConstruction"), label).toBeGreaterThan(0);
  expect(accepted("AssignCrewToWorkOrder"), label).toBeGreaterThan(0);
  expect(outcome.playerParcels, label).toBeGreaterThan(0);
  expect(outcome.playerCash, label).toBeLessThan(STARTING_CASH);
}

describe("Balance jugable (revisión de WP4.14)", () => {
  it("la rutina de crecimiento construye con la posición inicial legítima", () => {
    const outcome = runPlayableCampaign(STRATEGIES[1]!, 1, 4);
    expect(outcome.violations).toEqual([]);
    expect(outcome.audit["BuyParcel"]?.accepted).toBeGreaterThan(0);
    expect(outcome.audit["RequestPermit"]?.accepted).toBeGreaterThan(0);
    expect(outcome.audit["StartConstruction"]?.accepted).toBeGreaterThan(0);
    expect(outcome.audit["AssignCrewToWorkOrder"]?.accepted).toBeGreaterThan(0);
    expect(outcome.playerParcels).toBeGreaterThan(0);
    expect(outcome.playerCash).toBeLessThan(STARTING_CASH);
    expect(outcome.playerCash).toBeGreaterThan(0);
    // Ningún comando de la rutina se rechaza por condiciones previas mal calculadas.
    expect(outcome.audit["BuyParcel"]?.rejected ?? 0).toBe(0);
    expect(outcome.audit["StartConstruction"]?.rejected ?? 0).toBe(0);
    expect(outcome.audit["BuyMaterials"]?.rejected ?? 0).toBe(0);
  });

  it("no regala nada: la caja sólo baja por comandos aceptados", () => {
    // La posición de salida es la autorada en `state.ts`; si cambia, esta campaña deja de ser jugable.
    expect(createInitialState(2).phase2.balances.get(PLAYER_ORGANIZATION_ID)).toBe(STARTING_CASH);
    const outcome = runPlayableCampaign(STRATEGIES[0]!, 2, 4);
    expect(outcome.violations).toEqual([]);
    expect(outcome.playerCash).toBeLessThan(STARTING_CASH);
    // Sin delegación financiera no hay préstamos: la estrategia pasiva se financia con su caja.
    expect(outcome.audit["RequestLoan"]?.accepted ?? 0).toBe(0);
    expect(outcome.audit["AcceptLoanOffer"]?.accepted ?? 0).toBe(0);
    expect(outcome.metrics.debt.outstandingPrincipal).toBeGreaterThanOrEqual(0);
  });

  it("la misma semilla produce exactamente la misma campaña", () => {
    const first = runPlayableCampaign(STRATEGIES[2]!, 3, 6);
    const second = runPlayableCampaign(STRATEGIES[2]!, 3, 6);
    expect(JSON.stringify(second)).toBe(JSON.stringify(first));
  }, 60_000);

  it.skipIf(environment.process?.env?.PLAYABLE_BALANCE_CAMPAIGN !== "1")(
    "campaña jugable con seeds registradas, auditoría de comandos y dominancia",
    () => {
      const outcomes = STRATEGIES.flatMap((strategy) =>
        CAMPAIGN_SEEDS.map((seed) => runPlayableCampaign(strategy, seed, CAMPAIGN_MONTHS)),
      );
      for (const outcome of outcomes) {
        expect(outcome.violations, `${outcome.strategy}:${outcome.seed}`).toEqual([]);
        expectStrategyActed(outcome);
      }
      // Determinismo: se repite una semilla por estrategia y debe coincidir byte a byte.
      for (const strategy of STRATEGIES) {
        const seed = CAMPAIGN_SEEDS[0]!;
        const repeat = runPlayableCampaign(strategy, seed, CAMPAIGN_MONTHS);
        const original = outcomes.find(
          (outcome) => outcome.strategy === strategy.id && outcome.seed === seed,
        )!;
        expect(JSON.stringify(repeat), `${strategy.id}:${seed}`).toBe(JSON.stringify(original));
      }
      const dominance = CAMPAIGN_SEEDS.map((seed) => {
        const byStrategy = (id: StrategyId): number =>
          outcomes.find((outcome) => outcome.strategy === id && outcome.seed === seed)!.playerCash;
        const ranking = STRATEGY_IDS.map((id) => ({ id, cash: byStrategy(id) })).sort(
          (left, right) => right.cash - left.cash || left.id.localeCompare(right.id),
        );
        return { seed, winner: ranking[0]!.id, ranking: ranking.map((entry) => entry.id) };
      });
      const winsByStrategy = Object.fromEntries(
        STRATEGY_IDS.map((id) => [id, dominance.filter((entry) => entry.winner === id).length]),
      ) as Record<StrategyId, number>;
      const threshold = Math.ceil(CAMPAIGN_SEEDS.length * 0.9);
      environment.console?.log(`PLAYABLE_BALANCE_CAMPAIGN ${JSON.stringify(outcomes)}`);
      environment.console?.log(
        `PLAYABLE_BALANCE_DOMINANCE ${JSON.stringify({
          metric: "playerCash",
          seeds: CAMPAIGN_SEEDS.length,
          dominantThreshold: threshold,
          winsByStrategy,
          anyDominant: STRATEGY_IDS.some((id) => winsByStrategy[id] >= threshold),
        })}`,
      );
      expect(Object.values(winsByStrategy).reduce((total, wins) => total + wins, 0)).toBe(
        CAMPAIGN_SEEDS.length,
      );
    },
    3_600_000,
  );

  it.skipIf(environment.process?.env?.PLAYABLE_COMPETITIVENESS_MATRIX !== "1")(
    "competitiveness matrix: one, three and nine districts across seeds and rival profiles",
    () => {
      const cities = [
        { id: parseCityProfileId("ciudad_del_umbral_barrio_v1"), districts: 1 },
        { id: parseCityProfileId("ciudad_del_umbral_tres_barrios_v1"), districts: 3 },
        { id: parseCityProfileId("ciudad_del_umbral_v1"), districts: 9 },
      ] as const;
      const seeds = [1, 2, 3, 4] as const;
      const rivalProfiles: readonly FactionProfileId[] = ["conservative", "expansionist"];
      const playerStrategies = STRATEGIES;
      const months = 6;
      const outcomes = cities.flatMap((city) =>
        seeds.flatMap((seed) =>
          rivalProfiles.flatMap((rivalStrategy) =>
            playerStrategies.map((strategy) =>
              runPlayableCampaign(strategy, seed, months, {
                cityProfileId: city.id,
                rivalStrategy,
              }),
            ),
          ),
        ),
      );
      for (const outcome of outcomes)
        expect(outcome.violations, `${outcome.cityProfileId}:${outcome.seed}`).toEqual([]);

      const strategyMatches = cities.flatMap((city) =>
        seeds.flatMap((seed) =>
          rivalProfiles.map((rivalStrategy) => {
            const pair = outcomes.filter(
              (outcome) =>
                outcome.cityProfileId === city.id &&
                outcome.seed === seed &&
                outcome.rivalStrategy === rivalStrategy,
            );
            const ranked = [...pair].sort(
              (left, right) =>
                right.playerMetrics.equity - left.playerMetrics.equity ||
                left.strategy.localeCompare(right.strategy),
            );
            return {
              cityProfileId: city.id,
              districts: city.districts,
              seed,
              rivalStrategy,
              winner: ranked[0]!.strategy,
              equityByPlayerStrategy: Object.fromEntries(
                pair.map((outcome) => [outcome.strategy, outcome.playerMetrics.equity]),
              ),
            };
          }),
        ),
      );
      const strategyWins = Object.fromEntries(
        playerStrategies.map((strategy) => [
          strategy.id,
          strategyMatches.filter((match) => match.winner === strategy.id).length,
        ]),
      );
      const rivalProfileDeltas = cities.flatMap((city) =>
        seeds.flatMap((seed) =>
          playerStrategies.map((strategy) => {
            const conservative = outcomes.find(
              (outcome) =>
                outcome.cityProfileId === city.id &&
                outcome.seed === seed &&
                outcome.rivalStrategy === "conservative" &&
                outcome.strategy === strategy.id,
            )!;
            const expansionist = outcomes.find(
              (outcome) =>
                outcome.cityProfileId === city.id &&
                outcome.seed === seed &&
                outcome.rivalStrategy === "expansionist" &&
                outcome.strategy === strategy.id,
            )!;
            return {
              cityProfileId: city.id,
              districts: city.districts,
              seed,
              playerStrategy: strategy.id,
              rivalEquityDelta: expansionist.rivalMetrics.equity - conservative.rivalMetrics.equity,
              rivalCashDelta: expansionist.rivalMetrics.cash - conservative.rivalMetrics.cash,
            };
          }),
        ),
      );
      const summary = {
        campaigns: outcomes.length,
        monthsPerCampaign: months,
        seeds,
        cityProfiles: cities,
        rivalProfiles,
        playerStrategies: playerStrategies.map(({ id }) => id),
        playerEquityWins: strategyWins,
        economicInactivityAtCloseCases: outcomes
          .filter((outcome) => outcome.rivalMetrics.economicInactivityAtClose)
          .map(({ cityProfileId, seed, rivalStrategy, strategy }) => ({
            cityProfileId,
            seed,
            rivalStrategy,
            playerStrategy: strategy,
          })),
        strategyMatches,
        rivalProfileDeltas,
      };

      // Repite una condición emparejada para comprobar determinismo de estado, auditoría y resultado.
      const repeated = runPlayableCampaign(STRATEGIES[0]!, 1, months, {
        cityProfileId: cities[0].id,
        rivalStrategy: "conservative",
      });
      const original = outcomes.find(
        (outcome) =>
          outcome.cityProfileId === cities[0].id &&
          outcome.seed === 1 &&
          outcome.rivalStrategy === "conservative" &&
          outcome.strategy === STRATEGIES[0]!.id,
      )!;
      expect(JSON.stringify(repeated)).toBe(JSON.stringify(original));
      environment.console?.log(
        `PLAYABLE_COMPETITIVENESS_MATRIX ${JSON.stringify({ summary, outcomes })}`,
      );
      expect(outcomes).toHaveLength(96);
    },
    600_000,
  );

  it.skipIf(environment.process?.env?.V16_CAMPAIGN_MATRIX !== "1")(
    "V16 multidistrict campaigns: 24 months, five milestones, varied city sizes and rivalry",
    () => {
      const cities = [
        { id: parseCityProfileId("ciudad_del_umbral_barrio_v1"), districts: 1 },
        { id: parseCityProfileId("ciudad_del_umbral_tres_barrios_v1"), districts: 3 },
        { id: parseCityProfileId("ciudad_del_umbral_v1"), districts: 9 },
      ] as const;
      const seeds = [1, 42, 2026] as const;
      const rivalProfiles: readonly FactionProfileId[] = ["conservative", "expansionist"];
      const playerStrategies = [STRATEGIES[0]!, STRATEGIES[3]!] as const;
      const outcomes = cities.flatMap((city) =>
        seeds.flatMap((seed) =>
          rivalProfiles.flatMap((rivalStrategy) =>
            playerStrategies.map((strategy) =>
              runPlayableCampaign(strategy, seed, 24, {
                cityProfileId: city.id,
                rivalStrategy,
              }),
            ),
          ),
        ),
      );
      for (const outcome of outcomes) {
        const label = `${outcome.cityProfileId}:${outcome.seed}:${outcome.rivalStrategy}:${outcome.strategy}`;
        expect(outcome.violations, label).toEqual([]);
        expect(
          outcome.milestones.map((milestone) => milestone.month),
          label,
        ).toEqual([...CAMPAIGN_MILESTONES]);
        expect(outcome.acceptedCommands, label).toBeGreaterThan(0);
      }
      const repeated = runPlayableCampaign(playerStrategies[0]!, seeds[0]!, 24, {
        cityProfileId: cities[0].id,
        rivalStrategy: rivalProfiles[0]!,
      });
      expect(JSON.stringify(repeated)).toBe(JSON.stringify(outcomes[0]));
      const result = {
        schema: "landlord.v16.campaign-matrix.v1",
        monthsPerCampaign: 24,
        milestones: CAMPAIGN_MILESTONES,
        campaigns: outcomes.length,
        seeds,
        cities,
        rivalProfiles,
        playerStrategies: playerStrategies.map(({ id }) => id),
        determinismReplay: true,
        outcomes,
      };
      environment.console?.log(`V16_CAMPAIGN_MATRIX ${JSON.stringify(result)}`);
      expect(outcomes).toHaveLength(36);
    },
    600_000,
  );
});
