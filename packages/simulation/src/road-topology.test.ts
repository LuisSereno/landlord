import { PLAYER_HOME_DISTRICT_ID } from "./city";
import { describe, expect, it } from "vitest";

import {
  roadCellClassesFromSegments,
  roadCellsFromSegments,
  roadCorridorCellsFromSegments,
  roadProfileForTopology,
  roadSegmentId,
  viewProjectionV3Schema,
  type RoadSegment,
} from "@landlord/shared";
import { findDeterministicPath } from "./navigation";
import { cellKey, generateDistrict, hasRoadAccess } from "./district-generator";
import { DISTRICT_PROFILE_IDS } from "./district-profiles";
import { restoreStateFromSnapshot, serializeSnapshot } from "./snapshot";
import { districtMapOf } from "./state";
import { createInitialState } from "./state";
import { createViewProjection } from "./projection";

const SEEDS = [1, 7, 42, 1337, 3, 99, 2024, 555] as const;

function componentCount(cells: ReadonlySet<string>): number {
  const unseen = new Set(cells);
  let count = 0;
  while (unseen.size > 0) {
    count += 1;
    const queue = [[...unseen].sort()[0]!];
    unseen.delete(queue[0]!);
    for (let head = 0; head < queue.length; head += 1) {
      const [x, y] = queue[head]!.split(":").map(Number) as [number, number];
      for (const key of [`${x - 1}:${y}`, `${x + 1}:${y}`, `${x}:${y - 1}`, `${x}:${y + 1}`]) {
        if (unseen.delete(key)) queue.push(key);
      }
    }
  }
  return count;
}

