import type { GridCell } from "@landlord/shared";
import { gridToScreen, type IsometricLayout } from "../isometric/coordinates";
import { cellKey, hashCell, type GroundPlan, type GroundSurface } from "./ground";
import { readVisualMood } from "../visual-mood";
import { readVisualDirection, type VisualDirection } from "../visual-direction";

/**
 * Horneado del lenguaje visual del suelo (WP4.15-V.b0). Todo se pinta una sola vez en una
 * CanvasTexture con Canvas 2D: ni un sprite por celda ni texturas nuevas por loseta. La capa
 * respeta el orden del motor de presentación — terreno base, superficie de parcela, calzada/acera,
 * dressing y decalcos — y queda siempre por debajo de los sprites volumétricos de Blender.
 *
 * El ruido es determinista (semilla fija + hash de celda), así que dos capturas de la misma
 * composición son píxel a píxel idénticas.
 */
export const TERRAIN_STAGES = ["none", "base", "parcels", "full"] as const;
export type TerrainStage = (typeof TERRAIN_STAGES)[number];

export type GroundBounds = { x: number; y: number; width: number; height: number };

/** One reusable district surface. The key contains every input read by the ground painter. */
let cachedGameplayGround: { key: string; pixels: ImageData } | null = null;

export function paintGameplayGroundCached(input: GroundPaintInput): "hit" | "miss" {
  const { plan, context, bounds } = input;
  if (!plan || input.stage !== "full" || input.curbMode !== "all_non_asphalt") {
    paintGround(input);
    return "miss";
  }
  // The QA switch runs the original painter in the same build for pixel and timing comparisons.
  if (
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("cameraTest") === "1" &&
    new URLSearchParams(window.location.search).get("groundCache") === "0"
  ) {
    paintGround(input);
    return "miss";
  }
  const key = JSON.stringify({
    layout: input.layout,
    bounds,
    stage: input.stage,
    showGrid: input.showGrid,
    curbMode: input.curbMode,
    mood: readVisualMood(),
    direction: input.visualDirection ?? readVisualDirection(),
    surfaces: [...plan.surfaces],
    crossings: plan.crossings,
    roadMarkings: plan.roadMarkings,
    parks: plan.parks,
    treeCells: plan.treeCells,
    binCells: plan.binCells,
    benchCells: plan.benchCells,
    zoneCenter: plan.zoneCenter,
    worksLot: plan.worksLot,
    access: plan.access,
    zone: plan.zone,
  });
  if (cachedGameplayGround?.key === key) {
    context.putImageData(cachedGameplayGround.pixels, 0, 0);
    return "hit";
  }
  paintGround(input);
  cachedGameplayGround = {
    key,
    pixels: context.getImageData(0, 0, bounds.width, bounds.height),
  };
  return "miss";
}

/** Semilla del dressing: cambiarla cambia el barrio y deja de reproducir las capturas. */
export const GROUND_DRESSING_SEED = 0x4c5544;

type SurfaceStyle = {
  base: string;
  shade: string;
  light: string;
  grain: number;
  stroke?: string;
};

/**
 * Graphic Civic: valores oscuros y desaturados, sin color brillante.
 *
 * WP4.15-V.b1 baja la escalera entera un 18 % respecto al suelo aprobado en V.b0. No es un cambio
 * de lenguaje — el grano, las juntas y las parcelas siguen igual — sino de jerarquía: con las
 * fachadas de Blender subidas a V≈0.5 de albedo, un pavimento a V 0.25 competía con los edificios
 * y la escena se leía plana. El suelo tiene que quedar por debajo de todo lo demás.
 */
export const SURFACE_STYLE: Record<GroundSurface, SurfaceStyle> = {
  urban: { base: "#1c222c", shade: "#151b23", light: "#222934", grain: 90 },
  grass: { base: "#19241e", shade: "#141c17", light: "#1f2c24", grain: 150, stroke: "#223428" },
  dirt: { base: "#2a241c", shade: "#1e1914", light: "#322b21", grain: 120 },
  gravel: { base: "#24282e", shade: "#1d2025", light: "#2e333a", grain: 230 },
  // Pavimento peatonal/de solar: hormigón claro y cálido, con juntas visibles. Nunca debe leerse
  // como una segunda calzada que no tiene tráfico.
  pavement: { base: "#414851", shade: "#303740", light: "#59616b", grain: 34, stroke: "#6f7882" },
  courtyard: { base: "#505660", shade: "#424852", light: "#666d77", grain: 22, stroke: "#8b939d" },
  // Calzada: negro azulado, deliberadamente más oscuro que cualquier solar o acera. Su grano es
  // fino y escaso: el asfalto es una superficie fabricada y extendida, no un terreno suelto. Con el
  // grano de un terreno orgánico la calzada se leía manchada de tierra.
  asphalt: { base: "#141a22", shade: "#111720", light: "#1b222c", grain: 14 },
  median: { base: "#263126", shade: "#1d261e", light: "#314035", grain: 110, stroke: "#405043" },
  construction: { base: "#292318", shade: "#1e1a11", light: "#322b1f", grain: 190 },
};

