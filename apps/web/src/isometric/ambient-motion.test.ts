import { describe, expect, it } from "vitest";
import { createInitialState, createViewProjection } from "@landlord/simulation";
import { parseCityProfileId, type GridCell, type RoadSectionCell } from "@landlord/shared";
import { buildGameplayVisualModel, type GameplayVisualModel } from "./gameplay-visual-adapter";
import { advanceAmbientClock, planAmbientRoutes, sampleAmbientRoute } from "./ambient-motion";

const key = (cell: GridCell) => `${cell.x}:${cell.y}`;

function model(sections: Map<string, RoadSectionCell>): GameplayVisualModel {
  return {
    geometryKey: "fixture",
    roadSectionCells: sections,
    roadSectionRoles: new Map([...sections].map(([cell, section]) => [cell, section.role])),
    parkedVehicles: [],
    contextVehicles: [],
    facilityCourtyards: [],
    ambientActors: [],
    contextActors: [],
    publicSpaceFurniture: [],
    streetFurniture: [],
    decorations: [],
  } as unknown as GameplayVisualModel;
}

function squareRoad(): Map<string, RoadSectionCell> {
  const sections = new Map<string, RoadSectionCell>();
  const add = (
    cell: GridCell,
    axisOrientation: RoadSectionCell["axisOrientation"],
    axisDirection: RoadSectionCell["axisDirection"],
  ) =>
    sections.set(key(cell), {
      role: "carriageway",
      laneSense: "forward",
      axisOrientation,
      axisDirection,
      profile: "street",
    });
  for (let x = 1; x <= 5; x++) add({ x, y: 1 }, "horizontal", "east");
  for (let y = 2; y <= 5; y++) add({ x: 5, y }, "vertical", "south");
  for (let x = 4; x >= 1; x--) add({ x, y: 5 }, "horizontal", "west");
  for (let y = 4; y >= 2; y--) add({ x: 1, y }, "vertical", "north");
  return sections;
}