describe("WP4.15-V.c.2B authoritative road topology", () => {
  it("mantiene los distritos aprobados con frente, sin solapes y una red pública 4-conexa", () => {
    let frontage = 0;
    for (const profileId of DISTRICT_PROFILE_IDS) {
      for (const seed of SEEDS) {
        const generated = generateDistrict({ profileId, seed });
        const roads =
          generated.roads.derivationVersion === 4
            ? roadCorridorCellsFromSegments(generated.roads.segments, (roadClass) =>
                roadProfileForTopology(generated.roads, roadClass),
              )
            : roadCellsFromSegments(generated.roads.segments);
        const parcelCells = new Set(
          generated.parcels.flatMap((parcel) => parcel.cells.map((cell) => cellKey(cell))),
        );
        expect(componentCount(roads), `${profileId}/${seed}`).toBe(1);
        expect(
          [...roads].filter((key) => parcelCells.has(key)),
          `${profileId}/${seed}`,
        ).toEqual([]);
        expect(
          [...roads].filter((key) => generated.blockedCells.includes(key)),
          `${profileId}/${seed}`,
        ).toEqual([]);
        const reservedCells = new Set(
          generated.publicSpaces.flatMap((space) => space.cells.map((cell) => cellKey(cell))),
        );
        const assignedCells = new Set([...parcelCells, ...reservedCells]);
        expect(
          componentCount(assignedCells),
          `${profileId}/${seed} tejido de manzanas fragmentado`,
        ).toBe(generated.blocks.length);
        for (const parcel of generated.parcels) {
          expect(hasRoadAccess(parcel, roads), `${profileId}/${seed}/${parcel.id}`).toBe(true);
          frontage += 1;
        }
      }
    }
    expect(frontage).toBeGreaterThanOrEqual(DISTRICT_PROFILE_IDS.length * SEEDS.length * 4);
  }, 60_000);

  it("resuelve el bolsillo de vega_del_cauce seed 7 como una única red publicada", () => {
    const generated = generateDistrict({ profileId: "vega_del_cauce", seed: 7 });
    const roads = roadCorridorCellsFromSegments(generated.roads.segments, (roadClass) =>
      roadProfileForTopology(generated.roads, roadClass),
    );
    expect(componentCount(roads)).toBe(1);
    expect(generated.parcels.every((parcel) => hasRoadAccess(parcel, roads))).toBe(true);
  });

  it("normaliza IDs por contenido y aplica street < avenue < motorway sin depender del orden", () => {
    const street: RoadSegment = {
      id: roadSegmentId("street", { x: 2, y: 3 }, { x: 5, y: 3 }),
      from: { x: 2, y: 3 },
      to: { x: 5, y: 3 },
      class: "street",
    };
    const avenue: RoadSegment = {
      id: roadSegmentId("avenue", { x: 4, y: 1 }, { x: 4, y: 5 }),
      from: { x: 4, y: 1 },
      to: { x: 4, y: 5 },
      class: "avenue",
    };
    const motorway: RoadSegment = {
      id: roadSegmentId("motorway", { x: 4, y: 0 }, { x: 4, y: 6 }),
      from: { x: 4, y: 0 },
      to: { x: 4, y: 6 },
      class: "motorway",
    };
    expect(roadSegmentId("street", street.from, street.to)).toBe(street.id);
    expect(roadCellClassesFromSegments([street, avenue]).get("4:3")).toBe("avenue");
    expect(roadCellClassesFromSegments([street, motorway]).get("4:3")).toBe("motorway");
    expect(roadCellClassesFromSegments([avenue, motorway]).get("4:3")).toBe("motorway");
    const forward = roadCellClassesFromSegments([street, avenue, motorway]);
    const reverse = roadCellClassesFromSegments([motorway, avenue, street]);
    expect(forward.get("4:3")).toBe("motorway");
    expect([...reverse.entries()].sort()).toEqual([...forward.entries()].sort());
  });

  it("conserva la topología vial v2/v4 de los nueve distritos en el round-trip", () => {
    const state = createInitialState(7);
    const first = serializeSnapshot(restoreStateFromSnapshot(serializeSnapshot(state)));
    const second = serializeSnapshot(restoreStateFromSnapshot(serializeSnapshot(state)));
    expect(first.world.districts).toHaveLength(9);
    expect(first.world.districts.map((entry) => entry.map.roads)).toEqual(
      second.world.districts.map((entry) => entry.map.roads),
    );
    expect(first.world.districts.map((entry) => entry.map.roads)).toEqual(
      serializeSnapshot(state).world.districts.map((entry) => entry.map.roads),
    );
    expect(
      first.world.districts.some(
        (entry) =>
          entry.map.roads.derivationVersion === 4 && entry.map.roads.roadSectionVariant === "ave3",
      ),
    ).toBe(true);
    expect(first.world.districts.some((entry) => entry.map.roads.derivationVersion === 2)).toBe(
      true,
    );
    // V.d.1: manzanas y reservas públicas también son estado autoritativo, no sólo vías.
    expect(first.world.districts.map((entry) => entry.blocks)).toEqual(
      serializeSnapshot(state).world.districts.map((entry) => entry.blocks),
    );
    expect(first.world.districts.map((entry) => entry.publicSpaces)).toEqual(
      serializeSnapshot(state).world.districts.map((entry) => entry.publicSpaces),
    );
    expect(first.world.districts.every((entry) => entry.blocks.length > 0)).toBe(true);
    expect(first.world.districts.reduce((sum, entry) => sum + entry.publicSpaces.length, 0)).toBe(
      7,
    );
    expect(first.world.districts.reduce((sum, entry) => sum + entry.facilities.length, 0)).toBe(15);
  }, 40_000);

  it("conserva roads en el round-trip Zod completo de la proyección", () => {
    const projection = createViewProjection(createInitialState(1));
    const parsed = viewProjectionV3Schema.parse(JSON.parse(JSON.stringify(projection)));
    expect(parsed.map.roads).toEqual(projection.map.roads);
  });

  it("las celdas viales no están bloqueadas y siguen siendo transitables para el A* vigente", () => {
    const state = createInitialState(1);
    const map = districtMapOf(state, PLAYER_HOME_DISTRICT_ID);
    const road = [...roadCellsFromSegments(map.roads.segments)][0]!;
    const [x, y] = road.split(":").map(Number) as [number, number];
    expect(map.blockedCells.has(road)).toBe(false);
    const target = [
      { x: x + 1, y },
      { x, y: y + 1 },
    ].find((cell) => !map.blockedCells.has(`${cell.x}:${cell.y}`))!;
    expect(findDeterministicPath({ x, y }, target, map.blockedCells, 64, 64)).toEqual([target]);
  });
});
