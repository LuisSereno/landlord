import { describe, expect, it } from "vitest";
import { createInitialState, createViewProjection } from "@landlord/simulation";
import { projectWorld3DPilot } from "./district-pilot-adapter";

describe("World3D district pilot adapter", () => {
  it("copies spatial entities and road cells from the observed district projection", () => {
    const state = createInitialState(42);
    const districtId = state.world.city.districtIds[0]!;
    const projection = createViewProjection(state, true, districtId);
    const model = projectWorld3DPilot(projection);

    expect(model).not.toBeNull();
    expect(model?.districtId).toBe(districtId);
    expect(model?.tick).toBe(projection.tick);
    expect(model?.roads).toEqual(
      projection.map.roads.cells.map((encoded) => {
        const [x, y] = encoded.split(":").map(Number);
        return { x, y };
      }),
    );
    expect(model?.parcels.map(({ id }) => id)).toEqual(
      projection.economy?.parcels.map(({ id }) => id),
    );
    expect(model?.buildings.map(({ id }) => id)).toEqual(
      projection.economy?.buildings.map(({ id }) => id),
    );
    expect(model?.constructionSites.map(({ id }) => id)).toEqual(
      projection.economy?.constructionSites.map(({ id }) => id),
    );
    expect(model?.publicSpaces.map(({ id }) => id)).toEqual(
      projection.publicSpaces.map(({ id }) => id),
    );
  });
});
