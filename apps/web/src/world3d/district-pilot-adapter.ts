import type { ViewProjectionV3 } from "@landlord/shared";

export type PilotCell = { x: number; y: number };

export type World3DPilotModel = {
  districtId: string;
  districtName: string;
  tick: number;
  roads: PilotCell[];
  parcels: Array<{
    id: string;
    cells: PilotCell[];
    disposition: "marketable" | "public" | "infrastructure";
    ownerOrganizationId: string | null;
  }>;
  publicSpaces: Array<{ id: string; cells: PilotCell[] }>;
  buildings: Array<{
    id: string;
    type: string;
    floors: number;
    state: "operational" | "burning" | "collapse_pending" | "ruin";
    footprintCells: PilotCell[];
  }>;
  constructionSites: Array<{
    id: string;
    type: string;
    progress: number;
    footprintCells: PilotCell[];
  }>;
};

/** Proyección visual acotada para el barrio piloto; no consulta GameState ni reglas económicas. */
export function projectWorld3DPilot(projection: ViewProjectionV3): World3DPilotModel | null {
  const economy = projection.economy;
  if (!economy) return null;
  const district = projection.city.districts.find(
    (entry) => entry.id === projection.observedDistrictId,
  );
  const roads = projection.map.roads.cells.flatMap((encoded) => {
    const [rawX, rawY] = encoded.split(":");
    if (rawX === undefined || rawY === undefined) return [];
    const x = Number(rawX);
    const y = Number(rawY);
    return Number.isInteger(x) && Number.isInteger(y) ? [{ x, y }] : [];
  });
  return {
    districtId: projection.observedDistrictId,
    districtName: district?.name ?? economy.district.name,
    tick: projection.tick,
    roads,
    parcels: economy.parcels.map((parcel) => ({
      id: parcel.id,
      cells: parcel.cells.map(({ x, y }) => ({ x, y })),
      disposition: parcel.disposition,
      ownerOrganizationId: parcel.ownerOrganizationId,
    })),
    publicSpaces: projection.publicSpaces.map((space) => ({
      id: space.id,
      cells: space.cells.map(({ x, y }) => ({ x, y })),
    })),
    buildings: economy.buildings.map((building) => ({
      id: building.id,
      type: building.type,
      floors: building.floors,
      state: building.state,
      footprintCells: building.footprintCells.map(({ x, y }) => ({ x, y })),
    })),
    constructionSites: economy.constructionSites.map((site) => ({
      id: site.id,
      type: site.buildingType,
      progress: site.progress,
      footprintCells: site.footprintCells.map(({ x, y }) => ({ x, y })),
    })),
  };
}
