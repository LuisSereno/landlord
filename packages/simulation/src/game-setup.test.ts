import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseCityProfileId, parseSnapshotV3, viewProjectionV3Schema } from "@landlord/shared";
import { createInitialState } from "./state";
import { createViewProjection } from "./projection";
import { restoreStateFromSnapshot, serializeSnapshot } from "./snapshot";
import { BUILDING_DEFINITIONS } from "./game-data";
import { hasActionableSiteForDefinition } from "./market-actionability";

const profiles = [
  ["ciudad_del_umbral_barrio_v1", 1],
  ["ciudad_del_umbral_tres_barrios_v1", 3],
  ["ciudad_del_umbral_compacta_v1", 6],
  ["ciudad_del_umbral_v1", 9],
  ["ciudad_del_umbral_extensa_v1", 12],
] as const;

describe("configured game start", () => {
  /**
   * Compatibilidad hacia atrás con guardados antiguos: el input es un artefacto histórico v5
   * CONGELADO (`scripts/fixtures/compat/v5-city.snapshot.json`). No se regenera nunca; el golden
   * vivo del smoke (`alpha-phase4.snapshot.json`) sí puede regenerarse con `pnpm game:fixture:update`
   * y por eso ya no comparten fichero.
   */
  it("restores a saved v5 city without regenerating its public parcels", () => {
    const old = parseSnapshotV3(
      JSON.parse(
        readFileSync(
          new URL("../../../scripts/fixtures/compat/v5-city.snapshot.json", import.meta.url),
          "utf8",
        ),
      ),
    );
    expect(old.world.city.generation.generatorVersion).toBe(5);
    const restored = restoreStateFromSnapshot(old);
    const savedAgain = parseSnapshotV3(serializeSnapshot(restored));
    expect(savedAgain.world.city).toEqual(old.world.city);
    expect(savedAgain.world.districts).toEqual(old.world.districts);
  });
  it.each(profiles)("creates and restores %s with %i districts", (cityProfileId, count) => {
    const state = createInitialState(42, {
      cityProfileId: parseCityProfileId(cityProfileId),
      initialCash: 7500,
      rivalStrategy: "expansionist",
    });
    expect(state.world.city.districtIds).toHaveLength(count);
    expect(state.world.city.layout.rows).toBe(count <= 6 ? 2 : count / 3);
    expect(state.world.city.connections).toHaveLength(
      count === 1 ? 0 : count === 3 ? 2 : count === 6 ? 7 : count === 9 ? 12 : 17,
    );
    const playerBase = state.organizationBases.get("org_00000001" as never)!;
    const rivalBase = state.organizationBases.get("org_00000002" as never)!;
    expect(playerBase.districtId).toBe("district_00000004");
    expect(rivalBase.districtId).toBe(count === 1 ? playerBase.districtId : "district_00000006");
    if (count === 1) expect(rivalBase.mainEntranceCell).not.toEqual(playerBase.mainEntranceCell);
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

  it.each(profiles)(
    "keeps every civic service and private building site in %s",
    (cityProfileId) => {
      for (const seed of [1, 2, 3, 7, 42]) {
        const state = createInitialState(seed, {
          cityProfileId: parseCityProfileId(cityProfileId),
        });
        const districts = [...state.world.districts.values()];
        const facilities = districts.flatMap((district) => [...district.facilities.values()]);
        const spaces = districts.flatMap((district) => [...district.publicSpaces.values()]);
        for (const kind of [
          "town_hall",
          "school",
          "clinic",
          "police_station",
          "fire_station",
          "market",
          "cleaning_depot",
        ] as const) {
          expect(
            facilities.some((facility) => facility.kind === kind),
            `${cityProfileId} seed ${seed}: ${kind}`,
          ).toBe(true);
        }
        for (const kind of ["park", "plaza"] as const) {
          expect(
            spaces.some((space) => space.kind === kind),
            `${cityProfileId} seed ${seed}: ${kind}`,
          ).toBe(true);
        }
        for (const district of districts) {
          for (const facility of district.facilities.values()) {
            const parcel = state.phase2.parcels.get(facility.parcelIds[0]!)!;
            const block = district.blocks.get(parcel.blockId)!;
            expect(
              parcel.cells.length * 4,
              `${cityProfileId} ${facility.kind}`,
            ).toBeLessThanOrEqual(block.cells.length);
          }
          for (const space of district.publicSpaces.values()) {
            const block = [...district.blocks.values()].find((item) =>
              item.cells.some((cell) =>
                space.cells.some((part) => part.x === cell.x && part.y === cell.y),
              ),
            )!;
            expect(space.cells.length * 4, `${cityProfileId} ${space.kind}`).toBeLessThanOrEqual(
              block.cells.length,
            );
          }
        }
        for (const definition of Object.values(BUILDING_DEFINITIONS).filter(
          (entry) => !entry.municipal,
        )) {
          const available = districts.some((district) =>
            hasActionableSiteForDefinition({
              parcels: [...state.phase2.parcels.values()].filter(
                (parcel) => parcel.districtId === district.district.id,
              ),
              definition,
              avenueSegmentIds: new Set(
                district.map.roads.segments
                  .filter((segment) => segment.class === "avenue")
                  .map((segment) => segment.id),
              ),
            }),
          );
          expect(available, `${cityProfileId} seed ${seed}: ${definition.type}`).toBe(true);
        }
      }
    },
    180_000,
  );
});