describe("ambient visual movement", () => {
  it("routes a car through permitted one-way lanes and avoids a parked cell", () => {
    const road = squareRoad();
    const view = model(road);
    // The production density budget requires a small street network around the loop.
    for (let x = 10; x < 60; x++) {
      road.set(`${x}:10`, {
        role: "carriageway",
        laneSense: "both",
        axisOrientation: "horizontal",
        axisDirection: "east",
        profile: "street",
      });
    }
    const routes = planAmbientRoutes(view, []);
    const cars = routes.filter((route) => route.kind === "vehicle");
    expect(cars.length).toBeGreaterThan(0);
    const cycle = cars[0]!.cells;
    for (let i = 0; i < cycle.length; i++) {
      const current = cycle[i]!;
      const next = cycle[(i + 1) % cycle.length]!;
      expect(Math.abs(current.x - next.x) + Math.abs(current.y - next.y)).toBe(1);
      expect(road.get(key(current))?.role).toBe("carriageway");
      if (current.y === 1 && next.y === 1) expect(next.x).toBeGreaterThan(current.x);
      if (current.x === 5 && next.x === 5) expect(next.y).toBeGreaterThan(current.y);
      if (current.y === 5 && next.y === 5) expect(next.x).toBeLessThan(current.x);
      if (current.x === 1 && next.x === 1) expect(next.y).toBeLessThan(current.y);
    }
    view.parkedVehicles = [
      { roadCell: { x: 3, y: 1 } } as GameplayVisualModel["parkedVehicles"][number],
    ];
    expect(
      planAmbientRoutes(view, [])
        .filter((route) => route.kind === "vehicle")
        .flatMap((route) => route.cells.map(key)),
    ).not.toContain("3:1");
    expect(planAmbientRoutes(model(road), [])).toEqual(routes);
  });

  it("keeps citizens on clear public-space cells and professionals near their sidewalk", () => {
    const sections = squareRoad();
    for (let x = 10; x <= 16; x++)
      sections.set(`${x}:10`, {
        role: "sidewalk",
        laneSense: null,
        axisOrientation: "horizontal",
        axisDirection: "east",
        profile: "street",
      });
    const view = model(sections);
    const plaza = Array.from({ length: 9 }, (_, i) => ({
      x: 20 + (i % 3),
      y: 20 + Math.floor(i / 3),
    }));
    view.ambientActors = [
      {
        id: "amb:plaza:20:20:0",
        character: "chr_citizen",
        cell: plaza[0]!,
        direction: 0,
        animation: "idle",
        slot: 0,
      },
    ];
    view.contextActors = [
      {
        id: "ctxa:clinic",
        character: "chr_medical",
        cell: { x: 12, y: 10 },
        direction: 0,
        animation: "idle",
        slot: 0,
        buildingId: "clinic",
        actorClass: "medical",
        curbEdge: "n",
        lateralOffset: 0,
      },
    ];
    view.publicSpaceFurniture = [
      { cell: { x: 21, y: 20 } } as GameplayVisualModel["publicSpaceFurniture"][number],
    ];
    const routes = planAmbientRoutes(view, [{ id: "plaza", cells: plaza }]);
    const citizen = routes.find((route) => route.id.startsWith("amb:"))!;
    const professional = routes.find((route) => route.id.startsWith("ctxa:"))!;
    expect(citizen.cells.length).toBeGreaterThan(1);
    for (const cell of citizen.cells) {
      expect(plaza).toContainEqual(cell);
      expect(key(cell)).not.toBe("21:20");
    }
    expect(professional.cells.every((cell) => sections.get(key(cell))?.role === "sidewalk")).toBe(
      true,
    );
    expect(
      professional.cells.every((cell) => Math.abs(cell.x - 12) + Math.abs(cell.y - 10) <= 4),
    ).toBe(true);
    view.contextActors[0]!.cell = { x: 30, y: 30 };
    expect(
      planAmbientRoutes(view, [{ id: "plaza", cells: plaza }]).some(
        (route) => route.id === "ctxa:clinic",
      ),
    ).toBe(false);
  });

  it("freezes on pause and caps visual speed at four times", () => {
    const route = {
      id: "a",
      kind: "actor" as const,
      asset: "chr_citizen",
      cells: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
      loop: false,
      msPerCell: 1000,
      phaseMs: 0,
    };
    const running = advanceAmbientClock(0, 100, "running", 4);
    expect(running).toBe(400);
    expect(advanceAmbientClock(running, 100, "paused", 16)).toBe(running);
    expect(advanceAmbientClock(running, 100, "running", 8)).toBe(800);
    expect(advanceAmbientClock(running, 100, "running", 16)).toBe(800);
    expect(sampleAmbientRoute(route, running).cell.x).toBeCloseTo(0.4);
    expect(sampleAmbientRoute(route, 800).cell.x).toBeCloseTo(0.8);
  });

  it("produces visible routes in a generated district", () => {
    const state = createInitialState(1);
    const projection = createViewProjection(state, true, state.world.city.districtIds[0]!);
    const view = buildGameplayVisualModel(projection);
    const routes = planAmbientRoutes(view, projection.publicSpaces);
    expect(routes.filter((route) => route.kind === "vehicle").length).toBeGreaterThan(0);
    expect(routes.filter((route) => route.kind === "actor").length).toBeGreaterThan(0);
  });

  it("keeps cars circulating across a generated three-district city", () => {
    const state = createInitialState(1, {
      cityProfileId: parseCityProfileId("ciudad_del_umbral_tres_barrios_v1"),
    });
    for (const districtId of state.world.city.districtIds) {
      const projection = createViewProjection(state, true, districtId);
      const view = buildGameplayVisualModel(projection);
      const routes = planAmbientRoutes(view, projection.publicSpaces);
      expect(routes.filter((route) => route.kind === "vehicle").length, districtId).toBeGreaterThan(
        0,
      );
    }
  });
});
