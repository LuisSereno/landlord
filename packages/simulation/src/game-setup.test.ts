import { describe, expect, it } from "vitest";
import { parseCityProfileId, parseSnapshotV3, viewProjectionV3Schema } from "@landlord/shared";
import { createInitialState } from "./state";
import { createViewProjection } from "./projection";
import { restoreStateFromSnapshot, serializeSnapshot } from "./snapshot";

const profiles = [
  ["ciudad_del_umbral_compacta_v1", 6],
  ["ciudad_del_umbral_v1", 9],
  ["ciudad_del_umbral_extensa_v1", 12],
] as const;

describe("configured game start", () => {
  it.each(profiles)("creates and restores %s with %i districts", (cityProfileId, count) => {
    const state = createInitialState(42, {
      cityProfileId: parseCityProfileId(cityProfileId),
      initialCash: 7500,
      rivalStrategy: "expansionist",
    });
    expect(state.world.city.districtIds).toHaveLength(count);
    expect(state.world.city.layout.rows).toBe(count / 3);
    expect(state.phase2.balances.get("org_00000001" as never)).toBe(7500);
    expect(state.phase2.rivalAi.strategyProfile).toBe("expansionist");
    const snapshot = parseSnapshotV3(serializeSnapshot(state));
    expect(snapshot.initialCash).toBe(7500);
    expect(snapshot.initialRivalStrategy).toBe("expansionist");
    const restored = restoreStateFromSnapshot(snapshot);
    expect(restored.world.city.districtIds).toHaveLength(count);
    expect(restored.phase2.balances.get("org_00000001" as never)).toBe(7500);
    expect(serializeSnapshot(restored).world.city).toEqual(snapshot.world.city);
    expect(
      viewProjectionV3Schema.parse(createViewProjection(restored)).city.districts,
    ).toHaveLength(count);
  });
});