export const DAY_SURFACE_STYLE: Record<GroundSurface, SurfaceStyle> = {
  urban: { base: "#49525f", shade: "#3b434e", light: "#57616f", grain: 90 },
  grass: { base: "#3e5944", shade: "#334a39", light: "#4b684f", grain: 150, stroke: "#5e765f" },
  dirt: { base: "#5d513f", shade: "#4c4234", light: "#6b5e49", grain: 120 },
  gravel: { base: "#555c67", shade: "#444b54", light: "#646c78", grain: 230 },
  // Mantener el mismo lenguaje en día: losa clara para espacio no transitable,
  // asfalto oscuro y sensiblemente más oscuro para la calzada, con el grano fino de una superficie
  // fabricada.
  pavement: { base: "#747b85", shade: "#5d6570", light: "#8c949e", grain: 34, stroke: "#a1a8b0" },
  courtyard: { base: "#a3a8ae", shade: "#8b929a", light: "#b5bac0", grain: 22, stroke: "#d0d3d6" },
  asphalt: { base: "#2b3440", shade: "#262e39", light: "#333e4a", grain: 14 },
  median: { base: "#4c6049", shade: "#3d4e3b", light: "#5b7257", grain: 110, stroke: "#71866c" },
  construction: { base: "#5b4f39", shade: "#4a402f", light: "#6a5c44", grain: 190 },
};

const MATERIAL_SURFACE_STYLE: Record<GroundSurface, SurfaceStyle> = {
  urban: { base: "#252727", shade: "#1d2020", light: "#2d302f", grain: 32 },
  grass: { base: "#26352b", shade: "#1d2922", light: "#304033", grain: 55, stroke: "#3d4b3e" },
  dirt: { base: "#392f25", shade: "#2d251e", light: "#47392a", grain: 42 },
  gravel: { base: "#303130", shade: "#272929", light: "#393a38", grain: 84 },
  pavement: { base: "#57534a", shade: "#423f39", light: "#70695c", grain: 12, stroke: "#8b8170" },
  courtyard: { base: "#686359", shade: "#555148", light: "#7b7568", grain: 8, stroke: "#a19784" },
  asphalt: { base: "#202323", shade: "#191c1c", light: "#292c2b", grain: 14 },
  median: { base: "#303b30", shade: "#252f27", light: "#3d4937", grain: 41, stroke: "#53604a" },
  construction: { base: "#3a2d1e", shade: "#2b2319", light: "#493923", grain: 67 },
};

const MATERIAL_DAY_SURFACE_STYLE: Record<GroundSurface, SurfaceStyle> = {
  urban: { base: "#777165", shade: "#625d53", light: "#898171", grain: 32 },
  grass: { base: "#58704c", shade: "#49613f", light: "#698357", grain: 55, stroke: "#809169" },
  dirt: { base: "#806b4f", shade: "#6d5a43", light: "#947a59", grain: 42 },
  gravel: { base: "#77766f", shade: "#666660", light: "#88867d", grain: 84 },
  pavement: { base: "#a39a88", shade: "#897f6d", light: "#b6aa94", grain: 12, stroke: "#c8bda7" },
  courtyard: { base: "#b7ad99", shade: "#a09683", light: "#c8bda7", grain: 8, stroke: "#ddd1b9" },
  asphalt: { base: "#3c4140", shade: "#343938", light: "#484d4a", grain: 14 },
  median: { base: "#64745a", shade: "#53634e", light: "#758365", grain: 41, stroke: "#8d9a78" },
  construction: { base: "#806b4e", shade: "#6d5a43", light: "#947a59", grain: 67 },
};

function surfaceStyle(
  surface: GroundSurface,
  mood: "day" | "night" = readVisualMood(),
  direction: VisualDirection = readVisualDirection(),
): SurfaceStyle {
  const candidate = direction === "material_maquette_candidate";
  return mood === "day"
    ? (candidate ? MATERIAL_DAY_SURFACE_STYLE : DAY_SURFACE_STYLE)[surface]
    : (candidate ? MATERIAL_SURFACE_STYLE : SURFACE_STYLE)[surface];
}

/** Bordillos y juntas: casi imperceptibles a zoom 0.5, firmes a zoom 2.5. */
const EDGE_LIGHT = "rgba(77, 85, 98, 0.32)";
const EDGE_DARK = "rgba(11, 14, 19, 0.5)";
/** Marcaje vial: sigue siendo lo más claro del suelo, pero por debajo de las fachadas iluminadas. */
const MARKING = "#838a93";
const MATERIAL_MARKING = "#c5b89e";

/** Tamaño del lienzo de un paso de peatones: cubre las cuatro bocas del cruce. */
export const CROSSING_TEXTURE = { width: 176, height: 88 } as const;

type Context = CanvasRenderingContext2D;
type Point = { x: number; y: number };

type GroundPaintDiagnostic = {
  bounds: GroundBounds;
  mapCells: number;
  paintedSurfaceCells: number;
  phases: Array<{ name: string; durationMs: number }>;
  durationMs: number;
};

declare global {
  interface Window {
    __landlordGroundPaintDiagnostics?: GroundPaintDiagnostic[];
  }
}

const CROSSING_ARMS = [
  { bit: 1, alongX: 0, alongY: -1 }, // norte
  { bit: 2, alongX: 1, alongY: 0 }, // este
  { bit: 4, alongX: 0, alongY: 1 }, // sur
  { bit: 8, alongX: -1, alongY: 0 }, // oeste
] as const;

