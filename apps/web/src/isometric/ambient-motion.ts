import type { GridCell, RoadSectionCell } from "@landlord/shared";
import type { GameplayVisualModel, GameplayAmbientActor } from "./gameplay-visual-adapter";

export type AmbientRoute = {
  id: string;
  kind: "vehicle" | "actor";
  asset: string;
  cells: GridCell[];
  loop: boolean;
  /** En los bordes, un vehículo sale del distrito y otro entra por el inicio de la ruta. */
  transit?: boolean;
  msPerCell: number;
  phaseMs: number;
};

export type AmbientPose = { cell: GridCell; from: GridCell; to: GridCell; moving: boolean };

const STEPS = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
] as const;

const key = (cell: GridCell): string => `${cell.x}:${cell.y}`;

function hash(value: string): number {
  let result = 0x811c9dc5;
  for (const character of value) {
    result = Math.imul(result ^ character.charCodeAt(0), 0x01000193);
  }
  return result >>> 0;
}

function allowedRoadStep(from: RoadSectionCell, to: RoadSectionCell, delta: GridCell): boolean {
  if (from.role !== "carriageway" || to.role !== "carriageway") return false;
  const parallelTo = (section: RoadSectionCell): boolean =>
    section.axisOrientation === "horizontal" ? delta.y === 0 : delta.x === 0;
  const permits = (section: RoadSectionCell): boolean => {
    if (section.laneSense === "both") return true;
    if (!section.laneSense) return false;
    const forward =
      section.axisDirection === "east"
        ? delta.x > 0
        : section.axisDirection === "west"
          ? delta.x < 0
          : section.axisDirection === "south"
            ? delta.y > 0
            : delta.y < 0;
    return section.laneSense === "forward" ? forward : !forward;
  };
  // At a bend, the outgoing cell checks the old lane and the incoming cell checks the new one.
  return (
    (!parallelTo(from) || permits(from)) &&
    (!parallelTo(to) || permits(to)) &&
    (parallelTo(from) || parallelTo(to))
  );
}

function neighbours(cell: GridCell, valid: ReadonlySet<string>): GridCell[] {
  return STEPS.map((step) => ({ x: cell.x + step.x, y: cell.y + step.y })).filter((next) =>
    valid.has(key(next)),
  );
}

function pedestrianPath(start: GridCell, valid: ReadonlySet<string>, salt: string): GridCell[] {
  if (!valid.has(key(start))) return [];
  const path = [start];
  const visited = new Set([key(start)]);
  while (path.length < 6) {
    const current = path.at(-1)!;
    const candidates = neighbours(current, valid).filter((cell) => !visited.has(key(cell)));
    if (candidates.length === 0) break;
    const next = candidates[hash(`${salt}:${path.length}`) % candidates.length]!;
    path.push(next);
    visited.add(key(next));
  }
  return path.length >= 2 ? path : [];
}

function roadCycle(
  start: GridCell,
  sections: ReadonlyMap<string, RoadSectionCell>,
  blocked: ReadonlySet<string>,
  used: ReadonlySet<string>,
): GridCell[] {
  const path = [start];
  const visited = new Set([key(start)]);
  let explored = 0;
  const search = (): GridCell[] | null => {
    const current = path.at(-1)!;
    if (path.length > 32 || ++explored > 800) return null;
    const source = sections.get(key(current))!;
    const candidates = STEPS.map((step) => ({
      cell: { x: current.x + step.x, y: current.y + step.y },
      step,
    })).filter(({ cell, step }) => {
      const target = sections.get(key(cell));
      return (
        target &&
        !blocked.has(key(cell)) &&
        !used.has(key(cell)) &&
        allowedRoadStep(source, target, step)
      );
    });
    candidates.sort(
      (a, b) => hash(`${key(start)}:${key(a.cell)}`) - hash(`${key(start)}:${key(b.cell)}`),
    );
    for (const { cell } of candidates) {
      if (key(cell) === key(start)) {
        if (path.length >= 8) return [...path];
        continue;
      }
      if (visited.has(key(cell))) continue;
      visited.add(key(cell));
      path.push(cell);
      const result = search();
      if (result) return result;
      path.pop();
      visited.delete(key(cell));
    }
    return null;
  };
  return search() ?? [];
}

