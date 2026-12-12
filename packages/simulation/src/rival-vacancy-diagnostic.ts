import type { BuildingId, BuildingType, TenantId } from "@landlord/shared";

export type RivalVacancyInput = {
  buildingId: BuildingId;
  buildingType: BuildingType;
  occupiedUnits: number;
  capacity: number;
  state: string;
};

export type RivalTenantOffer = {
  tenantId: TenantId;
  activeContractBuildingId: BuildingId | null;
  preferredBuildingType: BuildingType;
};

export type RivalVacancyCause =
  | "not_operational"
  | "no_available_demand"
  | "incompatible_available_demand"
  | "compatible_demand";

export type RivalVacancyDiagnostic = {
  buildingId: BuildingId;
  buildingType: BuildingType;
  cause: RivalVacancyCause;
  availableTenantCount: number;
  compatibleTenantIds: TenantId[];
};

export type RivalDecisionReadiness = "initial_tick" | "not_daily_boundary" | "cooldown" | "ready";

/** Explains a missed AI evaluation separately from the result of an evaluated command. */
export function rivalDecisionReadiness(
  tick: number,
  cooldownUntilTick: number,
  dailyTicks: number,
): RivalDecisionReadiness {
  if (tick === 0) return "initial_tick";
  if (tick % dailyTicks !== 0) return "not_daily_boundary";
  if (tick < cooldownUntilTick) return "cooldown";
  return "ready";
}

/**
 * Read-only explanation of rival vacancies. It observes the same authored/market tenant pool as
 * AssignTenant and does not add tenants, alter the market, or publish rival details to the player.
 */
export function diagnoseRivalVacancies(
  buildings: RivalVacancyInput[],
  tenants: RivalTenantOffer[],
): RivalVacancyDiagnostic[] {
  const availableTenants = tenants
    .filter((tenant) => tenant.activeContractBuildingId === null)
    .sort((left, right) => left.tenantId.localeCompare(right.tenantId));

  return buildings
    .filter((building) => building.occupiedUnits < building.capacity)
    .sort((left, right) => left.buildingId.localeCompare(right.buildingId))
    .map((building) => {
      const compatibleTenantIds = availableTenants
        .filter((tenant) => tenant.preferredBuildingType === building.buildingType)
        .map((tenant) => tenant.tenantId);
      const cause: RivalVacancyCause =
        building.state !== "operational"
          ? "not_operational"
          : availableTenants.length === 0
            ? "no_available_demand"
            : compatibleTenantIds.length === 0
              ? "incompatible_available_demand"
              : "compatible_demand";
      return {
        buildingId: building.buildingId,
        buildingType: building.buildingType,
        cause,
        availableTenantCount: availableTenants.length,
        compatibleTenantIds,
      };
    });
}

export function formatRivalVacancyDiagnostics(diagnostics: RivalVacancyDiagnostic[]): string {
  if (diagnostics.length === 0) return "Vacantes rival: ninguna.";
  const items = diagnostics.map(
    ({ buildingId, cause, availableTenantCount, compatibleTenantIds }) =>
      `${buildingId}=${cause} (oferta=${availableTenantCount}, compatibles=${compatibleTenantIds.length})`,
  );
  return `Diagnóstico de vacantes rival: ${items.join("; ")}.`;
}