/** Brazos que recibe una marca, en el orden cardinal canónico N/E/S/W. */
export function crossingArms(mask: number): readonly (typeof CROSSING_ARMS)[number][] {
  return CROSSING_ARMS.filter((arm) => (mask & arm.bit) !== 0);
}

function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function diamond(context: Context, cx: number, cy: number, hw: number, hh: number): void {
  context.beginPath();
  context.moveTo(cx, cy - hh);
  context.lineTo(cx + hw, cy);
  context.lineTo(cx, cy + hh);
  context.lineTo(cx - hw, cy);
  context.closePath();
}

function blob(context: Context, x: number, y: number, rx: number, ry: number, color: string): void {
  context.save();
  context.translate(x, y);
  context.scale(rx / ry, 1);
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, ry);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.fillStyle = gradient;
  context.beginPath();
  context.arc(0, 0, ry, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

/** Patrón 64×64 reutilizable por superficie: grano procedural sin añadir texturas al bundle. */
function createPattern(
  document: Document,
  surface: GroundSurface,
  mood: "day" | "night",
  direction: VisualDirection,
): HTMLCanvasElement {
  const style = surfaceStyle(surface, mood, direction);
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d")!;
  context.fillStyle = style.base;
  context.fillRect(0, 0, 64, 64);
  const next = random(hashCell(surface.length, style.grain, 7));
  for (let index = 0; index < style.grain; index += 1) {
    context.fillStyle = next() > 0.48 ? style.shade : style.light;
    context.globalAlpha =
      direction === "material_maquette_candidate" ? 0.05 + next() * 0.1 : 0.28 + next() * 0.4;
    context.beginPath();
    context.ellipse(
      next() * 64,
      next() * 64,
      0.6 + next() * 2.2,
      0.6 + next() * 1.5,
      next() * Math.PI,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  context.globalAlpha = 1;
  if (style.stroke) {
    context.lineWidth = 1;
    for (let index = 0; index < 26; index += 1) {
      const x = next() * 64;
      const y = next() * 64;
      context.strokeStyle = style.stroke;
      context.globalAlpha =
        direction === "material_maquette_candidate" ? 0.06 + next() * 0.08 : 0.28 + next() * 0.4;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + (next() - 0.5) * 3, y - 2 - next() * 2);
      context.stroke();
    }
    context.globalAlpha = 1;
  }
  return canvas;
}

export type GroundPaintInput = {
  context: Context;
  document: Document;
  layout: IsometricLayout;
  bounds: GroundBounds;
  plan: GroundPlan | null;
  stage: TerrainStage;
  showGrid: boolean;
  visualDirection?: VisualDirection;
  /** Gameplay usa la red autoritativa y necesita bordillo en cualquier límite asphalt/no-asphalt. */
  curbMode?: CurbMode;
};

export type CurbMode = "pavement" | "all_non_asphalt";
export type CurbEdge = "n" | "e" | "s" | "w";

/**
 * Pinta el suelo completo. `none` reconstruye la loseta plana histórica, así que la evidencia
 * BEFORE/AFTER sale del mismo código y de la misma cámara.
 */
export function paintGround(input: GroundPaintInput): void {
  const { context, layout, bounds, plan, stage, showGrid } = input;
  const captureDiagnostics =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("cameraTest") === "1";
  const startedAt = captureDiagnostics ? performance.now() : 0;
  let phaseStartedAt = startedAt;
  let paintedSurfaceCells = 0;
  const phases: GroundPaintDiagnostic["phases"] = [];
  const markPhase = (name: string) => {
    if (!captureDiagnostics) return;
    const now = performance.now();
    phases.push({ name, durationMs: now - phaseStartedAt });
    phaseStartedAt = now;
  };
  const finishDiagnostics = () => {
    if (!captureDiagnostics) return;
    const diagnostics = window.__landlordGroundPaintDiagnostics ?? [];
    diagnostics.push({
      bounds: { ...bounds },
      mapCells: layout.mapWidth * layout.mapHeight,
      paintedSurfaceCells,
      phases,
      durationMs: performance.now() - startedAt,
    });
    if (diagnostics.length > 12) diagnostics.splice(0, diagnostics.length - 12);
    window.__landlordGroundPaintDiagnostics = diagnostics;
  };
  const mood = readVisualMood();
  const direction = input.visualDirection ?? readVisualDirection();
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  const local = (cell: GridCell): Point => {
    const point = gridToScreen(cell, layout);
    return { x: point.x - bounds.x, y: point.y - bounds.y };
  };
  const surfaceAt = (cell: GridCell): GroundSurface =>
    stage === "none" || stage === "base" || !plan
      ? "urban"
      : (plan.surfaces.get(cellKey(cell)) ?? "urban");

  context.clearRect(0, 0, bounds.width, bounds.height);
  if (stage === "none") {
    context.fillStyle = "#1f2a39";
    context.fillRect(0, 0, bounds.width, bounds.height);
    if (showGrid) strokeGrid(input, 0.03);
    markPhase("base");
    finishDiagnostics();
    return;
  }

  const patterns = new Map<GroundSurface, CanvasPattern>();
  const patternFor = (surface: GroundSurface): CanvasPattern | undefined => {
    const cached = patterns.get(surface);
    if (cached) return cached;
    const created = context.createPattern(
      createPattern(input.document, surface, mood, direction),
      "repeat",
    );
    if (created) patterns.set(surface, created);
    return created ?? undefined;
  };

  /** 1 · Terreno base: sólo el rombo del mapa, con manchas grandes de valor. */
  context.save();
  clipGround(input);
  context.fillStyle = surfaceStyle("urban", mood, direction).base;
  context.fillRect(0, 0, bounds.width, bounds.height);
  const ambient = random(GROUND_DRESSING_SEED);
  for (let index = 0; index < 120; index += 1) {
    const light = ambient() > 0.5;
    blob(
      context,
      ambient() * bounds.width,
      ambient() * bounds.height,
      (40 + ambient() * 130) * 1.7,
      40 + ambient() * 130,
      light ? "rgba(180, 194, 210, 0.05)" : "rgba(30, 36, 46, 0.05)",
    );
  }
  const urbanPattern = patternFor("urban");
  if (urbanPattern) {
    context.globalAlpha = 0.5;
    context.fillStyle = urbanPattern;
    context.fillRect(0, 0, bounds.width, bounds.height);
    context.globalAlpha = 1;
  }
  context.restore();
  markPhase("base");

  if (stage === "base" || !plan) {
    fadeBorder(
      input,
      local(plan ? plan.zoneCenter : { x: layout.mapWidth / 2, y: layout.mapHeight / 2 }),
    );
    if (showGrid) strokeGrid(input, 0.03);
    markPhase("fade-border");
    finishDiagnostics();
    return;
  }

  /** 2 · Superficie de parcela, acera y calzada sobre el terreno base. */
  for (let y = 0; y < layout.mapHeight; y += 1) {
    for (let x = 0; x < layout.mapWidth; x += 1) {
      const surface = surfaceAt({ x, y });
      if (surface === "urban") continue;
      paintedSurfaceCells += 1;
      const center = local({ x, y });
      const pattern = patternFor(surface);
      if (pattern) {
        const offsetX = (hashCell(x, y, 3) % 64) - 32;
        const offsetY = (hashCell(x, y, 5) % 64) - 32;
        context.save();
        diamond(context, center.x, center.y, hw, hh);
        context.clip();
        context.translate(offsetX, offsetY);
        context.fillStyle = pattern;
        context.fillRect(center.x - hw - offsetX, center.y - hh - offsetY, hw * 2, hh * 2);
        context.restore();
      }
    }
  }
  markPhase("parcel-surfaces");
  /**
   * Variación de valor a escala grande, sin recortar a la celda. El tablero de damas que produce un
   * tono distinto por loseta es justo lo que hace que el suelo parezca un editor de tiles.
   */
  valueNoise(input);
  markPhase("value-noise");

  /** 3 · Bordes: mezcla de transición, juntas de losa y bordillo. */
  blendEdges(input, surfaceAt, local);
  markPhase("blend-edges");
  strokeSidewalks(input, surfaceAt, local);
  markPhase("sidewalks");
  strokeRoadGuides(input, surfaceAt, local);
  markPhase("road-guides");
  strokeCurbs(input, surfaceAt, local, input.curbMode ?? "pavement");
  markPhase("curbs");
  const border = local(plan.zoneCenter);
  /** `parcels` se detiene aquí: la evidencia muestra el suelo sin dressing por encima. */
  if (stage === "parcels") {
    fadeBorder(input, border);
    if (showGrid) strokeGrid(input, 0.022);
    markPhase("fade-border");
    finishDiagnostics();
    return;
  }

  /** 4 · Dressing y decalcos. */
  parkPaths(plan, local, context);
  markPhase("park-paths");
  dress(input, plan, surfaceAt, local);
  markPhase("dressing");
  fadeBorder(input, border);
  if (showGrid) strokeGrid(input, 0.022);
  markPhase("fade-border");
  finishDiagnostics();
}

/**
 * Camino de tierra que cruza cada parque. Da escala y uso al verde sin añadir un solo sprite: dos
 * trazos consecutivos, uno ancho de tierra y otro más claro y gastado sobre el eje. La curva es una
 * sinusoides suave de media onda — con más vueltas el camino se convierte en un garabato.
 */
function parkPaths(plan: GroundPlan, local: (cell: GridCell) => Point, context: Context): void {
  for (const park of plan.parks) {
    const next = random(hashCell(park.from.x, park.from.y, 17));
    const amplitude = 0.1 + next() * 0.1;
    const phase = next() * Math.PI;
    const offset = 0.44 + next() * 0.12;
    const points: Point[] = [];
    const steps = 24;
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      points.push(
        local({
          x: park.from.x + (park.to.x - park.from.x) * t,
          y:
            park.from.y +
            (park.to.y - park.from.y) * (offset + Math.sin(phase + t * Math.PI) * amplitude),
        }),
      );
    }
    context.lineCap = "round";
    context.lineJoin = "round";
    for (const [width, color] of [
      [13, "rgba(45, 39, 30, 0.5)"],
      [7, "rgba(58, 50, 38, 0.42)"],
    ] as const) {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.beginPath();
      const first = points[0]!;
      context.moveTo(first.x, first.y);
      for (const point of points.slice(1)) context.lineTo(point.x, point.y);
      context.stroke();
    }
  }
}

/**
 * El extrarradio se oscurece. Se aplica al final, sobre parcelas y dressing, para que el límite del
 * distrito no sea un corte neto sino una caída de valor; por eso recorta al rombo del mapa — si no,
 * el modo `multiply` pintaría también las esquinas del bounding box.
 */
function fadeBorder(input: GroundPaintInput, center: Point): void {
  const { context, layout } = input;
  context.save();
  clipGround(input);
  context.globalCompositeOperation = "multiply";
  const gradient = context.createRadialGradient(
    center.x,
    center.y,
    layout.tileWidth * 9,
    center.x,
    center.y,
    layout.tileWidth * 31,
  );
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.55, "#bcc2ca");
  gradient.addColorStop(1, "#6a707a");
  context.fillStyle = gradient;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.restore();
}