function roadTransit(
  start: GridCell,
  sections: ReadonlyMap<string, RoadSectionCell>,
  blocked: ReadonlySet<string>,
  used: ReadonlySet<string>,
): GridCell[] {
  const isBoundary = (cell: GridCell): boolean =>
    cell.x === 0 || cell.y === 0 || cell.x === 63 || cell.y === 63;
  if (!isBoundary(start)) return [];
  const queue = [start];
  const previous = new Map<string, string | null>([[key(start), null]]);
  let destination: GridCell | null = null;
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const current = queue[cursor]!;
    if (isBoundary(current) && key(current) !== key(start)) {
      const distance = Math.abs(current.x - start.x) + Math.abs(current.y - start.y);
      if (distance >= 12) destination = current;
    }
    const source = sections.get(key(current))!;
    for (const step of STEPS) {
      const next = { x: current.x + step.x, y: current.y + step.y };
      const nextKey = key(next);
      const target = sections.get(nextKey);
      if (
        !target ||
        previous.has(nextKey) ||
        blocked.has(nextKey) ||
        used.has(nextKey) ||
        !allowedRoadStep(source, target, step)
      )
        continue;
      previous.set(nextKey, key(current));
      queue.push(next);
    }
  }
  if (!destination) return [];
  const path: GridCell[] = [];
  for (
    let current: string | null = key(destination);
    current;
    current = previous.get(current) ?? null
  ) {
    const [x, y] = current.split(":").map(Number);
    path.push({ x: x!, y: y! });
  }
  return path.reverse();
}

/** A short local patrol is valid only on a bidirectional carriageway. */
function roadPatrol(
  start: GridCell,
  sections: ReadonlyMap<string, RoadSectionCell>,
  blocked: ReadonlySet<string>,
  used: ReadonlySet<string>,
): GridCell[] {
  const section = sections.get(key(start));
  if (section?.role !== "carriageway" || section.laneSense !== "both") return [];
  const path = [start];
  const visited = new Set([key(start)]);
  while (path.length < 20) {
    const current = path.at(-1)!;
    const source = sections.get(key(current))!;
    const candidates = STEPS.map((step) => ({
      cell: { x: current.x + step.x, y: current.y + step.y },
      step,
    })).filter(({ cell, step }) => {
      const target = sections.get(key(cell));
      return (
        target?.role === "carriageway" &&
        target.laneSense === "both" &&
        !blocked.has(key(cell)) &&
        !used.has(key(cell)) &&
        !visited.has(key(cell)) &&
        allowedRoadStep(source, target, step)
      );
    });
    if (candidates.length === 0) break;
    candidates.sort(
      (a, b) => hash(`${key(start)}:${key(a.cell)}`) - hash(`${key(start)}:${key(b.cell)}`),
    );
    const next = candidates[0]!.cell;
    path.push(next);
    visited.add(key(next));
  }
  return path.length >= 8 ? path : [];
}

