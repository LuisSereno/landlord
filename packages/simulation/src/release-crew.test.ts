import {
  parseCommandId,
  parseConstructionSiteId,
  parseOrganizationId,
  parsePersonId,
  parseTick,
  type ConstructionSite,
  type ConstructionSiteId,
  type ProductCommand,
} from "@landlord/shared";
import { describe, expect, it } from "vitest";

import { dispatchProductCommand } from "./commands";
import { PLAYER_HOME_DISTRICT_ID } from "./city";
import { GAME_HOUR_TICKS, PLAYER_ORGANIZATION_ID } from "./game-data";
import { createInitialState, type GameState } from "./state";
import { advanceProductSystems } from "./systems";

/**
 * WP-6b (decisión del 2026-12-12): liberar una cuadrilla no puede ser cancelar la obra entera. El
 * comando ReleaseCrew desasigna, conserva el avance y deja a sus agentes sin tarea, lo que cierra la
 * trampa del playtest: hoy, una vez asignada, sólo se recuperaba una cuadrilla destruyendo el proyecto.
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

/** Obra autorada con una cuadrilla asignada y sus agentes yendo a ella. */
function stateWithAssignedCrew(): {
  state: GameState;
  crewId: string;
  siteId: ConstructionSiteId;
} {
  const state = createInitialState(1);
  state.phase2.rivalAi.cooldownUntilTick = parseTick(9_000_000);
  const crew = [...state.phase2.crews.values()].find(
    (entry) => entry.organizationId === PLAYER_ORGANIZATION_ID,
  )!;
  const siteId = parseConstructionSiteId("site_00000001");
  const parcel = [...state.phase2.parcels.values()]
    .filter(
      (entry) =>
        entry.disposition === "marketable" &&
        !entry.ownerOrganizationId &&
        entry.districtId === PLAYER_HOME_DISTRICT_ID,
    )
    .sort((left, right) => left.id.localeCompare(right.id))[0]!;
  state.phase2.constructionSites.set(siteId, {
    id: siteId,
    parcelIds: [parcel.id],
    districtId: parcel.districtId,
    ownerOrganizationId: PLAYER_ORGANIZATION_ID,
    buildingType: "courtyard_home",
    headquartersVariantId: null,
    headquartersAccess: null,
    footprintCells: [{ ...parcel.anchorCell }],
    orientation: 0,
    floors: 1,
    form: "detached",
    progress: parseTick(42),
    workRequired: 192,
    resourcesReserved: { cement: 4, brick: 8, steel: 2 },
    crewCapacity: 1,
    upgradeBuildingId: null,
    repairBuildingId: null,
    kind: "construction",
    targetBuildingId: null,
    assignedCrewIds: [crew.id],
    assignedTechnicianId: null,
  } as unknown as ConstructionSite);
  for (const agentId of [crew.supervisorAgentId, ...crew.workerAgentIds]) {
    const agent = state.agents.get(agentId);
    if (!agent) continue;
    agent.task = { kind: "work_order", workOrderId: siteId };
    agent.state = "moving";
    agent.path = [{ x: agent.cell.x + 1, y: agent.cell.y }];
    agent.target = { x: agent.cell.x + 1, y: agent.cell.y };
  }
  return { state, crewId: crew.id, siteId };
}

describe("WP-6b · ReleaseCrew", () => {
  it("desasigna la cuadrilla conservando el avance y deja a los agentes sin tarea", () => {
    const { state, crewId, siteId } = stateWithAssignedCrew();
    const result = dispatchProductCommand(state, command("command-release-1", "ReleaseCrew", { crewId: crewId as never }));

    expect(result.accepted).toBe(true);
    const site = state.phase2.constructionSites.get(siteId)!;
    expect(site.assignedCrewIds).toEqual([]);
    expect(site.progress).toBe(42);
    expect(site.workRequired).toBe(192);
    for (const agentId of state.phase2.crews.get(crewId as never)!.workerAgentIds) {
      expect(state.agents.get(agentId)?.task).toBeNull();
      expect(state.agents.get(agentId)?.state).toBe("idle");
    }
  });

  it("una cuadrilla suelta sigue liberándose de la obra sin tocar el resto y la obra sigue viva tras el tick", () => {
    const { state, crewId, siteId } = stateWithAssignedCrew();
    dispatchProductCommand(state, command("command-release-2", "ReleaseCrew", { crewId: crewId as never }));
    // Un segundo intento no tiene nada que liberar: se rechaza sin mutar.
    const second = dispatchProductCommand(state, command("command-release-3", "ReleaseCrew", { crewId: crewId as never }));
    expect(second.accepted).toBe(false);
    if (!second.accepted) expect(second.code).toBe("CREW_NOT_ASSIGNED");
    expect(state.phase2.constructionSites.get(siteId)?.progress).toBe(42);

    // El sistema de obra no rompe con la obra sin cuadrillas: sigue existiendo y no avanza.
    for (let tick = 0; tick < GAME_HOUR_TICKS + 1; tick += 1) advanceProductSystems(state);
    const after = state.phase2.constructionSites.get(siteId)!;
    expect(after.progress).toBe(42);
  });

  it("sólo el dueño puede liberar la cuadrilla", () => {
    const { state, crewId } = stateWithAssignedCrew();
    const result = dispatchProductCommand(state, {
      commandId: parseCommandId("command-release-4"),
      issuedByPersonId: parsePersonId("person_00000002"),
      actingAsOrganizationId: parseOrganizationId("org_00000002") as ProductCommand["actingAsOrganizationId"],
      type: "ReleaseCrew",
      payload: { crewId: crewId as never },
    });
    expect(result.accepted).toBe(false);
  });
});