/** Recorta al rombo que ocupa el mapa isométrico completo. */
function clipGround(input: GroundPaintInput): void {
  const { context, layout, bounds } = input;
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  const point = (cell: GridCell): Point => {
    const screen = gridToScreen(cell, layout);
    return { x: screen.x - bounds.x, y: screen.y - bounds.y };
  };
  const north = point({ x: 0, y: 0 });
  const east = point({ x: layout.mapWidth - 1, y: 0 });
  const south = point({ x: layout.mapWidth - 1, y: layout.mapHeight - 1 });
  const west = point({ x: 0, y: layout.mapHeight - 1 });
  context.beginPath();
  context.moveTo(north.x, north.y - hh);
  context.lineTo(east.x + hw, east.y);
  context.lineTo(south.x, south.y + hh);
  context.lineTo(west.x - hw, west.y);
  context.closePath();
  context.clip();
}

/** Manchas de valor a escala grande: el suelo deja de ser plano sin convertirse en un tablero. */
function valueNoise(input: GroundPaintInput): void {
  const { context, bounds } = input;
  const next = random(GROUND_DRESSING_SEED ^ 0x2f19);
  for (let index = 0; index < 240; index += 1) {
    const light = next() > 0.45;
    blob(
      context,
      next() * bounds.width,
      next() * bounds.height,
      (26 + next() * 70) * 1.7,
      14 + next() * 30,
      light ? "rgba(150, 168, 190, 0.045)" : "rgba(6, 9, 14, 0.06)",
    );
  }
}