/** Geometry-only visual routes. They never enter GameState or alter authoritative agents. */
export function planAmbientRoutes(
  model: GameplayVisualModel,
  publicSpaces: readonly { id: string; cells: readonly GridCell[] }[],
): AmbientRoute[] {
  const routes: AmbientRoute[] = [];
  const fixedRoad = new Set([
    ...model.contextVehicles.map((vehicle) => key(vehicle.roadCell)),
    ...model.facilityCourtyards
      .filter((entry) => entry.kind === "vehicle")
      .map((entry) => key(entry.cell)),
  ]);
  const blockedRoad = new Set([
    ...fixedRoad,
    ...model.parkedVehicles.map((vehicle) => key(vehicle.roadCell)),
  ]);
  const usedRoad = new Set<string>();
  const roadCandidates = [...model.roadSectionCells]
    .filter(([cell, section]) => section.role === "carriageway" && !blockedRoad.has(cell))
    .map(([cell]) => {
      const [x, y] = cell.split(":").map(Number);
      return { x: x!, y: y! };
    })
    .sort((a, b) => hash(key(a)) - hash(key(b)));
  const budget = Math.min(6, Math.floor(roadCandidates.length / 60));
  let vehicleCount = 0;
  const addVehicle = (
    start: GridCell,
    cells: GridCell[],
    loop: boolean,
    transit: boolean,
  ): void => {
    const id = `moving-vehicle:${key(start)}`;
    const variant = hash(id) % 3;
    routes.push({
      id,
      kind: "vehicle",
      asset: variant === 0 ? "veh_taxi" : variant === 1 ? "veh_sedan" : "veh_delivery",
      cells,
      loop,
      transit,
      msPerCell: 850,
      phaseMs: (hash(`${id}:phase`) % cells.length) * 850,
    });
    vehicleCount += 1;
    for (const cell of cells) usedRoad.add(key(cell));
  };
  for (const start of roadCandidates) {
    if (vehicleCount >= budget) break;
    if (usedRoad.has(key(start))) continue;
    const cycle = roadCycle(start, model.roadSectionCells, blockedRoad, usedRoad);
    const cells =
      cycle.length > 0 ? cycle : roadTransit(start, model.roadSectionCells, blockedRoad, usedRoad);
    if (cells.length === 0) continue;
    addVehicle(start, cells, cycle.length > 0, cycle.length === 0);
  }
  // Old one-cell roads may have parked cars on every useful junction. Keep those cars elsewhere
  // and give a clear bidirectional segment to a small number of moving vehicles.
  if (vehicleCount === 0 && budget > 0) {
    for (const blocked of [blockedRoad, fixedRoad]) {
      for (const start of roadCandidates) {
        if (vehicleCount >= Math.min(2, budget)) break;
        if (blocked.has(key(start)) || usedRoad.has(key(start))) continue;
        const cells = roadPatrol(start, model.roadSectionCells, blocked, usedRoad);
        if (cells.length > 0) addVehicle(start, cells, false, false);
      }
      if (vehicleCount > 0) break;
    }
  }

  const furniture = new Set([
    ...model.publicSpaceFurniture.map((entry) => key(entry.cell)),
    ...model.streetFurniture.map((entry) => key(entry.cell)),
    ...model.decorations.map((entry) => key(entry.cell)),
  ]);
  const publicSpaceById = new Map(publicSpaces.map((space) => [space.id, space]));
  const sidewalkCells = [...model.roadSectionCells]
    .filter(([, section]) => section.role === "sidewalk")
    .map(([cell]) => cell);
  const actorRoutes = (actors: readonly GameplayAmbientActor[], context: boolean): void => {
    for (const actor of actors) {
      const valid = context
        ? new Set(
            sidewalkCells.filter((cell) => {
              const [x, y] = cell.split(":").map(Number);
              return (
                Math.abs(x! - actor.cell.x) + Math.abs(y! - actor.cell.y) <= 4 &&
                !furniture.has(cell)
              );
            }),
          )
        : new Set(
            (publicSpaceById.get(actor.id.split(":")[1] ?? "")?.cells ?? [])
              .filter((cell) => !model.roadSectionRoles.has(key(cell)) && !furniture.has(key(cell)))
              .map(key),
          );
      const cells = pedestrianPath(actor.cell, valid, actor.id);
      if (cells.length === 0) continue;
      const msPerCell = context ? 1500 : 1250;
      routes.push({
        id: actor.id,
        kind: "actor",
        asset: actor.character,
        cells,
        loop: false,
        msPerCell,
        phaseMs: (hash(`${actor.id}:phase`) % (2 * (cells.length - 1))) * msPerCell,
      });
    }
  };
  actorRoutes(model.ambientActors, false);
  actorRoutes(model.contextActors, true);
  return routes;
}

export function sampleAmbientRoute(route: AmbientRoute, elapsedMs: number): AmbientPose {
  const count = route.cells.length;
  if (count < 2) {
    const cell = route.cells[0] ?? { x: 0, y: 0 };
    return { cell, from: cell, to: cell, moving: false };
  }
  const legs = route.loop ? count : route.transit ? count - 1 : 2 * (count - 1);
  const progress = ((elapsedMs + route.phaseMs) / route.msPerCell) % legs;
  const leg = Math.floor(progress);
  const index = route.loop || route.transit ? leg : leg < count - 1 ? leg : 2 * (count - 1) - leg;
  const next = route.loop
    ? (index + 1) % count
    : route.transit || leg < count - 1
      ? index + 1
      : index - 1;
  const from = route.cells[index]!;
  const to = route.cells[next]!;
  const amount = progress - leg;
  return {
    cell: { x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount },
    from,
    to,
    moving: true,
  };
}

export function advanceAmbientClock(
  elapsedMs: number,
  deltaMs: number,
  runState: "paused" | "running",
  speed: 1 | 2 | 4 | 8 | 16,
): number {
  return runState === "running"
    ? elapsedMs + Math.min(Math.max(deltaMs, 0), 100) * Math.min(speed, 4)
    : elapsedMs;
}
