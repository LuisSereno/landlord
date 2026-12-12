import { describe, expect, it } from "vitest";

import { parseBuildingId, parseTenantId } from "@landlord/shared";
import {
  diagnoseRivalVacancies,
  formatRivalVacancyDiagnostics,
  rivalDecisionReadiness,
  type RivalVacancyInput,
} from "./rival-vacancy-diagnostic";

const workshop: RivalVacancyInput = {
  buildingId: parseBuildingId("building_00000001"),
  buildingType: "workshop",
  occupiedUnits: 0,
  capacity: 2,
  state: "operational",
};
const housing: RivalVacancyInput = {
  buildingId: parseBuildingId("building_00000002"),
  buildingType: "courtyard_home",
  occupiedUnits: 0,
  capacity: 2,
  state: "operational",
};
const household = {
  tenantId: parseTenantId("tenant_00000001"),
  activeContractBuildingId: null,
  preferredBuildingType: "courtyard_home" as const,
};

describe("diagnóstico de vacantes rivales", () => {
  it("demuestra que el primer edificio incompatible oculta la demanda del segundo", () => {
    const diagnostics = diagnoseRivalVacancies([housing, workshop], [household]);

    expect(diagnostics.map(({ buildingId, cause }) => [buildingId, cause])).toEqual([
      [workshop.buildingId, "incompatible_available_demand"],
      [housing.buildingId, "compatible_demand"],
    ]);
    // La selección anterior elige el primer edificio por id y sólo después busca un inquilino.
    const firstVacancy = diagnostics[0]!;
    expect(firstVacancy.compatibleTenantIds).toEqual([]);
    expect(diagnostics[1]!.compatibleTenantIds).toEqual([household.tenantId]);
  });

  it("separa falta de oferta de tipo incompatible y excluye hogares ya contratados", () => {
    const noDemand = diagnoseRivalVacancies([workshop], []);
    expect(noDemand[0]?.cause).toBe("no_available_demand");

    const contractedHousehold = {
      ...household,
      activeContractBuildingId: parseBuildingId("building_00000009"),
    };
    const noAvailableDemand = diagnoseRivalVacancies([workshop], [contractedHousehold]);
    expect(noAvailableDemand[0]).toMatchObject({
      cause: "no_available_demand",
      availableTenantCount: 0,
    });

    const incompatible = diagnoseRivalVacancies([workshop], [household]);
    expect(incompatible[0]).toMatchObject({
      cause: "incompatible_available_demand",
      availableTenantCount: 1,
      compatibleTenantIds: [],
    });
  });

  it("identifica mejoras no operativas y sólo informa, sin mutar la oferta", () => {
    const ruin = { ...workshop, state: "ruin" };
    const tenants = [household];
    const diagnostics = diagnoseRivalVacancies([ruin], tenants);

    expect(diagnostics[0]?.cause).toBe("not_operational");
    expect(tenants).toEqual([household]);
    expect(formatRivalVacancyDiagnostics(diagnostics)).toContain("not_operational");
  });

  it("ordena el informe establemente y deja claro cuando no hay vacantes", () => {
    const diagnostics = diagnoseRivalVacancies([housing, workshop], [household]);
    const summary = formatRivalVacancyDiagnostics(diagnostics);
    expect(summary.indexOf("building_00000001")).toBeLessThan(summary.indexOf("building_00000002"));
    expect(formatRivalVacancyDiagnostics([])).toBe("Vacantes rival: ninguna.");
  });

  it("distingue la falta de evaluación diaria del cooldown de la IA", () => {
    expect(rivalDecisionReadiness(0, 0, 100)).toBe("initial_tick");
    expect(rivalDecisionReadiness(101, 0, 100)).toBe("not_daily_boundary");
    expect(rivalDecisionReadiness(200, 201, 100)).toBe("cooldown");
    expect(rivalDecisionReadiness(200, 200, 100)).toBe("ready");
  });
});