function strokeGrid(input: GroundPaintInput, alpha: number): void {
  const { context, layout, bounds } = input;
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  context.strokeStyle = `rgba(126, 148, 176, ${alpha})`;
  context.lineWidth = 1;
  for (let y = 0; y < layout.mapHeight; y += 1) {
    for (let x = 0; x < layout.mapWidth; x += 1) {
      const point = gridToScreen({ x, y }, layout);
      diamond(context, point.x - bounds.x, point.y - bounds.y, hw, hh);
      context.stroke();
    }
  }
}

/**
 * Rompe el rombo perfecto de la cuadrícula: en cada frontera entre dos superficies se salpican
 * manchas de uno y otro lado, de modo que el límite deja de leerse como una línea isométrica recta.
 */
function blendEdges(
  input: GroundPaintInput,
  surfaceAt: (cell: GridCell) => GroundSurface,
  local: (cell: GridCell) => Point,
): void {
  const { context, layout } = input;
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  const next = random(GROUND_DRESSING_SEED ^ 0x9e37);
  for (let y = 0; y < layout.mapHeight; y += 1) {
    for (let x = 0; x < layout.mapWidth; x += 1) {
      const own = surfaceAt({ x, y });
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
      ] as const) {
        const other = surfaceAt({ x: x + dx, y: y + dy });
        if (!allowsOrganicGroundBlend(own, other)) continue;
        const center = local({ x, y });
        const from =
          dx === 1 ? { x: center.x + hw, y: center.y } : { x: center.x, y: center.y + hh };
        const to = dx === 1 ? { x: center.x, y: center.y + hh } : { x: center.x - hw, y: center.y };
        for (let index = 0; index < 7; index += 1) {
          const t = 0.1 + next() * 0.8;
          context.fillStyle = surfaceStyle(next() > 0.5 ? other : own).base;
          context.globalAlpha = 0.32 + next() * 0.3;
          context.beginPath();
          context.ellipse(
            from.x + (to.x - from.x) * t + (next() - 0.5) * 11,
            from.y + (to.y - from.y) * t + (next() - 0.5) * 7,
            3 + next() * 6,
            1.8 + next() * 2.8,
            next() * Math.PI,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
        context.globalAlpha = 1;
      }
    }
  }
}

/**
 * Las transiciones orgánicas pertenecen a terreno natural, no a superficies construidas. En
 * especial, una v2 sólo tiene una celda de asfalto: las salpicaduras de ambos márgenes se
 * solaparían sobre la calzada y la harían parecer embarrada. Lo mismo aplica a la acera: sus
 * juntas de losa dibujan el borde construido; manchas de tierra o hierba encima la corroen.
 */
export function allowsOrganicGroundBlend(own: GroundSurface, other: GroundSurface): boolean {
  return (
    own !== "urban" &&
    other !== "urban" &&
    own !== other &&
    own !== "asphalt" &&
    other !== "asphalt" &&
    own !== "pavement" &&
    other !== "pavement" &&
    own !== "courtyard" &&
    other !== "courtyard"
  );
}

/** Juntas de losa perpendiculares al sentido de la acera: hormigón cada cuatro metros. */
function strokeSidewalks(
  input: GroundPaintInput,
  surfaceAt: (cell: GridCell) => GroundSurface,
  local: (cell: GridCell) => Point,
): void {
  const { context, layout } = input;
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  context.lineWidth = 1;
  context.strokeStyle = "rgba(18, 23, 30, 0.32)";
  for (let y = 0; y < layout.mapHeight; y += 1) {
    for (let x = 0; x < layout.mapWidth; x += 1) {
      if (surfaceAt({ x, y }) === "courtyard") {
        const center = local({ x, y });
        context.strokeStyle =
          readVisualMood() === "day" ? "rgba(65, 72, 81, 0.48)" : "rgba(20, 26, 34, 0.55)";
        context.beginPath();
        context.moveTo(center.x, center.y - hh);
        context.lineTo(center.x + hw, center.y);
        context.lineTo(center.x, center.y + hh);
        context.lineTo(center.x - hw, center.y);
        context.closePath();
        context.moveTo(center.x - hw / 2, center.y - hh / 2);
        context.lineTo(center.x + hw / 2, center.y + hh / 2);
        context.moveTo(center.x + hw / 2, center.y - hh / 2);
        context.lineTo(center.x - hw / 2, center.y + hh / 2);
        context.stroke();
        continue;
      }
      if (surfaceAt({ x, y }) !== "pavement") continue;
      context.strokeStyle = "rgba(18, 23, 30, 0.32)";
      const center = local({ x, y });
      const alongX =
        surfaceAt({ x: x + 1, y }) === "pavement" || surfaceAt({ x: x - 1, y }) === "pavement";
      const alongY =
        surfaceAt({ x, y: y + 1 }) === "pavement" || surfaceAt({ x, y: y - 1 }) === "pavement";
      if (!alongX && !alongY) continue;
      context.beginPath();
      if (alongX) {
        context.moveTo(center.x + hw, center.y);
        context.lineTo(center.x, center.y + hh);
        context.moveTo(center.x - hw, center.y);
        context.lineTo(center.x, center.y - hh);
      }
      if (alongY) {
        context.moveTo(center.x, center.y + hh);
        context.lineTo(center.x - hw, center.y);
        context.moveTo(center.x, center.y - hh);
        context.lineTo(center.x + hw, center.y);
      }
      context.stroke();
    }
  }
}

/**
 * El asfalto recto recibe una guía central discontinua muy tenue. Es una señal puramente visual:
 * usa la geometría de suelo ya publicada, no introduce carriles ni pathfinding. Su objetivo es que
 * una calzada v2 siga leyéndose como vial frente a una explanada de pavimento sin tránsito.
 */
export function roadGuideOrientationForCell(
  cell: GridCell,
  surfaceAt: (cell: GridCell) => GroundSurface,
): "ew" | "ns" | null {
  if (surfaceAt(cell) !== "asphalt") return null;
  const eastWest =
    surfaceAt({ x: cell.x - 1, y: cell.y }) === "asphalt" &&
    surfaceAt({ x: cell.x + 1, y: cell.y }) === "asphalt";
  const northSouth =
    surfaceAt({ x: cell.x, y: cell.y - 1 }) === "asphalt" &&
    surfaceAt({ x: cell.x, y: cell.y + 1 }) === "asphalt";
  if (eastWest === northSouth) return null;
  return eastWest ? "ew" : "ns";
}

function strokeRoadGuides(
  input: GroundPaintInput,
  surfaceAt: (cell: GridCell) => GroundSurface,
  local: (cell: GridCell) => Point,
): void {
  const { context, layout } = input;
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  context.lineCap = "round";
  context.lineWidth = 1.25;
  context.strokeStyle = "rgba(154, 168, 181, 0.56)";
  for (let y = 1; y < layout.mapHeight - 1; y += 1) {
    for (let x = 1; x < layout.mapWidth - 1; x += 1) {
      const orientation = roadGuideOrientationForCell({ x, y }, surfaceAt);
      if (!orientation) continue;
      const progress = orientation === "ew" ? x : y;
      // Dos celdas de hueco y una de trazo: se lee a distancia sin competir con los cruces.
      if (progress % 3 !== 1) continue;
      const center = local({ x, y });
      const vector = orientation === "ew" ? { x: hw, y: hh } : { x: -hw, y: hh };
      context.beginPath();
      context.moveTo(center.x - vector.x * 0.28, center.y - vector.y * 0.28);
      context.lineTo(center.x + vector.x * 0.28, center.y + vector.y * 0.28);
      context.stroke();
    }
  }
}

/**
 * Filo del bordillo: junta oscura en el límite y canto claro desplazado hacia la acera. Las aristas
 * siguen a los vecinos isométricos — (x+1,y) comparte E–S, (x,y+1) comparte S–W.
 */
function strokeCurbs(
  input: GroundPaintInput,
  surfaceAt: (cell: GridCell) => GroundSurface,
  local: (cell: GridCell) => Point,
  curbMode: CurbMode,
): void {
  const { context, layout } = input;
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  for (let y = 0; y < layout.mapHeight; y += 1) {
    for (let x = 0; x < layout.mapWidth; x += 1) {
      const edges = curbEdgesForCell({ x, y }, surfaceAt, curbMode);
      if (edges.length === 0) continue;
      const center = local({ x, y });
      const corners: Record<string, Point> = {
        n: { x: center.x, y: center.y - hh },
        e: { x: center.x + hw, y: center.y },
        s: { x: center.x, y: center.y + hh },
        w: { x: center.x - hw, y: center.y },
      };
      for (const edge of edges) {
        const [from, to] =
          edge === "e"
            ? [corners.e!, corners.s!]
            : edge === "s"
              ? [corners.s!, corners.w!]
              : edge === "w"
                ? [corners.w!, corners.n!]
                : [corners.n!, corners.e!];
        context.lineWidth = 1.5;
        context.strokeStyle = EDGE_DARK;
        context.beginPath();
        context.moveTo(from.x, from.y);
        context.lineTo(to.x, to.y);
        context.stroke();
        const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
        const length = Math.hypot(center.x - mid.x, center.y - mid.y) || 1;
        const ox = ((center.x - mid.x) / length) * 2.5;
        const oy = ((center.y - mid.y) / length) * 2.5;
        context.lineWidth = 1;
        context.strokeStyle = EDGE_LIGHT;
        context.beginPath();
        context.moveTo(from.x + ox, from.y + oy);
        context.lineTo(to.x + ox, to.y + oy);
        context.stroke();
      }
    }
  }
}

/**
 * Límites de bordillo de una celda no asfaltada. En `pavement` se conserva el comportamiento del
 * Visual Slice; `all_non_asphalt` añade los frentes de parcela dirt/grass/gravel/urban del gameplay.
 * Una celda asfaltada nunca genera sus propios bordillos, por lo que una unión asphalt-asphalt no
 * puede producir una línea interna en rectas, esquinas, T o cruces.
 */
export function curbEdgesForCell(
  cell: GridCell,
  surfaceAt: (cell: GridCell) => GroundSurface,
  curbMode: CurbMode = "pavement",
): CurbEdge[] {
  const own = surfaceAt(cell);
  if (curbMode === "pavement" ? own !== "pavement" : own === "asphalt") return [];
  const edges: CurbEdge[] = [];
  if (surfaceAt({ x: cell.x + 1, y: cell.y }) === "asphalt") edges.push("e");
  if (surfaceAt({ x: cell.x, y: cell.y + 1 }) === "asphalt") edges.push("s");
  if (surfaceAt({ x: cell.x - 1, y: cell.y }) === "asphalt") edges.push("w");
  if (surfaceAt({ x: cell.x, y: cell.y - 1 }) === "asphalt") edges.push("n");
  return edges;
}

/** Dressing determinista: mechones, tierra, grava, hojarasca, desgaste y rodera de la obra. */
function dress(
  input: GroundPaintInput,
  plan: GroundPlan,
  surfaceAt: (cell: GridCell) => GroundSurface,
  local: (cell: GridCell) => Point,
): void {
  const { context, layout } = input;
  const hw = layout.tileWidth / 2;
  const hh = layout.tileHeight / 2;
  const next = random(GROUND_DRESSING_SEED ^ 0x51ab);
  for (let y = 0; y < layout.mapHeight; y += 1) {
    for (let x = 0; x < layout.mapWidth; x += 1) {
      const surface = surfaceAt({ x, y });
      if (surface === "asphalt") continue;
      const center = local({ x, y });
      const salt = hashCell(x, y, 23);
      if (surface === "grass" || surface === "urban") {
        const tufts = surface === "grass" ? 3 + (salt % 4) : salt % 3;
        for (let index = 0; index < tufts; index += 1) {
          const px = center.x + (next() - 0.5) * hw * 1.5;
          const py = center.y + (next() - 0.5) * hh * 1.5;
          const height = 2 + next() * 2.5;
          context.strokeStyle = next() > 0.4 ? "#33513c" : "#2a4331";
          context.globalAlpha = 0.3 + next() * 0.3;
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(px, py);
          context.lineTo(px - 1.4, py - height);
          context.moveTo(px, py);
          context.lineTo(px + 1.2, py - height * 0.8);
          context.stroke();
        }
        if (salt % 7 === 0) {
          blob(
            context,
            center.x + (next() - 0.5) * 18,
            center.y + (next() - 0.5) * 9,
            (12 + next() * 12) * 1.7,
            6 + next() * 5,
            "rgba(58, 49, 38, 0.45)",
          );
        }
      }
      if (surface === "dirt" || surface === "construction") {
        for (let index = 0; index < 6 + (salt % 6); index += 1) {
          context.fillStyle = next() > 0.5 ? "#4b4130" : "#2b2419";
          context.globalAlpha = 0.35 + next() * 0.35;
          context.beginPath();
          context.ellipse(
            center.x + (next() - 0.5) * hw * 1.6,
            center.y + (next() - 0.5) * hh * 1.6,
            1 + next() * 2.4,
            0.8 + next() * 1.4,
            next() * Math.PI,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
      }
      if (surface === "gravel" || surface === "pavement") {
        for (let index = 0; index < salt % 4; index += 1) {
          context.fillStyle =
            surface === "pavement"
              ? next() > 0.6
                ? "#79838d"
                : "#3a4149"
              : next() > 0.6
                ? "#525a66"
                : "#262c35";
          context.globalAlpha = 0.25 + next() * 0.3;
          context.beginPath();
          context.ellipse(
            center.x + (next() - 0.5) * hw * 1.6,
            center.y + (next() - 0.5) * hh * 1.6,
            1 + next() * 1.6,
            0.7 + next(),
            next() * Math.PI,
            0,
            Math.PI * 2,
          );
          context.fill();
        }
        if (surface === "pavement" && salt % 13 === 0) {
          context.strokeStyle = "rgba(20, 25, 33, 0.5)";
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(center.x - 6, center.y + (next() - 0.5) * 6);
          context.lineTo(center.x + 4, center.y + (next() - 0.5) * 8);
          context.stroke();
        }
      }
      context.globalAlpha = 1;
    }
  }

  /** Bajo el arbolado: tierra removida y hojarasca, para que el árbol no aparezca pegado al suelo. */
  for (const tree of plan.treeCells) {
    const center = local(tree);
    blob(context, center.x, center.y + 2, 17 * 1.7, 9, "rgba(38, 33, 24, 0.5)");
    for (let index = 0; index < 10; index += 1) {
      const angle = (index / 10) * Math.PI * 2 + next();
      const radius = 8 + next() * 9;
      context.fillStyle = index % 3 === 0 ? "#3d5a3f" : "#4a3f2b";
      context.globalAlpha = 0.25 + next() * 0.3;
      context.beginPath();
      context.ellipse(
        center.x + Math.cos(angle) * radius * 1.8,
        center.y + Math.sin(angle) * radius * 0.7,
        2 + next() * 2,
        1 + next(),
        angle,
        0,
        Math.PI * 2,
      );
      context.fill();
    }
    context.globalAlpha = 1;
  }

  /** Desgaste de uso: papelera, banco y rodera del acceso de obra. */
  for (const bin of plan.binCells) {
    const center = local(bin);
    blob(context, center.x, center.y + 3, 12 * 1.7, 6, "rgba(12, 16, 22, 0.35)");
  }
  for (const bench of plan.benchCells) {
    const center = local(bench);
    blob(context, center.x, center.y + 4, 16 * 1.7, 7, "rgba(44, 38, 28, 0.35)");
  }
  const access = plan.access;
  if (access) {
    context.strokeStyle = "rgba(20, 24, 30, 0.3)";
    context.lineWidth = 3;
    for (const offset of [-4, 4]) {
      const from = local({ x: access.from.x, y: access.from.y });
      const to = local({ x: access.to.x, y: access.to.y + 1 });
      context.beginPath();
      context.moveTo(from.x + offset, from.y);
      context.lineTo(to.x + offset, to.y);
      context.stroke();
    }
  }
}

/**
 * Paso de peatones del cruce. Va en su propia textura porque la calzada es un sprite de Blender por
 * encima del suelo horneado; una sola imagen se reutiliza en los cuatro cruces de la composición.
 */
export function paintCrossing(
  context: Context,
  layout: IsometricLayout,
  mask = 15,
  direction: VisualDirection = readVisualDirection(),
): void {
  const marking = direction === "material_maquette_candidate" ? MATERIAL_MARKING : MARKING;
  const origin = gridToScreen({ x: 0, y: 0 }, layout);
  const point = (gx: number, gy: number) => {
    const screen = gridToScreen({ x: gx, y: gy }, layout);
    return {
      x: screen.x - origin.x + context.canvas.width / 2,
      y: screen.y - origin.y + context.canvas.height / 2,
    };
  };
  context.fillStyle = marking;
  context.globalAlpha = 0.45;
  for (const { alongX, alongY } of crossingArms(mask)) {
    for (let step = 0; step < 4; step += 1) {
      const near = 0.62 + step * 0.2;
      const far = near + 0.1;
      /** `u` avanza por la calzada hacia la boca del cruce; `v` la cruza de bordillo a bordillo. */
      const corner = (u: number, v: number) =>
        point(alongX * u + alongY * v, alongY * u + alongX * v);
      const a = corner(near, -0.42);
      const b = corner(far, -0.42);
      const c = corner(far, 0.42);
      const d = corner(near, 0.42);
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.lineTo(c.x, c.y);
      context.lineTo(d.x, d.y);
      context.closePath();
      context.fill();
    }
  }
  /** El rombo central sólo aparece en una intersección plena: diferencia T de cruce sin recargar. */
  if (mask === 15) {
    const north = point(0, -0.18);
    const east = point(0.18, 0);
    const south = point(0, 0.18);
    const west = point(-0.18, 0);
    context.globalAlpha = 0.26;
    context.strokeStyle = marking;
    context.beginPath();
    context.moveTo(north.x, north.y);
    context.lineTo(east.x, east.y);
    context.lineTo(south.x, south.y);
    context.lineTo(west.x, west.y);
    context.closePath();
    context.stroke();
  }
  context.globalAlpha = 1;
}
