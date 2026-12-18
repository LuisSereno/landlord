import Phaser from "phaser";
import { CHARACTER_LIFT_LUT } from "./visual-scale";
import { readVisualMood } from "../visual-mood";
import {
  type AgentId,
  type BuildingAssetState,
  type BuildingAssetV2,
  type BuildingPhysicalOrientation,
  type ConstructionStage,
  type OrganizationVisualIdentityId,
  type RuntimeAssetManifestV2,
  type SceneryAssetV1,
  type ViewProjectionV3,
} from "@landlord/shared";
import { BLENDER_ASSETS, PROCEDURAL_ASSETS } from "../assets/runtime-assets";
import {
  resolveBuildingVariant,
  variantAsAsset,
  variantTextureKey,
  type BuildingVisualMood,
} from "../assets/building-variants";
import {
  DistrictTextureCache,
  VARIANT_CACHE_BUDGET_BYTES,
  decodedTextureBytes,
  type DistrictAssetMetrics,
} from "../assets/district-texture-cache";
import {
  deriveWorldIndicators,
  worldIndicatorsSignature,
  type PanelSection,
} from "../ui/world-indicators";
import { indexAssetStatus, type AssetStatusIndex } from "../ui/asset-status";
import { parcelOverlayColor as resolveOverlayColor } from "../ui/overlay-color";
import { STATUS_COLORS } from "../ui/overlay-catalog";
import type { UiIconName } from "../ui/icons";
import { constructionKindLabel } from "../ui/labels";
import { parcelMarkPlan, reconcileParcelMarks, type ParcelMarkEntry } from "./parcel-marks";
import { facadeMarkPlan, reconcileFacadeMarks, type FacadeMarkEntry } from "./building-marks";
import { GLYPH_TEXTURE_PX, glyphDataUri, glyphTextureKey, toneHex } from "./glyph-textures";
import type { StatusTone } from "../ui/overlay-catalog";
import { MAP_COLORS, type MapOverlay } from "../ui/overlay-catalog";
import {
  planPropertyGrounds,
  propertyGroundsCacheKey,
  type GroundDescriptor,
  type GroundFamily,
} from "./property-grounds";
import { constructionStageMassing, constructionVisualStage } from "./construction-stages";
import {
  crewAnimationSlot,
  crewSpriteObservations,
  type CrewSpriteObservation,
} from "./crew-presence";
import { planGround, type GroundPlan } from "../visual-slice/ground";
import {
  CROSSING_TEXTURE,
  paintCrossing,
  paintGround,
  paintGameplayGroundCached,
  type GroundBounds,
  type GroundPaintInput,
  type TerrainStage,
} from "../visual-slice/terrain-paint";
import type { SliceLot, VisualSliceLayout } from "../visual-slice/layout";
import { readVisualDirection, type VisualDirection } from "../visual-direction";
import {
  assetFor,
  actorDepthBesideFootprint,
  applyQaStateOverride,
  buildingAssetStateFor,
  buildingSpritePlan,
  depthForAsset,
  depthForFootprintCells,
  footprintCenter,
  footprintVisualCenter,
  framesPerDirection,
  originFromPivot,
  resolveBuildingVisual,
  selectBuildingTextureKey,
  spriteKeyFor,
  spriteScaleFor,
  spriteScaleForDomainFootprint,
} from "./building-sprites";
import { selectionStrokeWidth } from "./selection-stroke";
import { FACILITY_COURTYARD_SPECS } from "./facility-courtyards";
import { actorCharacterFor } from "./character-selection";
import { CharacterTextureCache, type CharacterAssetMetrics } from "./character-texture-cache";
import {
  gridToScreen,
  pickGridCell,
  REFERENCE_LAYOUT,
  type GridCell,
  type IsometricLayout,
  type ScreenPoint,
} from "./coordinates";
import {
  DEFAULT_SIGNAGE_LOCALE,
  reconcileBuildingSignage,
  resolveSignageLocale,
  type BuildingSignageEntry,
  type SignagePlanInput,
  type SignageSalience,
} from "./building-signage";
import { gridEdgeToScreenLine, parcelBoundaryEdges } from "./parcel-geometry";
import { nearestCandidateToCell } from "../ui/placement";
import {
  organizationBadgeWorldSize,
  organizationIdentityFor,
  visibleOrganizationBadge,
  type OrganizationBadgeAnchor,
} from "./organization-identity";
import {
  buildGameplayVisualModel,
  contextActorRenderCell,
  type GameplayAmbientActor,
  type GameplayContextActor,
  type GameplayParkedVehicle,
  type GameplayVisualModel,
} from "./gameplay-visual-adapter";
import {
  advanceAmbientClock,
  planAmbientRoutes,
  sampleAmbientRoute,
  type AmbientRoute,
} from "./ambient-motion";

const COLORS = MAP_COLORS;
/** V.d-7C · vocabulario de entorno: cada tipo de recinto se dibuja distinto, no sólo distinto color. */
const GROUND_COLORS: Record<string, number> = {
  garden: 0x69a86b,
  path: 0xb9c2cf,
  hedge: 0x3f6b4a,
  fence: 0x8a6f4e,
  tree: 0x4f8f5a,
  yard: 0x7f8fa6,
  hardstanding: 0x9aa4b2,
  "service-yard": 0x6b7280,
  "loading-area": 0xc9a227,
  pallets: 0xb07a3c,
  containers: 0x4a7ba7,
} as const;
/**
 * V.d-7C · coreografía de obra. Paleta Graphic Civic propia: tierra para la cimentación, crema de
 * muro para la estructura a medio hacer y andamio en línea fina. Nada de esto cambia el progreso
 * autoritativo: es lectura del progreso que ya existe.
 *
 * V.k.3 · las cuadrillas ya no están aquí: se leen como personas con el avatar horneado de obra,
 * así que los cuatro colores de anillo quedaron sin superficie que pintar.
 */
const CONSTRUCTION_COLORS = {
  excavation: 0x2f2621,
  pad: 0x8a6f4e,
  massing: 0xead7a1,
  scaffold: 0xc9b98a,
} as const;

const STRUCTURE_TEXTURE_KEY = "benchmark-structure-marker";
const AGENT_TEXTURE_KEY = "benchmark-agent-marker";
/**
 * Avisos de salud que viven en el marcador de agente (muerto gris, herido ámbar). Son también los
 * estados que conservan el marcador aunque el agente tenga sprite: ningún clip los representa.
 */
const AGENT_STATE_TINTS: Record<string, number> = { dead: 0x555555, injured: 0xe0a23b };
const TILE_TEXTURE_KEY = "district-ground-tiles";
const CROSSING_TEXTURE_KEY = "district-crossings";
const SLICE_SHADOW_TEXTURE_KEY = "slice-contact-shadow";
/** Las capas de terreno viven por debajo de cualquier objeto con depth isométrico. */
const TERRAIN_DEPTH = 100;
/** Marca de vial por encima de todos los tiles de calzada, por debajo del mobiliario. */
const ROAD_MARKING_DEPTH = TERRAIN_DEPTH + 250;
/**
 * Profundidad de las parcelas en obra. La cesión de suelo es una decisión de la simulación; el
 * contorno ámbar es presentación y sólo aparece en el Visual Slice.
 */
const CONSTRUCTION_SITE_DEPTH = TERRAIN_DEPTH + 300;
/**
 * V.d-7C · la colocación tiene capa propia, por encima del overlay de datos y del fantasma. No se
 * reutiliza `mapGraphics` (overlays/selección): así cancelar, confirmar, cambiar de distrito o apagar
 * la escena siempre limpian el modo sin tocar el resto del mapa.
 */
const PLACEMENT_GHOST_DEPTH = 20_450;
const PLACEMENT_DEPTH = 20_500;
const PLACEMENT_LABEL_DEPTH = 20_550;
/**
 * V.k.3 · la etiqueta de obra cuelga sobre los sprites: `depthForCell` llega a 126 693 en la retícula
 * de 64×64, así que el contenedor compartido con la colocación (20 550) quedaba enterrado por los
 * edificios del distrito.
 */
const CONSTRUCTION_LABEL_DEPTH = 1_000_000;
/**
 * Señalización runtime de edificios oficiales/industriales como PLACAS INTEGRADAS: cada arquetipo
 * declara un anclaje normalizado dentro de la caja visible de su sprite (`building-signage.ts`), y
 * la escena lo convierte a mundo con displayWidth/Height + origin, de modo que la placa acompaña al
 * sprite al moverse, escalarse o rotar. Escala con el edificio (no es un HUD de tamaño constante) y
 * desaparece por completo a zoom lejano. Estos valores son el único tuning visual y se centralizan.
 */
/** La placa se dibuja encima de su sprite; indicadores (1e6) y UI DOM quedan por encima. */
const SIGNAGE_DEPTH_BIAS = 1;
/**
 * Por debajo de este zoom la placa desaparece por completo. En la vista global (~0,85) las placas
 * siguen siendo legibles pero empiezan a competir entre sí, así que el corte se pone ahí y no en
 * 0,7: en zoom de juego normal siguen visibles.
 */
const SIGNAGE_MIN_ZOOM = 0.85;
/**
 * Desde este zoom se pinta toda la señalización elegible. Por debajo entra la densidad adaptativa:
 * sólo servicios públicos, el edificio seleccionado y el que está bajo el cursor. Es el zoom inicial
 * de juego, así que la vista normal no cambia; lo adaptativo actúa exactamente en la vista global.
 */
const SIGNAGE_DENSE_MIN_ZOOM = 1;
/** Tipografía base de la placa en px de mundo; el escala final sale del tamaño del edificio. */
const SIGNAGE_BASE_FONT_PX = 11;
/** Alto de sprite de referencia (px de mundo) para normalizar el escala de la placa. */
const SIGNAGE_NOMINAL_HEIGHT_PX = 182;
/** Legibilidad mínima en pantalla: la placa nunca baja de este tamaño aparente. */
const SIGNAGE_MIN_ONSCREEN_FONT_PX = 9;
const SIGNAGE_MAX_SCALE = 2;
/** Placa compacta: fondo oscuro semitransparente + borde fino cálido; sin poste, flecha ni sombra. */
const SIGNAGE_PLATE_BG = 0x10161f;
const SIGNAGE_PLATE_BG_ALPHA = 0.78;
const SIGNAGE_PLATE_BORDER = 0xd8b06a;
const SIGNAGE_PLATE_TEXT = "#f2ecdd";
const SIGNAGE_PAD_X = 5;
const SIGNAGE_PAD_Y = 3;
/**
 * Cartel industrial (`plateStyle === "banner"`): se alarga en horizontal y se apila en vertical,
 * como un letrero corporativo montado sobre la fachada de un volumen grande, no como una chapa.
 */
const SIGNAGE_PAD_X_BANNER = 16;
const SIGNAGE_PAD_Y_BANNER = 2;
/**
 * V.d-UX.S · estado del activo. Las placas de carga viven por debajo de los indicadores (1e6) y por
 * encima de los edificios, para que un aviso crítico nunca quede tapado por una carga pasiva.
 */
const PARCEL_MARK_DEPTH = 999_999;
/** Alineado con los rótulos: la placa de carga es señalética, no un aviso flotante. */
const PARCEL_MARK_MIN_ZOOM = 0.85;
const FACADE_MARK_DEPTH_BIAS = 2;
const FACADE_MARK_MIN_ZOOM = 1;
/** El edificio seleccionado merece ver su marca aunque el mapa esté lejos. */
const FACADE_MARK_SELECTED_MIN_ZOOM = 0.85;
/** Pulso sólo en lo crítico; el resto es estático para no llenar la ciudad de movimiento. */
const STATUS_PULSE_MS = 900;
/** Destello único al aparecer la mejora: una vez por montaje de escena, nunca persistido. */
const STATUS_SHINE_MS = 600;
const BADGE_GLYPH_PX = 13;
const PLATE_GLYPH_PX = 12;
const PARCEL_MARK_PAD_X = 5;
const PARCEL_MARK_PAD_Y = 3;
/**
 * Constante de deslizamiento de las cuadrillas. La proyección llega cada 2 ticks y el destino salta
 * de golpe; este tiempo de relajación es presentación pura y no añade simulación.
 */
const CREW_INTERPOLATION_MS = 120;
/** El fantasma es una promesa, no un edificio: semi-transparente y distinguible del terminado. */
const PLACEMENT_GHOST_ALPHA = 0.55;
/**
 * V.d-7C · lenguaje de colocación original: azul para el contexto catastral, verde cívico para las
 * candidatas legales, ámbar sólo para la seleccionada. Nunca verde/rojo como única señal (§53): la
 * marca numerada y el borde grueso también distinguen.
 */
const PLACEMENT_COLORS = {
  context: 0x6fa8dc,
  candidate: 0x4db6ac,
  recommended: 0x7ad1c4,
  selected: 0xf2c14e,
} as const;
/**
 * Los dos bundles entran por el mismo parser: el procedural ya es V2 y el de Blender sigue siendo V1,
 * que se convierte de forma explícita. Aquí no hay rama silenciosa por versión.
 */
const ASSETS = PROCEDURAL_ASSETS;
const ASSETS_BLENDER = BLENDER_ASSETS;
/** Azimut fijo de la cámara isométrica del juego. Un asset que no lo declare no se dibuja. */
const SCENE_AZIMUTH = 45;

/** Las piezas Kenney están modeladas a escala pequeña; el slice las lleva a presencia de calle. */
const SLICE_BUILDING_SCALE = 1.45;
const FPS_WINDOW_MS = 500;

export type IsometricSceneOptions = {
  /** Capa de presentación del Visual Slice; no altera la simulación. */
  visualSlice?: VisualSliceLayout;
  /** Personajes de la capa de presentación (`?characters=1`). */
  sliceCharacters?: boolean;
  /**
   * Capa del suelo hasta la que se hornea (evidence BEFORE/AFTER de WP4.15-V.b0). `full` es el
   * estado normal; los demás valores sirven para aislar qué aporta cada capa.
   */
  terrainStage?: TerrainStage | undefined;
  /** Cuadrícula de edición por celda. La captura de referencia del gate no debe parecer un editor. */
  showGrid?: boolean | undefined;
};

/**
 * Sprite de un miembro de cuadrilla. `target` es el destino publicado por la última proyección: el
 * sprite se desliza hacia él en `update()`, porque la proyección llega cada 2 ticks y el tramo
 * autoritativo dura 10.
 */
type CrewSpriteEntry = {
  image: Phaser.GameObjects.Image;
  /** Clave horneada ya aplicada: `setTexture` sólo cuando cambia, como en los demás pools. */
  key: string;
  target: ScreenPoint;
  cell: GridCell;
  depth: number;
};

/**
 * Placa de señalización integrada: un contenedor con el fondo/borde (Graphics) y el texto (Text),
 * anclado dentro de la caja del sprite y escalado con él. No interactivo: no intercepta el picking.
 */
type SignagePlaque = {
  container: Phaser.GameObjects.Container;
  plate: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  sprite: Phaser.GameObjects.Image;
  entry: BuildingSignageEntry;
};

/**
 * V.d-UX.S · placa de carga de parcela. Sin `Zone` interactiva: el hover se resuelve con hit-test
 * manual sobre `bounds` y el click atraviesa hasta el picking de suelo, que ya selecciona la
 * parcela. Una capa interactiva nueva aquí robaría clicks al edificio, a la colocación o al rótulo.
 */
type ParcelMark = {
  container: Phaser.GameObjects.Container;
  plate: Phaser.GameObjects.Graphics;
  glyph: Phaser.GameObjects.Image | null;
  entry: ParcelMarkEntry;
  bounds: { x: number; y: number; width: number; height: number };
};

/** V.d-UX.S · marca de mejora en fachada: mini-placa + glifo, no interactiva, depth del sprite + 2. */
type FacadeMark = {
  container: Phaser.GameObjects.Container;
  plate: Phaser.GameObjects.Graphics;
  glyph: Phaser.GameObjects.Image | null;
  sprite: Phaser.GameObjects.Image;
  entry: FacadeMarkEntry;
};

/** Identidad semántica recibida desde la UI; las celdas se resuelven contra la proyección actual. */
export type MapSelectionTarget =
  | { kind: "parcel"; parcelId: string }
  | { kind: "building"; buildingId: string }
  | { kind: "construction"; siteId: string }
  | { kind: "facility"; facilityId: string }
  | { kind: "public-space"; publicSpaceId: string }
  | {
      kind: "site-assembly";
      parcelIds: readonly string[];
      candidateParcelIds: readonly string[];
      purchasableParcelIds?: readonly string[];
    };

/**
 * V.d-7C · qué debe dibujar el modo de colocación. Son candidatas ya validadas por el motor: Phaser
 * no decide si una huella es legal, sólo la pinta y resuelve cuál está más cerca del puntero.
 */
export type MapPlacementTarget = {
  buildingType: string;
  parcelIds: readonly string[];
  candidates: readonly {
    id: string;
    footprintCells: readonly GridCell[];
    /** Solar reservado por la candidata; el volumen construido es `footprintCells`. */
    siteCells: readonly GridCell[];
    orientation: BuildingPhysicalOrientation;
    recommended: boolean;
  }[];
  selectedCandidateId: string | null;
};

type CandidateQaPlacement = {
  /** Clave única de la muestra, p. ej. `town_hall-candidata`. */
  name: string;
  /** URL servida por el preview: `/assets/runtime/…` (control) o `/qa-candidates/…` (candidata). */
  url: string;
  pivot: { x: number; y: number };
  footprint: { width: number; height: number };
  /** px/m del render Blender: la escala la resuelve la escena con SU layout, no el arnés. */
  pixelsPerMeter: number;
  cell: GridCell;
  /** Rótulo QA que se dibuja bajo el sprite: qué es y de dónde viene. */
  label: string;
  /** D-110: identidad estable de la organización; el PNG sigue siendo neutral. */
  organizationIdentityId?: OrganizationVisualIdentityId;
  /** Anclas proyectadas por el Composer para el overlay de color/forma. */
  organizationBadges?: readonly OrganizationBadgeAnchor[];
};

type CandidateQaBadge = {
  graphics: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Image;
  badge: OrganizationBadgeAnchor;
  identityId: OrganizationVisualIdentityId;
  baseSize: number;
};

type CandidateQaProbe = {
  name: string;
  textureKey: string;
  cell: GridCell;
  x: number;
  y: number;
  scale: number;
  label: string;
  visible: boolean;
  organizationIdentityId: OrganizationVisualIdentityId;
  organizationEmblem: "diamond" | "triangle";
  organizationBadgeCount: number;
};

type CameraTestApi = {
  groundPixelSha256(): Promise<string>;
  configure(camera: { zoom: number; scrollX: number; scrollY: number }): void;
  getCamera(): { zoom: number; scrollX: number; scrollY: number };
  getCellScreenPoint(cell: GridCell): ScreenPoint;
  getEntityScreenPoint(id: string): ScreenPoint | null;
  /** Sonda QA de señalización: rótulos vivos con su texto, posición de mundo y por qué se pintan. */
  listSignage(): Array<{
    id: string;
    text: string;
    x: number;
    y: number;
    visible: boolean;
    salience: SignageSalience;
    hovered: boolean;
  }>;
  getWorldPoint(point: ScreenPoint): ScreenPoint;
  getSelectedCell(): GridCell | null;
  centerOnCell(cell: GridCell): void;
  /** Inyecta una proyección (captura QA): atraviesa el mismo camino de render que la partida real. */
  injectProjection(projection: ViewProjectionV3): void;
  /**
   * Densidad adaptativa · fija la selección dirigida sin pasar por React, para poder medir la rama
   * "edificio seleccionado" sobre proyecciones sintéticas cuyas ids no existen en la economía.
   */
  setSelectionTarget(target: MapSelectionTarget | null): void;
  /** V.d-UX.S · sondas observacionales del estado del activo para la evidencia visual. */
  getProjection(): ViewProjectionV3 | null;
  /**
   * D-111.2 · WP08: censo de lo que el renderizador tiene pintado y del rectángulo del mundo que la
   * cámara está enseñando en este instante. La proyección dice qué existe en el dominio; esto dice qué
   * hay en el fotograma, que es lo que permite medir que una calle está poblada en vez de fotografiar
   * un solar vacío con la escena numéricamente coherente. Pura lectura: no crea, mueve ni destruye.
   */
  listScenery(): {
    worldView: { x: number; y: number; width: number; height: number };
    buildings: Array<{
      id: string;
      x: number;
      y: number;
      texture: string;
      scale: number;
      visible: boolean;
    }>;
    layers: Array<{
      layer: string;
      total: number;
      enCuadre: number;
      visibles: number;
      pintados: number;
      texturas: Record<string, number>;
    }>;
    terrain: {
      textureKey: string;
      baked: boolean;
      width: number;
      height: number;
      rebakes: number;
      stage: string;
    };
  };
  listIndicators(): Array<{
    key: string;
    kind: string;
    critical: boolean;
    glyph: string;
    tone: string;
    label: string;
    visible: boolean;
    screen: ScreenPoint;
  }>;
  /**
   * D-111.2 cierre FASE 3 · ruta QA para las candidatas del Building Composer. Sólo llega por
   * `__landlordCameraTest` desde el arnés: carga el PNG por URL, lo coloca en las celdas que pide el
   * arnés con el pivote y la escala que publica la metadata, y lo rotula como muestra de candidatos.
   * No sustituye ningún sprite del catálogo ni entra en la simulación: son imágenes QA sobre el mundo
   * real, y la sonda distingue lo que la partida generó de lo que se colocó para revisión.
   */
  placeCandidateQa(items: CandidateQaPlacement[]): void;
  listCandidateQa(): CandidateQaProbe[];
  /** FINAL-ASSET-QA 2.3 · variantes pedidas que NO cargaron: sin sustituciones silenciosas. */
  listCandidateQaErrors(): string[];
  /** Captura D-110: retira sólo las muestras QA, nunca sprites de la partida. */
  clearCandidateQa(): void;
  /** Reaplica el piso de legibilidad del emblema tras cambiar el zoom. */
  refreshCandidateQa(): void;
  /** Cambia sólo iluminación de presentación para que coincida con el mood horneado. */
  setVisualMood(mood: "day" | "night"): void;
  listParcelMarks(): Array<{
    id: string;
    parcelId: string;
    kind: string;
    tone: string;
    x: number;
    y: number;
    visible: boolean;
    screen: ScreenPoint;
  }>;
  listFacadeMarks(): Array<{
    id: string;
    buildingId: string;
    x: number;
    y: number;
    visible: boolean;
  }>;
  /** Tooltip compartido de badges y placas: prueba que «hover explica» sin leer píxeles. */
  getIndicatorTooltip(): { visible: boolean; text: string } | null;
};

declare global {
  interface Window {
    __landlordCameraTest?: CameraTestApi;
    __visualSliceReady?: boolean;
    __visualSliceObjects?: number;
    __visualSliceFps?: number;
    __visualSlicePerformance?: {
      currentFps: number;
      samples: number[];
      objectCount: number;
    };
    /** V.j.6 · métricas de carga/memoria de variantes por distrito (D-102). */
    __districtAssetStats?: () => DistrictAssetMetrics;
    __characterAssetStats?: () => CharacterAssetMetrics;
    /** V.j.8 · sólo evidencia QA: estado visual forzado para captura 9×3×4 (no gameplay). */
    __landlordQaState?: "complete" | "construction" | "damaged" | "burning";
    __landlordQaRefresh?: () => void;
    /**
     * V.d-7C · sonda observacional del modo de colocación (sólo con `?cameraTest=1`). Lee qué se
     * está mostrando; no selecciona candidatas, no muta el estado y no sustituye ningún click.
     */
    __landlordPlacementTest?: () => {
      candidates: number;
      selectedId: string | null;
      selectedOrientation: number | null;
      ghostVisible: boolean;
      ghostCenter: { x: number; y: number } | null;
      selectedFootprint: { x: number; y: number }[] | null;
      buildingType: string | null;
      parcelIds: string[];
    };
    /** Sonda de gameplay (WP4.15-V.c.1): objetos renderizados y rebakes de suelo. */
    __gameplayVisualStats?: () => {
      buildings: number;
      placementObjects: number;
      placementLabelPool: number;
      placementDraws: number;
      sceneChildren: number;
      decorations: number;
      roadCells: number;
      junctions: number;
      crossings: number;
      streetLights: number;
      trafficLights: number;
      benches: number;
      trashCans: number;
      parkedVehicles: number;
      movingVehicles: number;
      movingActors: number;
      ambientRunState: "paused" | "running";
      ambientElapsedMs: number;
      movingVehiclePositions: Array<{ id: string; x: number; y: number }>;
      movingActorPositions: Array<{ id: string; x: number; y: number }>;
      trees: number;
      /** V.k.3 · sprites de cuadrilla vivos en el pool (agentes asignados a una obra). */
      crewSprites: number;
      /** Rótulos de señalización vivos y cuántos están visibles con el zoom/viewport actual. */
      signage: number;
      signageVisible: number;
      indicators: number;
      assetsReady: boolean;
      spritePlanBuildings: number;
      parcelMarks: number;
      facadeMarks: number;
      glyphTextures: number;
      statusTweens: number;
      /** GameObjects reales del idioma de estado: contenedores de badge, placa y marca con sus hijos. */
      statusGameObjects: number;
      totalSprites: number;
      groundRebakes: number;
      groundBakeLastMs: number;
      groundBakeMaxMs: number;
      groundCacheHits: number;
    };
    __landlordQaVariantReady?: (type: string, mood: BuildingVisualMood) => boolean;
    __landlordQaVariantStatus?: (
      type: string,
      mood: BuildingVisualMood,
    ) => {
      found: boolean;
      key: string | null;
      textureExists: boolean;
      src: string | null;
    };
    __landlordQaCourtyardReady?: (type: string) => boolean;
    __landlordQaCourtyardStatus?: (type: string) => { expected: string[]; present: string[] };
  }
}

/** El catálogo del mapa vive en la UI para que la leyenda y el render compartan fuente. */
export type { MapOverlay } from "../ui/overlay-catalog";

export class IsometricSpikeScene extends Phaser.Scene {
  private readonly layout: IsometricLayout = REFERENCE_LAYOUT;
  private readonly sliceLayout: VisualSliceLayout | undefined;
  private readonly sliceCharacters: boolean;
  private readonly terrainStage: TerrainStage;
  private readonly showGrid: boolean;
  private visualDirection: VisualDirection = "graphic_civic";
  private readonly logFps: boolean;
  private groundPlan: GroundPlan | null = null;
  private readonly screenCenters: ScreenPoint[] = [];
  private mapGraphics?: Phaser.GameObjects.Graphics;
  private structureBlitter?: Phaser.GameObjects.Blitter;
  private agentBlitter?: Phaser.GameObjects.Blitter;
  private structureBobs: Phaser.GameObjects.Bob[] = [];
  private agentBobs: Phaser.GameObjects.Bob[] = [];
  private buildingSprites = new Map<string, Phaser.GameObjects.Image>();
  /**
   * Placas de señalización, indexadas con el mismo id estable que `buildingSprites`. Cada registro
   * guarda el contenedor (fondo+texto), el sprite de referencia y la entrada semántica ya localizada
   * para no regenerar la textura del label en cada sincronización (sólo cuando el texto cambia).
   */
  private buildingSignage = new Map<string, SignagePlaque>();
  private signageLocale: string = DEFAULT_SIGNAGE_LOCALE;
  /** Identificador de la placa bajo el cursor, para la densidad adaptativa de zoom lejano. */
  private hoveredSignageId: string | null = null;
  /**
   * D-111.2 cierre FASE 3 · muestras candidata QA colocadas por `placeCandidateQa`. Viv fuera del
   * catálogo: ninguna de estas texturas entra en el cache de variantes ni en el presupuesto D-101.
   */
  private candidateQaSamples = new Map<string, CandidateQaProbe>();
  private candidateQaObjects = new Map<
    string,
    { sprite: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text }
  >();
  private candidateQaBadges = new Map<string, CandidateQaBadge>();
  private candidateQaLoadErrors: string[] = [];
  private pendingVariantTextures = new Map<string, { bytes: number; districtId: string }>();
  private pendingCourtyardTextures = new Set<string>();
  private variantCache = new DistrictTextureCache(VARIANT_CACHE_BUDGET_BYTES);
  private sliceObjects: Phaser.GameObjects.GameObject[] = [];
  private assetsReady = false;
  /**
   * El registro de texturas es asíncrono y React puede destruir el motor con decodificaciones en
   * vuelo. Sin esta bandera, la continuación llama a `createCanvas` sobre un gestor que ya no tiene
   * `game` y Phaser lanza `Cannot read properties of null (reading 'renderer')`.
   */
  private sceneDestroyed = false;
  private debugText?: Phaser.GameObjects.Text;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | undefined;
  private selectedCell: GridCell | null = null;
  private selectionTarget: MapSelectionTarget | null = null;
  private placementTarget: MapPlacementTarget | null = null;
  private placementGraphics?: Phaser.GameObjects.Graphics;
  private constructionLabels?: Phaser.GameObjects.Container;
  /** Caché de entornos: sólo se recalcula cuando cambia la geometría autoritativa de la propiedad. */
  private groundsByProperty = new Map<string, GroundDescriptor[]>();
  private placementLabels?: Phaser.GameObjects.Container;
  private placementGhost?: Phaser.GameObjects.Image;
  private placementCandidateListener?: (candidateId: string) => void;
  /** Contador de repintados, para detectar redraws por frame en modo de colocación. */
  private placementDrawCount = 0;
  private projection: ViewProjectionV3 | null = null;
  private buildingVisualMood: BuildingVisualMood = readVisualMood();
  private overlay: MapOverlay = "none";
  private cellPickedListener?: (cell: GridCell) => void;
  private entityPickedListener?: (target: {
    kind: "building" | "construction";
    id: string;
  }) => void;
  /** Marca del handler de sprite para que el `pointerup` global no resuelva también el suelo. */
  private suppressGroundPick = false;
  private indicatorListener?: (target: {
    parcelId: string;
    buildingId?: string;
    section?: PanelSection;
  }) => void;
  private indicatorLayer?: Phaser.GameObjects.Container;
  private indicatorEntries: Array<{
    object: Phaser.GameObjects.Container;
    critical: boolean;
    key: string;
    kind: string;
    glyph: UiIconName;
    tone: StatusTone;
    label: string;
  }> = [];
  private indicatorTooltip?: Phaser.GameObjects.Text;
  private indicatorSignature = "";
  /** V.d-UX.S · placas de carga por parcela y marcas de mejora por edificio. */
  private parcelMarkLayer?: Phaser.GameObjects.Container;
  private parcelMarks = new Map<string, ParcelMark>();
  private parcelMarkSignature = "";
  private facadeMarks = new Map<string, FacadeMark>();
  private lastSpritePlan: readonly SignagePlanInput[] = [];
  private statusTweens: Phaser.Tweens.Tween[] = [];
  private glyphRequests = new Set<string>();
  private hoveredParcelMarkId: string | null = null;
  private statusIndex: AssetStatusIndex = indexAssetStatus(undefined);
  private statusIndexSource: NonNullable<ViewProjectionV3["economy"]> | undefined = undefined;
  private lastIndicatorZoom = 1;
  private dragStart: { x: number; y: number; scrollX: number; scrollY: number } | null = null;
  private fpsAccumulator = 0;
  private fpsFrames = 0;
  /** Modelo visual del gameplay derivado de la proyección; nulo en modo Visual Slice. */
  private gameplayVisual: GameplayVisualModel | null = null;
  private gameplayGroundKey: string | null = null;
  private groundRebakeCount = 0;
  private groundBakeLastMs = 0;
  private groundBakeMaxMs = 0;
  private groundCacheHits = 0;
  private buildingArchetypes = new Map<string, string>();
  private decorSprites: Phaser.GameObjects.Image[] = [];
  /** Decalcos de cruces derivados de la proyección; se reconstruyen sólo con la geometría vial. */
  private roadMarkingSprites: Phaser.GameObjects.Image[] = [];
  private streetFurnitureSprites = new Map<string, Phaser.GameObjects.Image>();
  private parkedVehicleSprites = new Map<string, Phaser.GameObjects.Image>();
  private movingVehicleSprites = new Map<string, Phaser.GameObjects.Image>();
  private ambientActorSprites = new Map<string, Phaser.GameObjects.Image>();
  private ambientRoutes: AmbientRoute[] = [];
  private ambientActorById = new Map<string, GameplayAmbientActor | GameplayContextActor>();
  private ambientRouteKey: string | null = null;
  private ambientElapsedMs = 0;
  private ambientRunState: "paused" | "running" = "paused";
  private ambientSpeed: 1 | 2 | 4 | 8 | 16 = 1;
  private publicSpaceFurnitureSprites = new Map<string, Phaser.GameObjects.Image>();
  private parcelDressingSprites = new Map<string, Phaser.GameObjects.Image>();
  private wildlifeSprites = new Map<string, Phaser.GameObjects.Image>();
  private parcelBoundarySprites = new Map<string, Phaser.GameObjects.Image>();
  private courtyardPropSprites = new Map<string, Phaser.GameObjects.Image>();
  /**
   * V.k.3 · pool propio de cuadrillas. Va aparte de `ambientActorSprites` porque esos son población
   * ambiental derivada del modelo visual (estable, keyed por id de scena) y éstos son agentes del
   * roster que se crean, mueven y despiden con la obra.
   */
  private crewSprites = new Map<AgentId, CrewSpriteEntry>();
  /** Lectura pura de la última proyección: también es la memoria de rumbo entre proyecciones. */
  private crewObservations = new Map<AgentId, CrewSpriteObservation>();
  private characterTextureCache: CharacterTextureCache | null = null;

  private isCharacterTextureInUse(key: string): boolean {
    for (const sprite of this.ambientActorSprites.values()) {
      if (sprite.texture.key === key) return true;
    }
    for (const entry of this.crewSprites.values()) {
      if (entry.image.texture.key === key) return true;
    }
    return false;
  }

  public constructor(options: IsometricSceneOptions = {}) {
    super({ key: "IsometricSpikeScene" });
    this.sliceLayout = options.visualSlice;
    this.sliceCharacters = options.sliceCharacters ?? false;
    this.terrainStage = options.terrainStage ?? "full";
    this.showGrid = options.showGrid ?? false;
    this.visualDirection = readVisualDirection();
    this.logFps = new URLSearchParams(window.location.search).get("fpsDebug") === "1";
  }

  public create(): void {
    this.buildScreenCenterCache();
    this.characterTextureCache = new CharacterTextureCache(
      this.textures,
      CHARACTER_LIFT_LUT,
      96 * 1024 * 1024,
      () => this.sceneDestroyed,
      (key) => this.isCharacterTextureInUse(key),
    );
    this.groundPlan = this.sliceLayout
      ? planGround(this.sliceLayout, this.layout.mapWidth, this.layout.mapHeight)
      : null;
    this.bakeGround();
    this.mapGraphics = this.add.graphics().setDepth(20_000);
    this.placementGraphics = this.add.graphics().setDepth(PLACEMENT_DEPTH);
    this.placementLabels = this.add.container(0, 0).setDepth(PLACEMENT_LABEL_DEPTH);
    this.constructionLabels = this.add.container(0, 0).setDepth(CONSTRUCTION_LABEL_DEPTH);
    this.createMarkerTexture(STRUCTURE_TEXTURE_KEY, 16, 16, "#d97757");
    this.createMarkerTexture(AGENT_TEXTURE_KEY, 4, 4, "#8fcae7");
    this.structureBlitter = this.add.blitter(0, 0, STRUCTURE_TEXTURE_KEY).setDepth(15_000);
    this.agentBlitter = this.add.blitter(0, 0, AGENT_TEXTURE_KEY).setDepth(15_000);
    this.drawOverlay();
    this.cameras.main.setZoom(1);
    /** La cámara debe poder panear y centrar el distrito completo en cualquier zoom. */
    this.cameras.main.setBounds(-4096, -4096, 16_384, 16_384);
    this.installCameraTestHook();
    window.__gameplayVisualStats = () => ({
      buildings: this.buildingSprites.size,
      decorations: this.decorSprites.length,
      roadCells: this.gameplayVisual?.roadVisuals.length ?? 0,
      junctions:
        this.gameplayVisual?.roadVisuals.filter(
          (road) => road.shape === "t_junction" || road.shape === "intersection",
        ).length ?? 0,
      crossings: this.gameplayVisual?.groundPlan.roadMarkings?.length ?? 0,
      streetLights:
        this.gameplayVisual?.streetFurniture.filter((entry) => entry.kind === "street_light")
          .length ?? 0,
      trafficLights:
        this.gameplayVisual?.streetFurniture.filter((entry) => entry.kind === "traffic_light")
          .length ?? 0,
      benches:
        this.gameplayVisual?.streetFurniture.filter((entry) => entry.kind === "bench").length ?? 0,
      trashCans:
        this.gameplayVisual?.streetFurniture.filter((entry) => entry.kind === "trash_can").length ??
        0,
      parkedVehicles: this.gameplayVisual?.parkedVehicles.length ?? 0,
      movingVehicles: this.movingVehicleSprites.size,
      movingActors: this.ambientRoutes.filter((route) => route.kind === "actor").length,
      ambientRunState: this.ambientRunState,
      ambientElapsedMs: this.ambientElapsedMs,
      movingVehiclePositions: [...this.movingVehicleSprites].map(([id, sprite]) => ({
        id,
        x: sprite.x,
        y: sprite.y,
      })),
      movingActorPositions: this.ambientRoutes
        .filter((route) => route.kind === "actor")
        .flatMap((route) => {
          const sprite = this.ambientActorSprites.get(route.id);
          return sprite ? [{ id: route.id, x: sprite.x, y: sprite.y }] : [];
        }),
      trees: this.decorSprites.length,
      placementObjects:
        (this.placementTarget ? 1 : 0) +
        (this.placementLabels?.list.filter((entry) => (entry as Phaser.GameObjects.Text).visible)
          .length ?? 0) +
        (this.placementGhost && this.placementGhost.visible ? 1 : 0),
      /** El pool de etiquetas está acotado por la página de candidatas, no por los ciclos. */
      placementLabelPool: this.placementLabels?.list.length ?? 0,
      placementDraws: this.placementDrawCount,
      sceneChildren: this.children.list.length,
      crewSprites: this.crewSprites.size,
      signage: this.buildingSignage.size,
      signageVisible: [...this.buildingSignage.values()].filter(
        (plaque) => plaque.container.visible,
      ).length,
      indicators: this.indicatorEntries.length,
      assetsReady: this.assetsReady,
      spritePlanBuildings: this.projection?.economy?.buildings.length ?? 0,
      parcelMarks: this.parcelMarks.size,
      facadeMarks: this.facadeMarks.size,
      glyphTextures: this.textures.list
        ? Object.keys(this.textures.list).filter((key) => key.startsWith("glyph:")).length
        : 0,
      statusTweens: this.statusTweens.length,
      statusGameObjects:
        this.indicatorEntries.reduce((sum, entry) => sum + 1 + entry.object.list.length, 0) +
        [...this.parcelMarks.values()].reduce(
          (sum, mark) => sum + 1 + mark.container.list.length,
          0,
        ) +
        [...this.facadeMarks.values()].reduce(
          (sum, mark) => sum + 1 + mark.container.list.length,
          0,
        ),
      totalSprites:
        this.buildingSprites.size +
        this.decorSprites.length +
        this.streetFurnitureSprites.size +
        this.parkedVehicleSprites.size +
        this.movingVehicleSprites.size +
        this.roadMarkingSprites.length +
        this.crewSprites.size +
        this.structureBobs.length +
        this.agentBobs.length,
      groundRebakes: this.groundRebakeCount,
      groundBakeLastMs: this.groundBakeLastMs,
      groundBakeMaxMs: this.groundBakeMaxMs,
      groundCacheHits: this.groundCacheHits,
    });
    window.__districtAssetStats = () => this.variantCache.metrics();
    window.__characterAssetStats = () =>
      this.characterTextureCache?.metrics() ?? {
        loadedBytesTotal: 0,
        loadedCount: 0,
        cacheBytes: 0,
        cacheCount: 0,
        evictedCount: 0,
        evictedBytes: 0,
        budgetBytes: 96 * 1024 * 1024,
      };
    window.__landlordQaRefresh = () => this.syncBuildingSprites();
    window.__landlordQaVariantReady = (type, mood) => {
      if (this.sceneDestroyed || !this.assetsReady || this.buildingVisualMood !== mood)
        return false;
      const economy = this.projection?.economy;
      const building = economy?.buildings.find(
        (entry) =>
          entry.type === type || this.buildingArchetypes.get(`building:${entry.id}`) === type,
      );
      if (building) {
        const archetype = this.buildingArchetypes.get(`building:${building.id}`) ?? building.type;
        const state = buildingAssetStateFor(building.state, building.condition);
        const key = variantTextureKey(archetype, state, building.orientation, null, mood);
        return (
          this.textures.exists(key) &&
          this.buildingSprites.get(`building:${building.id}`)?.texture.key === key
        );
      }
      const site = economy?.constructionSites.find(
        (entry) =>
          entry.buildingType === type || this.buildingArchetypes.get(`site:${entry.id}`) === type,
      );
      if (!site) return false;
      const archetype = this.buildingArchetypes.get(`site:${site.id}`) ?? site.buildingType;
      const stage = constructionVisualStage(site.progress, site.workRequired);
      const key = variantTextureKey(
        archetype,
        "construction",
        site.orientation,
        stage === "complete" ? null : stage,
        mood,
      );
      return (
        this.textures.exists(key) &&
        this.buildingSprites.get(`site:${site.id}`)?.texture.key === key
      );
    };
    window.__landlordQaVariantStatus = (type, mood) => {
      const variant = resolveBuildingVariant(type, "complete", 0, null, mood);
      const key = variant ? variantTextureKey(type, "complete", 0, null, mood) : null;
      return {
        found: Boolean(variant),
        key,
        textureExists: key ? this.textures.exists(key) : false,
        src: variant?.image.src ?? null,
      };
    };
    window.__landlordQaCourtyardStatus = (type) => {
      if (this.sceneDestroyed || !this.assetsReady) return { expected: [], present: [] };
      const building = this.projection?.economy?.buildings.find((entry) => entry.type === type);
      if (!building) return { expected: [], present: [] };
      const entries = this.gameplayVisual?.facilityCourtyards.filter(
        (entry) => entry.buildingId === building.id,
      );
      return {
        expected: entries?.map((entry) => entry.id) ?? [],
        present:
          entries
            ?.filter((entry) =>
              entry.kind === "prop"
                ? this.courtyardPropSprites.has(entry.id)
                : this.parkedVehicleSprites.has(entry.id),
            )
            .map((entry) => entry.id) ?? [],
      };
    };
    window.__landlordQaCourtyardReady = (type) => {
      const { expected, present } = window.__landlordQaCourtyardStatus?.(type) ?? {
        expected: [],
        present: [],
      };
      return expected.length > 0 && expected.length === present.length;
    };
    this.cursors = this.input.keyboard?.createCursorKeys();
    this.input.on("pointerdown", this.handlePointerDown, this);
    this.input.on("pointermove", this.handlePointerMove, this);
    this.input.on("pointerup", this.handlePointerUp, this);
    this.input.on("wheel", this.handleWheel, this);
    /**
     * `game.destroy()` no emite SHUTDOWN: los `Systems` avisan con DESTROY y luego quitan los
     * listeners. Es la señal de que las continuaciones asíncronas ya no tienen dónde escribir.
     */
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.sceneDestroyed = true;
      this.clearAmbientMotion();
      this.characterTextureCache?.destroy();
      /** V.d-UX.S · los pulsos y destellos son tweens externos al display list: hay que pararlos. */
      this.stopStatusTweens();
      this.parcelMarks.clear();
      this.facadeMarks.clear();
      this.glyphRequests.clear();
    });
    void this.registerBuildingTextures();
  }

  public override update(time: number, delta: number): void {
    this.fpsFrames += 1;
    this.fpsAccumulator += delta;
    if (this.fpsAccumulator >= FPS_WINDOW_MS) {
      const currentFps = Math.round((this.fpsFrames * 1000) / this.fpsAccumulator);
      window.__visualSliceFps = currentFps;
      if (!window.__visualSlicePerformance) {
        window.__visualSlicePerformance = {
          currentFps,
          samples: [],
          objectCount: this.sliceObjects.length,
        };
      } else {
        window.__visualSlicePerformance.currentFps = currentFps;
        window.__visualSlicePerformance.samples.push(currentFps);
      }
      if (this.logFps) {
        window.console.info(
          `[FPS] ${currentFps}, samples: ${window.__visualSlicePerformance.samples.length}`,
        );
      }
      this.fpsFrames = 0;
      this.fpsAccumulator = 0;
    }
    this.updateGameplayStreetLifeVisibility();
    this.animateAmbientMotion(delta);
    this.animateCrewSprites(time, delta);
    /**
     * V.d-UX · en zoom lejano se ocultan los avisos no críticos para no llenar la ciudad de
     * badges. Los críticos (incendio/colapso) siguen visibles siempre.
     */
    const zoom = this.cameras.main.zoom;
    if (Math.abs(zoom - this.lastIndicatorZoom) > 0.001) {
      this.lastIndicatorZoom = zoom;
      const showSecondary = zoom >= 0.7;
      for (const entry of this.indicatorEntries)
        entry.object.setVisible(entry.critical || showSecondary);
    }
    // Pan y zoom cambian el viewport cada frame: escala y visibilidad de las placas se reevalúan aquí.
    this.syncSignageFrame();
    this.syncStatusFrame();
    if (!this.cursors) return;
    const camera = this.cameras.main;
    const speed = 8 / camera.zoom;
    if (this.cursors.left?.isDown) camera.scrollX -= speed;
    if (this.cursors.right?.isDown) camera.scrollX += speed;
    if (this.cursors.up?.isDown) camera.scrollY -= speed;
    if (this.cursors.down?.isDown) camera.scrollY += speed;
  }

  public setProjection(projection: ViewProjectionV3): void {
    // React puede entregar el último efecto de proyección durante el desmontaje
    // del canvas (por ejemplo, al cambiar Día/Noche). Phaser ya ha liberado el
    // TextureManager en ese instante y la escena no debe volver a pintar.
    if (!this.sys?.isActive() || !this.textures) return;
    const districtChanged =
      this.projection !== null &&
      this.projection.observedDistrictId !== projection.observedDistrictId;
    if (districtChanged) {
      this.gameplayGroundKey = null;
      this.clearAmbientMotion();
    }
    this.projection = projection;
    if (!this.sliceLayout) this.syncGameplayVisual();
    this.syncBuildingSprites();
    /**
     * V.k.3 · las cuadrillas van antes que el blitter, que retira el marcador de quien ya tiene
     * sprite, y antes del repintado, porque la etiqueta de obra cuenta desde sus observaciones.
     */
    this.syncCrewSprites();
    this.updateBlitterPositions();
    this.drawOverlay();
    this.syncWorldIndicators();
    this.syncParcelMarks();
    if (districtChanged && this.placementTarget) this.setPlacement(null);
    else if (this.placementTarget) {
      /** El solar desapareció de la vista (o de la partida): el modo no puede quedar flotando. */
      const known = new Set<string>((projection.economy?.parcels ?? []).map((parcel) => parcel.id));
      if (this.placementTarget.parcelIds.some((id) => !known.has(id))) this.setPlacement(null);
    }
  }

  public setAmbientClock(runState: "paused" | "running", speed: 1 | 2 | 4 | 8 | 16): void {
    this.ambientRunState = runState;
    this.ambientSpeed = speed;
  }

  /** Cambia sólo la presentación; la proyección y el estado de simulación permanecen intactos. */
  public setVisualMood(mood: "day" | "night"): void {
    if (!this.sys.isActive()) return;
    const moodChanged = this.buildingVisualMood !== mood;
    this.buildingVisualMood = mood;
    const staleMoodKeys = this.variantCache.evictWhere(
      (entry) => !entry.key.includes(`blender-variant-${mood}-`),
    );
    for (const key of staleMoodKeys) this.textures.remove(key);
    this.cameras.main.setBackgroundColor(mood === "day" ? "#2b3542" : "#101827");
    this.repaintGround();
    if (moodChanged) this.syncBuildingSprites();
  }

  /** A/B de presentación: repinta suelo y marcas sin desmontar la cámara ni la escena. */
  public setVisualDirection(direction: VisualDirection): void {
    if (this.visualDirection === direction) return;
    this.visualDirection = direction;
    if (!this.sys?.isActive() || !this.textures) return;
    this.repaintGround();
    for (const sprite of this.roadMarkingSprites) sprite.destroy();
    this.roadMarkingSprites = [];
    for (let mask = 1; mask <= 15; mask += 1) {
      const key = `${CROSSING_TEXTURE_KEY}-${mask}`;
      if (this.textures.exists(key)) this.textures.remove(key);
    }
    this.renderGameplayRoadMarkings();
  }

  public setOverlay(overlay: MapOverlay): void {
    this.overlay = overlay;
    this.drawOverlay();
  }

  /** Selección dirigida desde la UI (notificaciones, fichas): sólo presentación. */
  public setSelectedCell(cell: GridCell | null): void {
    this.selectedCell = cell ? { ...cell } : null;
    this.selectionTarget = null;
    this.drawOverlay();
  }

  /** La selección UI es una entidad, no el anchor de una celda. */
  public setSelectionTarget(target: MapSelectionTarget | null): void {
    this.selectionTarget = target ? { ...target } : null;
    this.drawOverlay();
  }

  /**
   * V.d-7C · entrar/salir del modo de colocación. `null` limpia la capa y el fantasma: se llama al
   * confirmar, al cancelar, al cambiar de distrito y cuando la proyección deja de conocer el solar.
   */
  public setPlacement(target: MapPlacementTarget | null): void {
    this.placementTarget = target
      ? {
          buildingType: target.buildingType,
          parcelIds: [...target.parcelIds],
          candidates: target.candidates.map((candidate) => ({
            id: candidate.id,
            footprintCells: candidate.footprintCells.map((cell) => ({ ...cell })),
            siteCells: candidate.siteCells.map((cell) => ({ ...cell })),
            orientation: candidate.orientation,
            recommended: candidate.recommended,
          })),
          selectedCandidateId: target.selectedCandidateId,
        }
      : null;
    this.drawPlacement();
  }

  /** El puntero elige candidata; la decisión de qué es legal sigue en el motor. */
  public setPlacementCandidateListener(listener: (candidateId: string) => void): void {
    this.placementCandidateListener = listener;
  }

  /** Entity picking is semantic; React receives identity and Phaser keeps geometry local. */
  public setEntityPickedListener(
    listener: (target: { kind: "building" | "construction"; id: string }) => void,
  ): void {
    this.entityPickedListener = listener;
  }

  /** Centra la cámara en una celda; respeta `prefers-reduced-motion`. */
  public focusCell(cell: GridCell): void {
    const world = gridToScreen(cell, this.layout);
    const camera = this.cameras.main;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) camera.setScroll(world.x - camera.width / 2, world.y - camera.height / 2);
    else camera.pan(world.x, world.y, 260, Phaser.Math.Easing.Sine.InOut);
  }

  /** Click en un indicador de mundo: navega al target sin decidir nada por el jugador. */
  public setIndicatorListener(
    listener: (target: { parcelId: string; buildingId?: string; section?: PanelSection }) => void,
  ): void {
    this.indicatorListener = listener;
  }

  public setCellPickedListener(listener: (cell: GridCell) => void): void {
    this.cellPickedListener = listener;
  }

  private debugLabel(): string {
    const selected = this.selectedCell ? `${this.selectedCell.x},${this.selectedCell.y}` : "—";
    return `cell: ${selected} | zoom: ${this.cameras.main.zoom.toFixed(2)}`;
  }

  /**
   * Hornea el suelo del distrito una sola vez en una CanvasTexture con Canvas 2D. No se usa
   * Graphics: en Phaser 4 el horneado de Graphics (RenderTexture.draw / generateTexture) no resulta
   * fiable y el suelo ya desapareció de la escena una vez, dejando los edificios flotando.
   */
  private bakeGround(): void {
    const bounds = this.groundBounds();
    if (!this.textures.exists(TILE_TEXTURE_KEY)) {
      const texture = this.textures.createCanvas(TILE_TEXTURE_KEY, bounds.width, bounds.height);
      if (texture) {
        this.paintGroundInto(texture.context);
        texture.refresh();
      }
    }
    this.add.image(bounds.x, bounds.y, TILE_TEXTURE_KEY).setOrigin(0, 0).setDepth(0);
    /** Los decalcos viales son la capa 4: sólo aparecen en el horneado completo con calzadas. */
    if (this.groundPlan && this.terrainStage === "full" && this.groundPlan.crossings.length > 0) {
      this.drawCrossings();
    }
  }

  private paintGroundInto(context: CanvasRenderingContext2D): void {
    const startedAt = performance.now();
    const input: GroundPaintInput = {
      context,
      document: this.game.canvas.ownerDocument,
      layout: this.layout,
      bounds: this.groundBounds(),
      plan: this.groundPlan,
      stage: this.terrainStage,
      showGrid: this.showGrid,
      // El Visual Slice conserva sus aceras fixture; gameplay marca todo frente asphalt/no-asphalt.
      curbMode: this.sliceLayout ? "pavement" : "all_non_asphalt",
      visualDirection: this.visualDirection,
    };
    // Reuse only on a fresh gameplay scene. In-scene mood/geometry repaints retain their
    // existing Canvas behavior and cannot replace the reusable snapshot for a fresh mount.
    if (this.sliceLayout || !this.groundPlan || this.groundRebakeCount > 0) paintGround(input);
    else if (paintGameplayGroundCached(input) === "hit") this.groundCacheHits += 1;
    this.groundBakeLastMs = performance.now() - startedAt;
    this.groundBakeMaxMs = Math.max(this.groundBakeMaxMs, this.groundBakeLastMs);
  }

  /** Repinta la textura de suelo ya creada sin volver a instanciar la imagen del mapa. */
  private repaintGround(): void {
    // `Game.destroy()` invalida las texturas antes de que React haya terminado
    // de limpiar sus efectos. El repintado es sólo presentación, así que ese
    // último ciclo se descarta con seguridad.
    if (!this.sys?.isActive() || !this.textures) return;
    const existing = this.textures.exists(TILE_TEXTURE_KEY)
      ? (this.textures.get(TILE_TEXTURE_KEY) as Phaser.Textures.CanvasTexture)
      : undefined;
    if (existing?.context) {
      this.paintGroundInto(existing.context);
      existing.refresh();
      return;
    }
    this.bakeGround();
  }

  /**
   * Reconstruye el modelo visual del gameplay desde la proyección. Sólo repinta el suelo y las
   * decoraciones cuando cambia la clave de geometría, no cuando cambian caja, renta, condición o tick.
   */
  private syncGameplayVisual(): void {
    const projection = this.projection;
    if (!projection) return;
    const model = buildGameplayVisualModel(projection);
    if (model.geometryKey === this.gameplayGroundKey) return;
    this.clearAmbientMotion();
    this.gameplayGroundKey = model.geometryKey;
    this.gameplayVisual = model;
    this.groundPlan = model.groundPlan;
    this.buildingArchetypes = new Map(model.buildings.map((entry) => [entry.id, entry.archetype]));
    this.repaintGround();
    this.groundRebakeCount += 1;
    this.renderGameplayRoadMarkings();
    if (this.assetsReady) this.renderGameplayStreetLife();
  }

  /** Coloca la decoración sin carretera (árboles) derivada del modelo visual de gameplay. */
  private renderGameplayDecorations(): void {
    for (const sprite of this.decorSprites) sprite.destroy();
    this.decorSprites = [];
    const model = this.gameplayVisual;
    if (!model || !this.assetsReady) return;
    const assets = ASSETS_BLENDER.props ?? {};
    for (const decoration of model.decorations) {
      const asset = assets[decoration.asset];
      if (!asset) continue;
      const key = `blender-sprite-${decoration.asset}`;
      if (!this.textures.exists(key)) continue;
      const frame = this.sceneryFrame(asset, undefined);
      const center = gridToScreen(footprintCenter(decoration.cell, asset.footprint), this.layout);
      const image = this.add
        .image(center.x, center.y, key)
        .setOrigin(frame.pivot.x, frame.pivot.y)
        .setScale(spriteScaleFor(asset, this.layout.tileWidth) * decoration.scale)
        .setDepth(depthForAsset(decoration.cell, asset.footprint));
      image.setVisible(this.isInViewport(center.x, center.y, this.cameras.main.worldView, 96));
      this.decorSprites.push(image);
    }
  }

  private renderGameplayStreetLife(): void {
    this.renderGameplayDecorations();
    const model = this.gameplayVisual;
    if (!model || !this.assetsReady) return;
    if (this.ambientRouteKey !== model.geometryKey) {
      this.ambientRoutes = planAmbientRoutes(model, this.projection?.publicSpaces ?? []);
      this.ambientActorById = new Map(
        [...model.ambientActors, ...model.contextActors].map((actor) => [actor.id, actor]),
      );
      this.ambientRouteKey = model.geometryKey;
    }
    const movingRoadCells = new Set(
      this.ambientRoutes
        .filter((route) => route.kind === "vehicle")
        .flatMap((route) => route.cells.map((cell) => `${cell.x}:${cell.y}`)),
    );
    const props = ASSETS_BLENDER.props ?? {};
    const seenFurniture = new Set<string>();
    for (const furniture of model.streetFurniture) {
      const asset = props[furniture.asset];
      if (!asset) continue;
      const frame = this.sceneryFrame(asset, furniture.azimuth);
      const center = gridToScreen(furniture.cell, this.layout);
      const offset = furniture.curbEdge
        ? this.screenOffsetTowardRoad(furniture.curbEdge, 0.28)
        : { x: 0, y: 0 };
      const key = `blender-sprite-${furniture.asset}${frame.keySuffix}`;
      if (!this.textures.exists(key)) continue;
      const image =
        this.streetFurnitureSprites.get(furniture.id) ??
        this.add.image(center.x + offset.x, center.y + offset.y, key);
      this.streetFurnitureSprites.set(furniture.id, image);
      image
        .setTexture(key)
        .setPosition(center.x + offset.x, center.y + offset.y)
        .setOrigin(frame.pivot.x, frame.pivot.y)
        .setScale(spriteScaleFor(frame, this.layout.tileWidth) * furniture.scale)
        .setDepth(depthForAsset(furniture.cell, asset.footprint));
      image.setVisible(this.isInViewport(image.x, image.y, this.cameras.main.worldView, 96));
      seenFurniture.add(furniture.id);
    }
    for (const [id, sprite] of this.streetFurnitureSprites) {
      if (seenFurniture.has(id)) continue;
      sprite.destroy();
      this.streetFurnitureSprites.delete(id);
    }
    const seenPublicSpaceFurniture = new Set<string>();
    for (const furniture of model.publicSpaceFurniture ?? []) {
      const asset = props[furniture.asset];
      if (!asset) continue;
      const frame = this.sceneryFrame(asset, furniture.azimuth);
      const center = gridToScreen(furniture.cell, this.layout);
      const key = `blender-sprite-${furniture.asset}${frame.keySuffix}`;
      if (!this.textures.exists(key)) continue;
      const image =
        this.publicSpaceFurnitureSprites.get(furniture.id) ??
        this.add.image(center.x, center.y, key);
      this.publicSpaceFurnitureSprites.set(furniture.id, image);
      image
        .setTexture(key)
        .setPosition(center.x, center.y)
        .setOrigin(frame.pivot.x, frame.pivot.y)
        .setScale(spriteScaleFor(frame, this.layout.tileWidth) * furniture.scale)
        .setDepth(depthForAsset(furniture.cell, asset.footprint));
      image.setVisible(this.isInViewport(image.x, image.y, this.cameras.main.worldView, 96));
      seenPublicSpaceFurniture.add(furniture.id);
    }
    for (const [id, sprite] of this.publicSpaceFurnitureSprites) {
      if (seenPublicSpaceFurniture.has(id)) continue;
      sprite.destroy();
      this.publicSpaceFurnitureSprites.delete(id);
    }
    const seenParcelDressing = new Set<string>();
    for (const dressing of model.parcelDressing ?? []) {
      const asset = props[dressing.asset];
      if (!asset) continue;
      const frame = this.sceneryFrame(asset, 45);
      const center = gridToScreen(dressing.cell, this.layout);
      const key = `blender-sprite-${dressing.asset}${frame.keySuffix}`;
      if (!this.textures.exists(key)) continue;
      const image =
        this.parcelDressingSprites.get(dressing.id) ?? this.add.image(center.x, center.y, key);
      this.parcelDressingSprites.set(dressing.id, image);
      image
        .setTexture(key)
        .setPosition(center.x, center.y)
        .setOrigin(frame.pivot.x, frame.pivot.y)
        .setScale(spriteScaleFor(frame, this.layout.tileWidth) * dressing.scale)
        .setDepth(depthForAsset(dressing.cell, asset.footprint));
      image.setVisible(this.isInViewport(image.x, image.y, this.cameras.main.worldView, 96));
      seenParcelDressing.add(dressing.id);
    }
    for (const [id, sprite] of this.parcelDressingSprites) {
      if (seenParcelDressing.has(id)) continue;
      sprite.destroy();
      this.parcelDressingSprites.delete(id);
    }
    const renderPropLayer = (
      entries: readonly {
        id: string;
        asset: string;
        cell: GridCell;
        side?: "n" | "e" | "s" | "w";
        azimuth: 45 | 135 | 225 | 315;
        scale: number;
      }[],
      sprites: Map<string, Phaser.GameObjects.Image>,
    ) => {
      const seen = new Set<string>();
      for (const entry of entries) {
        const asset = props[entry.asset];
        if (!asset) continue;
        const frame = this.sceneryFrame(asset, entry.azimuth);
        const key = `blender-sprite-${entry.asset}${frame.keySuffix}`;
        if (!this.textures.exists(key)) {
          if (sprites === this.courtyardPropSprites && !this.pendingCourtyardTextures.has(key)) {
            this.pendingCourtyardTextures.add(key);
            const source = asset.orientations?.[String(entry.azimuth)]?.image ?? asset.image;
            void this.registerImageTexture(key, source.src, source.width, source.height).then(
              () => {
                this.pendingCourtyardTextures.delete(key);
                if (!this.sceneDestroyed && this.textures.exists(key))
                  this.renderGameplayStreetLife();
              },
            );
          }
          continue;
        }
        const center = gridToScreen(entry.cell, this.layout);
        const edgeOffset = entry.side
          ? {
              n: { x: this.layout.tileWidth / 4, y: -this.layout.tileHeight / 4 },
              e: { x: this.layout.tileWidth / 4, y: this.layout.tileHeight / 4 },
              s: { x: -this.layout.tileWidth / 4, y: this.layout.tileHeight / 4 },
              w: { x: -this.layout.tileWidth / 4, y: -this.layout.tileHeight / 4 },
            }[entry.side]
          : { x: 0, y: 0 };
        const image =
          sprites.get(entry.id) ??
          this.add.image(center.x + edgeOffset.x, center.y + edgeOffset.y, key);
        sprites.set(entry.id, image);
        image
          .setTexture(key)
          .setPosition(center.x + edgeOffset.x, center.y + edgeOffset.y)
          .setOrigin(frame.pivot.x, frame.pivot.y)
          .setScale(spriteScaleFor(frame, this.layout.tileWidth) * entry.scale)
          .setDepth(depthForAsset(entry.cell, asset.footprint))
          .setVisible(this.isInViewport(center.x, center.y, this.cameras.main.worldView, 96));
        seen.add(entry.id);
      }
      for (const [id, sprite] of sprites) {
        if (seen.has(id)) continue;
        sprite.destroy();
        sprites.delete(id);
      }
    };
    renderPropLayer(model.parcelBoundaries ?? [], this.parcelBoundarySprites);
    renderPropLayer(model.ambientWildlife ?? [], this.wildlifeSprites);
    const courtyardElements = model.facilityCourtyards ?? [];
    renderPropLayer(
      courtyardElements.filter((entry) => entry.kind === "prop"),
      this.courtyardPropSprites,
    );
    const vehicles = ASSETS_BLENDER.vehicles ?? {};
    const seenVehicles = new Set<string>();
    const courtyardVehicles = courtyardElements
      .filter((entry) => entry.kind === "vehicle")
      .map((entry) => ({
        id: entry.id,
        buildingId: entry.buildingId,
        asset: entry.asset as GameplayParkedVehicle["asset"],
        roadCell: entry.cell,
        cells: entry.cells as readonly GridCell[] | undefined,
        side: "n" as const,
        azimuth: entry.azimuth,
        lateralOffset: 0,
        longitudinalOffset: 0,
        scale: entry.scale,
      }));
    const streetVehicles: Array<
      GameplayParkedVehicle & { cells?: readonly GridCell[]; buildingId?: string }
    > = [
      ...model.parkedVehicles.filter(
        (vehicle) => !movingRoadCells.has(`${vehicle.roadCell.x}:${vehicle.roadCell.y}`),
      ),
      ...(model.contextVehicles ?? []),
    ];
    for (const vehicle of [...streetVehicles, ...courtyardVehicles]) {
      const asset = vehicles[vehicle.asset];
      if (!asset) continue;
      const frame = this.sceneryFrame(asset, vehicle.azimuth);
      const key = `blender-sprite-${vehicle.asset}${frame.keySuffix}`;
      if (!this.textures.exists(key)) continue;
      /**
       * El vehículo de patio se ancla y ordena por sus dos celdas reservadas: con la huella 1×2
       * del asset el sprite caería mitad sobre la fachada y quedaría enterrado bajo el edificio,
       * que se pinta después por mayor profundidad.
       */
      const reservedCells = vehicle.cells;
      const center = gridToScreen(
        reservedCells
          ? footprintVisualCenter(reservedCells)
          : footprintCenter(vehicle.roadCell, asset.footprint),
        this.layout,
      );
      const streetOffset = this.screenOffsetForVehicle(vehicle);
      const offset =
        reservedCells && vehicle.asset === "veh_firetruck"
          ? {
              x: streetOffset.x + this.layout.tileWidth * 0.55,
              y: streetOffset.y + this.layout.tileHeight * 0.4,
            }
          : streetOffset;
      const image =
        this.parkedVehicleSprites.get(vehicle.id) ??
        this.add.image(center.x + offset.x, center.y + offset.y, key);
      this.parkedVehicleSprites.set(vehicle.id, image);
      image
        .setTexture(key)
        .setPosition(center.x + offset.x, center.y + offset.y)
        .setOrigin(frame.pivot.x, frame.pivot.y)
        .setScale(spriteScaleFor(frame, this.layout.tileWidth) * vehicle.scale)
        .setDepth(
          reservedCells
            ? vehicle.asset === "veh_firetruck"
              ? Math.max(
                  depthForFootprintCells(reservedCells),
                  depthForFootprintCells(
                    this.projection?.economy?.buildings.find(
                      (building) => building.id === vehicle.buildingId,
                    )?.footprintCells ?? reservedCells,
                  ),
                ) + 2
              : depthForFootprintCells(reservedCells)
            : depthForAsset(vehicle.roadCell, asset.footprint),
        );
      image.setVisible(this.isInViewport(image.x, image.y, this.cameras.main.worldView, 128));
      seenVehicles.add(vehicle.id);
    }
    for (const [id, sprite] of this.parkedVehicleSprites) {
      if (seenVehicles.has(id)) continue;
      sprite.destroy();
      this.parkedVehicleSprites.delete(id);
    }
    // V.h.7/V.h.11: actores ambientales + profesionales contextuales (avatares Rocketbox horneados).
    const seenActors = new Set<string>();
    for (const actor of [...(model.ambientActors ?? []), ...(model.contextActors ?? [])]) {
      const character = actorCharacterFor(
        ASSETS_BLENDER,
        actor.character,
        actor.id,
        "actorClass" in actor && typeof actor.actorClass === "string"
          ? actor.actorClass
          : undefined,
      );
      const asset = ASSETS_BLENDER.characters[character];
      if (!asset || !this.characterTextureCache) continue;
      const perDirection = framesPerDirection(asset, actor.animation);
      const slot = actor.slot % perDirection;
      const frame = this.characterTextureCache.getFrame(
        character,
        actor.animation,
        actor.direction,
        slot,
      );
      if (!frame) {
        void this.characterTextureCache
          .ensure(ASSETS_BLENDER, character, actor.animation, actor.direction)
          .catch(() => undefined);
        seenActors.add(actor.id);
        continue;
      }
      const renderCell =
        "curbEdge" in actor && "lateralOffset" in actor
          ? contextActorRenderCell(actor as GameplayContextActor)
          : actor.cell;
      const center = gridToScreen(renderCell, this.layout);
      const image =
        this.ambientActorSprites.get(actor.id) ?? this.add.image(center.x, center.y, frame.key);
      this.ambientActorSprites.set(actor.id, image);
      image
        .setTexture(frame.key)
        .setPosition(center.x, center.y)
        .setOrigin(frame.calibration.originX, frame.calibration.originY)
        .setScale(frame.calibration.scale)
        .setDepth(depthForAsset(renderCell, { width: 1, height: 1 }));
      image.setVisible(this.isInViewport(image.x, image.y, this.cameras.main.worldView, 96));
      seenActors.add(actor.id);
    }
    for (const [id, sprite] of this.ambientActorSprites) {
      if (seenActors.has(id)) continue;
      sprite.destroy();
      this.ambientActorSprites.delete(id);
    }
  }

  private clearAmbientMotion(): void {
    for (const sprite of this.movingVehicleSprites.values()) sprite.destroy();
    this.movingVehicleSprites.clear();
    this.ambientRoutes = [];
    this.ambientActorById.clear();
    this.ambientRouteKey = null;
    this.ambientElapsedMs = 0;
  }

  private animateAmbientMotion(delta: number): void {
    if (this.sliceLayout || !this.assetsReady || this.ambientRoutes.length === 0) return;
    this.ambientElapsedMs = advanceAmbientClock(
      this.ambientElapsedMs,
      delta,
      this.ambientRunState,
      this.ambientSpeed,
    );
    const view = this.cameras.main.worldView;
    for (const route of this.ambientRoutes) {
      const pose = sampleAmbientRoute(route, this.ambientElapsedMs);
      if (route.kind === "vehicle") {
        const asset = ASSETS_BLENDER.vehicles?.[route.asset];
        if (!asset) continue;
        const dx = pose.to.x - pose.from.x;
        const dy = pose.to.y - pose.from.y;
        const azimuth = dx > 0 ? 135 : dx < 0 ? 315 : dy > 0 ? 225 : 45;
        const frame = this.sceneryFrame(asset, azimuth);
        const texture = `blender-sprite-${route.asset}${frame.keySuffix}`;
        if (!this.textures.exists(texture)) continue;
        const center = gridToScreen(footprintCenter(pose.cell, asset.footprint), this.layout);
        const image =
          this.movingVehicleSprites.get(route.id) ?? this.add.image(center.x, center.y, texture);
        this.movingVehicleSprites.set(route.id, image);
        image
          .setTexture(texture)
          .setPosition(center.x, center.y)
          .setOrigin(frame.pivot.x, frame.pivot.y)
          .setScale(spriteScaleFor(frame, this.layout.tileWidth) * 0.88)
          .setDepth(depthForAsset(pose.cell, asset.footprint))
          .setVisible(this.isInViewport(center.x, center.y, view, 128));
        continue;
      }
      const actor = this.ambientActorById.get(route.id);
      if (!actor || !this.characterTextureCache) continue;
      const character = actorCharacterFor(
        ASSETS_BLENDER,
        actor.character,
        actor.id,
        "actorClass" in actor && typeof actor.actorClass === "string"
          ? actor.actorClass
          : undefined,
      );
      const asset = ASSETS_BLENDER.characters[character];
      if (!asset) continue;
      const direction =
        pose.to.x > pose.from.x ? 1 : pose.to.x < pose.from.x ? 3 : pose.to.y > pose.from.y ? 0 : 2;
      const animation = pose.moving ? "walk" : "idle";
      const clip = asset.animations[animation];
      const slot = crewAnimationSlot(
        this.ambientElapsedMs,
        clip.frameDurationMs,
        framesPerDirection(asset, animation),
      );
      const frame = this.characterTextureCache.getFrame(character, animation, direction, slot);
      if (!frame) {
        void this.characterTextureCache
          .ensure(ASSETS_BLENDER, character, animation, direction)
          .catch(() => undefined);
        continue;
      }
      const center = gridToScreen(pose.cell, this.layout);
      const image =
        this.ambientActorSprites.get(route.id) ?? this.add.image(center.x, center.y, frame.key);
      this.ambientActorSprites.set(route.id, image);
      image
        .setTexture(frame.key)
        .setPosition(center.x, center.y)
        .setOrigin(frame.calibration.originX, frame.calibration.originY)
        .setScale(frame.calibration.scale)
        .setDepth(depthForAsset(pose.cell, { width: 1, height: 1 }))
        .setVisible(this.isInViewport(center.x, center.y, view, 96));
    }
  }

  private screenOffsetTowardRoad(edge: "n" | "e" | "s" | "w", cells: number): ScreenPoint {
    const delta =
      edge === "n"
        ? { x: 0, y: cells }
        : edge === "e"
          ? { x: -cells, y: 0 }
          : edge === "s"
            ? { x: 0, y: -cells }
            : { x: cells, y: 0 };
    const origin = gridToScreen({ x: 0, y: 0 }, this.layout);
    const target = gridToScreen(delta, this.layout);
    return { x: target.x - origin.x, y: target.y - origin.y };
  }

  private screenOffsetForVehicle(vehicle: GameplayParkedVehicle): ScreenPoint {
    const lateral =
      vehicle.side === "n"
        ? { x: 0, y: -vehicle.lateralOffset }
        : vehicle.side === "e"
          ? { x: vehicle.lateralOffset, y: 0 }
          : vehicle.side === "s"
            ? { x: 0, y: vehicle.lateralOffset }
            : { x: -vehicle.lateralOffset, y: 0 };
    const longitudinal =
      vehicle.azimuth === 45
        ? { x: 0, y: vehicle.longitudinalOffset }
        : { x: vehicle.longitudinalOffset, y: 0 };
    const origin = gridToScreen({ x: 0, y: 0 }, this.layout);
    const target = gridToScreen(
      { x: lateral.x + longitudinal.x, y: lateral.y + longitudinal.y },
      this.layout,
    );
    return { x: target.x - origin.x, y: target.y - origin.y };
  }

  private updateGameplayStreetLifeVisibility(): void {
    if (this.sliceLayout) return;
    const view = this.cameras.main.worldView;
    for (const sprite of [
      ...this.decorSprites,
      ...this.streetFurnitureSprites.values(),
      ...this.publicSpaceFurnitureSprites.values(),
      ...this.parcelDressingSprites.values(),
      ...this.parcelBoundarySprites.values(),
      ...this.wildlifeSprites.values(),
      ...this.courtyardPropSprites.values(),
      ...this.ambientActorSprites.values(),
    ]) {
      sprite.setVisible(this.isInViewport(sprite.x, sprite.y, view, 96));
    }
    for (const sprite of this.parkedVehicleSprites.values()) {
      sprite.setVisible(this.isInViewport(sprite.x, sprite.y, view, 128));
    }
    for (const sprite of this.movingVehicleSprites.values()) {
      sprite.setVisible(this.isInViewport(sprite.x, sprite.y, view, 128));
    }
    for (const entry of this.crewSprites.values()) {
      entry.image.setVisible(this.isInViewport(entry.image.x, entry.image.y, view, 96));
    }
  }

  /**
   * V.k.3 · reconcile del pool de cuadrillas. La lectura la hace `crewSpriteObservations`, la misma
   * fuente de la que sale la etiqueta de obra; aquí sólo se crean, reubican y destruyen imágenes.
   * Un sprite por agente: una cuadrilla de tres es gente distinta andando a la vez, no un círculo.
   */
  private syncCrewSprites(): void {
    const projection = this.projection;
    if (!projection?.economy || this.sliceLayout) {
      this.clearCrewSprites();
      return;
    }
    this.crewObservations = crewSpriteObservations(
      projection,
      this.crewObservations,
      ASSETS_BLENDER,
    );
    if (!this.assetsReady) return;
    for (const [agentId, entry] of this.crewSprites) {
      if (this.crewObservations.has(agentId)) continue;
      entry.image.destroy();
      this.crewSprites.delete(agentId);
    }
    for (const observation of this.crewObservations.values()) {
      const position = gridToScreen(observation.renderCell, this.layout);
      const target = {
        x: position.x + observation.renderOffset.x,
        y: position.y + observation.renderOffset.y,
      };
      const depth = this.depthForOperationalAgent(observation.renderCell);
      const existing = this.crewSprites.get(observation.agentId);
      if (existing) {
        existing.target = target;
        existing.cell = observation.renderCell;
        existing.depth = depth;
        continue;
      }
      const asset = ASSETS_BLENDER.characters[observation.character];
      const clip = asset?.animations[observation.animation];
      if (!asset || !clip || !this.characterTextureCache) continue;
      const perDirection = framesPerDirection(asset, observation.animation);
      const slot = crewAnimationSlot(this.time.now, clip.frameDurationMs, perDirection);
      const frame = this.characterTextureCache.getFrame(
        observation.character,
        observation.animation,
        observation.direction,
        slot,
      );
      if (!frame) {
        void this.characterTextureCache
          .ensure(
            ASSETS_BLENDER,
            observation.character,
            observation.animation,
            observation.direction,
          )
          .catch(() => undefined);
        continue;
      }
      const image = this.add
        .image(target.x, target.y, frame.key)
        .setOrigin(frame.calibration.originX, frame.calibration.originY)
        .setScale(frame.calibration.scale)
        .setDepth(depth);
      image.setVisible(this.isInViewport(target.x, target.y, this.cameras.main.worldView, 96));
      this.crewSprites.set(observation.agentId, {
        image,
        key: frame.key,
        target,
        cell: observation.renderCell,
        depth,
      });
    }
  }

  private depthForOperationalAgent(cell: GridCell): number {
    let depth = depthForAsset(cell, { width: 1, height: 1 });
    const economy = this.projection?.economy;
    if (!economy) return depth;
    for (const building of economy.buildings) {
      if (!this.buildingSprites.has(`building:${building.id}`)) continue;
      depth = Math.max(depth, actorDepthBesideFootprint(cell, building.footprintCells) ?? depth);
    }
    for (const site of economy.constructionSites) {
      if (!this.buildingSprites.has(`site:${site.id}`)) continue;
      depth = Math.max(depth, actorDepthBesideFootprint(cell, site.footprintCells) ?? depth);
    }
    return depth;
  }

  /** Cambiar de distrito, apagar la economía o salir del modo gameplay deja el pool vacío. */
  private clearCrewSprites(): void {
    for (const entry of this.crewSprites.values()) entry.image.destroy();
    this.crewSprites.clear();
    this.crewObservations.clear();
  }

  /**
   * Reloj de animación e interpolación entre proyecciones. La proyección llega cada 2 ticks y el
   * paso autoritativo dura `ticksPerCell`, así que el destino publicado salta: el sprite desliza
   * hacia él en lugar de teletransportarse. Ninguna de las dos cosas es estado del mundo.
   */
  private animateCrewSprites(time: number, delta: number): void {
    if (this.crewSprites.size === 0) return;
    const ease = 1 - Math.exp(-Math.max(0, delta) / CREW_INTERPOLATION_MS);
    for (const [agentId, entry] of this.crewSprites) {
      const observation = this.crewObservations.get(agentId);
      if (!observation) continue;
      const asset = ASSETS_BLENDER.characters[observation.character];
      const clip = asset?.animations[observation.animation];
      if (!asset || !clip || !this.characterTextureCache) continue;
      const perDirection = framesPerDirection(asset, observation.animation);
      const slot = crewAnimationSlot(time, clip.frameDurationMs, perDirection);
      const frame = this.characterTextureCache.getFrame(
        observation.character,
        observation.animation,
        observation.direction,
        slot,
      );
      if (!frame) {
        void this.characterTextureCache
          .ensure(
            ASSETS_BLENDER,
            observation.character,
            observation.animation,
            observation.direction,
          )
          .catch(() => undefined);
        continue;
      }
      if (frame.key !== entry.key) {
        entry.image
          .setTexture(frame.key)
          .setOrigin(frame.calibration.originX, frame.calibration.originY)
          .setScale(frame.calibration.scale);
        entry.key = frame.key;
      }
      entry.image.setDepth(entry.depth);
      if (entry.image.x === entry.target.x && entry.image.y === entry.target.y) continue;
      entry.image.setPosition(
        entry.image.x + (entry.target.x - entry.image.x) * ease,
        entry.image.y + (entry.target.y - entry.image.y) * ease,
      );
    }
  }

  /**
   * Renderiza pasos de peatones sólo en T y cruces publicados por la simulación. Los decals no
   * rederivan carreteras: consumen la máscara que ya calculó el adapter desde `roads.cells`.
   */
  private renderGameplayRoadMarkings(): void {
    for (const sprite of this.roadMarkingSprites) sprite.destroy();
    this.roadMarkingSprites = [];
    const markings = this.groundPlan?.roadMarkings ?? [];
    for (const marking of markings) {
      const key = `${CROSSING_TEXTURE_KEY}-${marking.mask}`;
      if (!this.textures.exists(key)) {
        const texture = this.textures.createCanvas(
          key,
          CROSSING_TEXTURE.width,
          CROSSING_TEXTURE.height,
        );
        if (texture) {
          paintCrossing(texture.context, this.layout, marking.mask, this.visualDirection);
          texture.refresh();
        }
      }
      if (!this.textures.exists(key)) continue;
      const center = this.screenCenter(marking.cell);
      this.roadMarkingSprites.push(
        this.add.image(center.x, center.y, key).setOrigin(0.5, 0.5).setDepth(ROAD_MARKING_DEPTH),
      );
    }
  }

  /**
   * Pasos de peatones sobre la calzada. Una sola textura horneada se reutiliza en cada cruce: la
   * calzada es un sprite de Blender por encima del suelo, así que su marca vial va en su propia capa.
   */
  private drawCrossings(): void {
    const plan = this.groundPlan;
    if (!plan) return;
    if (!this.textures.exists(CROSSING_TEXTURE_KEY)) {
      const texture = this.textures.createCanvas(
        CROSSING_TEXTURE_KEY,
        CROSSING_TEXTURE.width,
        CROSSING_TEXTURE.height,
      );
      if (texture) {
        paintCrossing(texture.context, this.layout);
        texture.refresh();
      }
    }
    for (const crossing of plan.crossings) {
      const center = this.screenCenter(crossing);
      const image = this.add
        .image(center.x, center.y, CROSSING_TEXTURE_KEY)
        .setOrigin(0.5, 0.5)
        .setDepth(ROAD_MARKING_DEPTH);
      this.sliceObjects.push(image);
    }
  }

  private groundBounds(): GroundBounds {
    const halfWidth = this.layout.tileWidth / 2;
    const halfHeight = this.layout.tileHeight / 2;
    return {
      x: this.layout.origin.x - (this.layout.mapHeight - 1) * halfWidth - halfWidth,
      y: this.layout.origin.y - halfHeight,
      width: (this.layout.mapWidth + this.layout.mapHeight) * halfWidth,
      height: (this.layout.mapWidth + this.layout.mapHeight) * halfHeight,
    };
  }

  private drawOverlay(): void {
    const graphics = this.mapGraphics;
    if (!graphics) return;
    graphics.clear();
    /** Vista normal: no se dibujan todas las parcelas; sólo su contexto seleccionado. */
    if (this.overlay !== "none")
      for (const parcel of this.projection?.economy?.parcels ?? [])
        this.drawParcelGeometry(parcel.cells, this.parcelOverlayColor(parcel), 0.17, 0.68, 2);
    /**
     * H2-01: el overlay es el fallback mientras los sprites no están listos, así que también debe
     * leerse por la huella física del edificio. Antes se resolvía la parcela vía
     * `parcel.buildingId === building.id`, que es sólo el primer edificio derivado, así que un
     * parcela multi-edificio ocultaba al segundo también aquí.
     */
    const buildingById = new Map<string, { footprintCells: readonly GridCell[]; level: number }>();
    for (const building of this.projection?.economy?.buildings ?? []) {
      buildingById.set(building.id, {
        footprintCells: building.footprintCells,
        level: building.level,
      });
    }
    for (const building of this.projection?.economy?.buildings ?? []) {
      if (this.assetsReady) break;
      const center = gridToScreen(footprintVisualCenter(building.footprintCells), this.layout);
      graphics.fillStyle(
        building.state === "ruin"
          ? COLORS.ruin
          : building.state === "burning" || building.state === "collapse_pending"
            ? COLORS.fire
            : COLORS.building,
        0.9,
      );
      graphics.fillRect(center.x - 7, center.y - 12, 14, 12 + building.level * 3);
    }
    this.drawPropertyGrounds(graphics);
    let constructionLabelCount = 0;
    for (const site of this.projection?.economy?.constructionSites ?? []) {
      // La variante cargada es la fuente real: el arquetipo puede quedar desfasado durante una
      // actualización de proyección, y en ese caso el andamio procedural se dibuja encima.
      if (this.buildingSprites.get(`site:${site.id}`)?.texture.key.startsWith("blender-variant-"))
        continue;
      this.drawConstructionSite(graphics, site);
    }
    constructionLabelCount = this.drawCrewPresence(constructionLabelCount);
    this.trimLabels(this.constructionLabels, constructionLabelCount);
    for (const incident of this.projection?.economy?.incidents.filter(
      (entry) => entry.status === "active",
    ) ?? []) {
      const building = buildingById.get(incident.buildingId);
      if (!building) continue;
      const center = gridToScreen(footprintVisualCenter(building.footprintCells), this.layout);
      graphics.fillStyle(COLORS.fire, 0.9);
      graphics.fillCircle(center.x + 8, center.y - 14, 4 + Math.min(6, incident.intensity / 20));
    }
    for (const base of this.projection?.bases ?? []) {
      if (!base.provisional || base.districtId !== this.projection?.observedDistrictId) continue;
      const color =
        base.visualIdentityId === "company_turquoise"
          ? 0x4db6ac
          : base.visualIdentityId === "rival_terracotta"
            ? 0xd97757
            : 0x7f8fa6;
      const center = gridToScreen(base.serviceEntranceCell, this.layout);
      graphics.lineStyle(1.5, color, 0.95);
      graphics.strokeCircle(center.x, center.y - 3, 5);
      graphics.lineBetween(center.x, center.y - 3, center.x, center.y - 12);
      graphics.fillStyle(color, 0.95);
      graphics.beginPath();
      if (base.visualIdentityId === "company_turquoise") {
        graphics.moveTo(center.x, center.y - 17);
        graphics.lineTo(center.x + 3, center.y - 14);
        graphics.lineTo(center.x, center.y - 11);
        graphics.lineTo(center.x - 3, center.y - 14);
      } else {
        graphics.moveTo(center.x - 3, center.y - 11);
        graphics.lineTo(center.x + 3, center.y - 11);
        graphics.lineTo(center.x, center.y - 17);
      }
      graphics.closePath();
      graphics.fillPath();
    }
    const target = this.selectionTarget;
    if (target?.kind === "parcel") {
      const parcel = this.projection?.economy?.parcels.find(
        (entry) => entry.id === target.parcelId,
      );
      if (parcel) this.drawSelectedParcel(parcel);
    } else if (target?.kind === "building") {
      const building = this.projection?.economy?.buildings.find(
        (entry) => entry.id === target.buildingId,
      );
      if (building) {
        this.drawParcelContext(building.parcelIds);
        this.drawParcelGeometry(
          building.footprintCells,
          COLORS.selected,
          0.16,
          1,
          this.selectionStroke(3.5),
        );
      }
    } else if (target?.kind === "construction") {
      const site = this.projection?.economy?.constructionSites.find(
        (entry) => entry.id === target.siteId,
      );
      if (site) {
        this.drawParcelContext(site.parcelIds);
        this.drawParcelGeometry(
          site.footprintCells,
          COLORS.selected,
          0.16,
          1,
          this.selectionStroke(3.5),
        );
      }
    } else if (target?.kind === "facility") {
      const facility = this.projection?.facilities.find((entry) => entry.id === target.facilityId);
      const buildings = facility
        ? (this.projection?.economy?.buildings.filter((entry) =>
            facility.buildingIds.includes(entry.id),
          ) ?? [])
        : [];
      if (buildings.length > 0)
        for (const building of buildings)
          this.drawParcelGeometry(
            building.footprintCells,
            COLORS.selected,
            0.16,
            1,
            this.selectionStroke(3.5),
          );
      else if (facility) this.drawParcelContext(facility.parcelIds, true);
    } else if (target?.kind === "public-space") {
      const space = this.projection?.publicSpaces.find(
        (entry) => entry.id === target.publicSpaceId,
      );
      if (space)
        this.drawParcelGeometry(
          space.cells,
          COLORS.selected,
          0.12,
          1,
          this.selectionStroke(3),
        );
    } else if (target?.kind === "site-assembly") {
      for (const parcel of this.projection?.economy?.parcels.filter((entry) =>
        target.candidateParcelIds.includes(entry.id),
      ) ?? [])
        this.drawParcelGeometry(parcel.cells, COLORS.parcelPlayer, 0.05, 0.45, 2);
      for (const parcel of this.projection?.economy?.parcels.filter((entry) =>
        target.purchasableParcelIds?.includes(entry.id),
      ) ?? [])
        this.drawParcelGeometry(parcel.cells, COLORS.parcelAvailable, 0.08, 0.7, 2);
      for (const parcel of this.projection?.economy?.parcels.filter((entry) =>
        target.parcelIds.includes(entry.id),
      ) ?? [])
        this.drawSelectedParcel(parcel);
    } else if (this.selectedCell) {
      const parcel = this.projection?.economy?.parcels.find((entry) =>
        entry.cells.some(
          (cell) => cell.x === this.selectedCell?.x && cell.y === this.selectedCell?.y,
        ),
      );
      if (parcel) this.drawSelectedParcel(parcel);
    }
  }

  /**
   * V.d-7C · dibujo del modo. Se ven: el contexto catastral del proyecto, las candidatas legales,
   * cuál es la recomendada, cuál está seleccionada y el frente vial del solar. Todo con la capa
   * propia; el overlay normal no se toca.
   */
  /**
   * Etiqueta reutilizada del contenedor `index`, creada sólo si hace falta. Sin esto, cada repintado
   * de la colocación creaba 24 texturas nuevas y el mapa caía de 60 a ~10 FPS medidos.
   */
  private pooledLabel(
    container: Phaser.GameObjects.Container | undefined,
    index: number,
    style: Phaser.Types.GameObjects.Text.TextStyle,
  ): Phaser.GameObjects.Text | null {
    if (!container) return null;
    const existing = container.list[index] as Phaser.GameObjects.Text | undefined;
    if (existing) {
      existing.setVisible(true);
      return existing;
    }
    const created = this.add.text(0, 0, "", { resolution: 2, ...style }).setOrigin(0.5);
    created.setActive(false);
    container.add(created);
    return created;
  }

  /** Esconde las etiquetas del pool que este repintado no usó, sin destruirlas. */
  private trimLabels(container: Phaser.GameObjects.Container | undefined, used: number): void {
    if (!container) return;
    for (let index = used; index < container.list.length; index += 1)
      (container.list[index] as Phaser.GameObjects.Text).setVisible(false);
  }

  private drawPlacement(): void {
    this.placementDrawCount += 1;
    const graphics = this.placementGraphics;
    if (!graphics) return;
    graphics.clear();
    const target = this.placementTarget;
    if (!target) {
      /** Salir del modo limpia la capa entera: huérfanos no, aunque el pool siga vivo. */
      this.trimLabels(this.placementLabels, 0);
      this.placementGhost?.setVisible(false);
      return;
    }
    const parcels = (this.projection?.economy?.parcels ?? []).filter((parcel) =>
      target.parcelIds.includes(parcel.id),
    );
    for (const parcel of parcels)
      this.drawParcelGeometry(parcel.cells, PLACEMENT_COLORS.context, 0.05, 0.85, 3, graphics);
    /** Frente vial del solar: dónde toca la calle la propiedad que se va a construir. */
    graphics.lineStyle(4, PLACEMENT_COLORS.context, 0.95);
    for (const parcel of parcels)
      for (const frontage of parcel.roadFrontages)
        for (const cell of frontage.cells) {
          const center = gridToScreen(cell, this.layout);
          graphics.strokeCircle(center.x, center.y, 7);
        }
    /**
     * Todas las candidatas se ven a la vez, numeradas igual que la lista de la ficha: sin número en
     * el mapa, una lista de «4 celdas · 0° · 1 planta» repetida 24 veces no le dice a nadie DÓNDE.
     */
    let labelIndex = 0;
    target.candidates.forEach((candidate, index) => {
      const selected = candidate.id === target.selectedCandidateId;
      if (!selected)
        this.drawParcelGeometry(
          candidate.footprintCells,
          candidate.recommended ? PLACEMENT_COLORS.recommended : PLACEMENT_COLORS.candidate,
          candidate.recommended ? 0.14 : 0.08,
          candidate.recommended ? 1 : 0.7,
          candidate.recommended ? 3 : 2,
          graphics,
        );
      const anchor = candidate.footprintCells.reduce(
        (best, cell) => (cell.x + cell.y < best.x + best.y ? cell : best),
        candidate.footprintCells[0]!,
      );
      const point = gridToScreen(anchor, this.layout);
      const radius = selected ? 11 : 9;
      graphics.fillStyle(selected ? PLACEMENT_COLORS.selected : PLACEMENT_COLORS.candidate, 1);
      graphics.fillCircle(point.x, point.y - 4, radius);
      graphics.lineStyle(2, 0x0c1220, 1);
      graphics.strokeCircle(point.x, point.y - 4, radius);
      const label = this.pooledLabel(this.placementLabels, labelIndex, {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#0c1220",
      });
      const wanted = String(index + 1);
      if (label && label.text !== wanted) label.setText(wanted);
      /**
       * Reescribir texto o tamaño regenera la textura del label: con 24 candidatas y una
       * proyección cada dos ticks, el mapa bajaba de 60 a ~9 FPS. Sólo se toca lo que cambió.
       */
      if (label && (label.x !== point.x || label.y !== point.y - 4))
        label.setPosition(point.x, point.y - 4);
      labelIndex += 1;
    });
    this.trimLabels(this.placementLabels, labelIndex);
    const selected = target.candidates.find(
      (candidate) => candidate.id === target.selectedCandidateId,
    );
    if (selected) {
      /** Solar reservado (patios y acceso incluidos) frente al volumen construido: dos lecturas. */
      this.drawParcelGeometry(selected.siteCells, PLACEMENT_COLORS.context, 0.1, 0.95, 3, graphics);
      this.drawParcelGeometry(
        selected.footprintCells,
        PLACEMENT_COLORS.selected,
        0.26,
        1,
        5,
        graphics,
      );
    }
    this.updatePlacementGhost(selected?.footprintCells ?? null, selected?.orientation);
  }

  /**
   * V.d-7C · la obra se lee como proceso físico sobre su huella exacta: hoyo y solera, estructura a
   * medio hacer con andamio, acabados y nada cuando ya es edificio. Las bandas salen de
   * `construction-stages`, que sólo mira el progreso autoritativo.
   */
  private drawConstructionSite(
    graphics: Phaser.GameObjects.Graphics,
    site: NonNullable<ViewProjectionV3["economy"]>["constructionSites"][number],
  ): void {
    const stage = constructionVisualStage(site.progress, site.workRequired);
    if (stage === "complete") return;
    const massing = constructionStageMassing(stage);
    const halfWidth = this.layout.tileWidth / 2;
    const halfHeight = this.layout.tileHeight / 2;
    const height = (6 + site.floors * 5) * massing;
    for (const cell of site.footprintCells) {
      const center = gridToScreen(cell, this.layout);
      /** Solera / excavación: el suelo preparado, distinto del solar sin edificar. */
      graphics.fillStyle(
        stage === "foundation" ? CONSTRUCTION_COLORS.excavation : CONSTRUCTION_COLORS.pad,
        stage === "foundation" ? 0.85 : 0.5,
      );
      graphics.beginPath();
      graphics.moveTo(center.x, center.y - halfHeight);
      graphics.lineTo(center.x + halfWidth, center.y);
      graphics.lineTo(center.x, center.y + halfHeight);
      graphics.lineTo(center.x - halfWidth, center.y);
      graphics.closePath();
      graphics.fillPath();
      /** Volumen parcial: crece con la etapa, nunca es el sprite final con alpha. */
      graphics.fillStyle(CONSTRUCTION_COLORS.massing, stage === "finishing" ? 0.95 : 0.72);
      graphics.fillRect(center.x - halfWidth * 0.55, center.y - height, halfWidth * 1.1, height);
      graphics.lineStyle(1, CONSTRUCTION_COLORS.scaffold, 0.9);
      graphics.strokeRect(center.x - halfWidth * 0.55, center.y - height, halfWidth * 1.1, height);
    }
    if (stage === "structure" || stage === "finishing") {
      /** Andamio original: retícula fina sobre el volumen, sin copiar ningún cursor histórico. */
      const bounds = site.footprintCells.reduce(
        (box, cell) => {
          const point = gridToScreen(cell, this.layout);
          return {
            left: Math.min(box.left, point.x - halfWidth),
            right: Math.max(box.right, point.x + halfWidth),
            top: Math.min(box.top, point.y - height),
            bottom: Math.max(box.bottom, point.y + halfHeight),
          };
        },
        {
          left: Number.POSITIVE_INFINITY,
          right: Number.NEGATIVE_INFINITY,
          top: Number.POSITIVE_INFINITY,
          bottom: Number.NEGATIVE_INFINITY,
        },
      );
      graphics.lineStyle(1, CONSTRUCTION_COLORS.scaffold, 0.55);
      for (let x = bounds.left; x <= bounds.right; x += 9)
        graphics.lineBetween(x, bounds.top, x, bounds.bottom);
      for (let y = bounds.top; y <= bounds.bottom; y += 9)
        graphics.lineBetween(bounds.left, y, bounds.right, y);
    }
    const center = gridToScreen(footprintVisualCenter(site.footprintCells), this.layout);
    const ratio =
      site.workRequired > 0 ? Math.min(1, Math.max(0, site.progress / site.workRequired)) : 1;
    graphics.fillStyle(0x0c1220, 0.75);
    graphics.fillRect(center.x - 11, center.y - height - 12, 22, 4);
    graphics.fillStyle(COLORS.construction, 1);
    graphics.fillRect(center.x - 11, center.y - height - 12, 22 * ratio, 4);
  }

  /**
   * V.d-7C · la propiedad como recinto. El entorno se deriva de geometría autoritativa y tipo, se
   * cachea por firma y se dibuja con formas distintas por descriptor. No es gameplay: no cambia
   * propiedad, colisión, producción, valoración, cobertura ni FAR (D-097 · Site grounds).
   */
  private drawPropertyGrounds(graphics: Phaser.GameObjects.Graphics): void {
    const economy = this.projection?.economy;
    if (!economy) {
      this.groundsByProperty.clear();
      return;
    }
    const parcelsById = new Map(economy.parcels.map((parcel) => [parcel.id, parcel]));
    const halfWidth = this.layout.tileWidth / 2;
    const halfHeight = this.layout.tileHeight / 2;
    const seen = new Set<string>();
    for (const building of economy.buildings) {
      const parcels = building.parcelIds
        .map((id) => parcelsById.get(id))
        .filter((parcel): parcel is NonNullable<typeof parcel> => Boolean(parcel));
      if (parcels.length === 0) continue;
      const siteCells = parcels.flatMap((parcel) => parcel.cells);
      const frontageCells = parcels.flatMap((parcel) =>
        parcel.roadFrontages.flatMap((frontage) => frontage.cells),
      );
      const cacheKey = propertyGroundsCacheKey({
        buildingId: building.id,
        siteCells,
        footprintCells: building.footprintCells,
        frontageCells,
      });
      seen.add(cacheKey);
      let descriptors = this.groundsByProperty.get(cacheKey);
      if (!descriptors) {
        const family: GroundFamily = parcels.some((parcel) => parcel.disposition === "public")
          ? "civic"
          : parcels[0]!.zoning;
        descriptors = FACILITY_COURTYARD_SPECS[building.type]
          ? []
          : planPropertyGrounds({
              buildingType: building.type,
              family,
              siteCells,
              footprintCells: building.footprintCells,
              frontageCells,
            });
        this.groundsByProperty.set(cacheKey, descriptors);
      }
      for (const descriptor of descriptors) {
        const center = gridToScreen(descriptor.cell, this.layout);
        const color = GROUND_COLORS[descriptor.kind] ?? 0x69a86b;
        if (descriptor.kind === "hedge" || descriptor.kind === "fence") {
          graphics.lineStyle(3, color, 0.9);
          graphics.lineBetween(
            center.x - halfWidth * 0.7,
            center.y,
            center.x + halfWidth * 0.7,
            center.y,
          );
          continue;
        }
        if (descriptor.kind === "tree") {
          graphics.fillStyle(color, 0.9);
          graphics.fillCircle(center.x, center.y - 4, 4);
          continue;
        }
        if (descriptor.kind === "pallets" || descriptor.kind === "containers") {
          graphics.fillStyle(color, 0.85);
          graphics.fillRect(center.x - 5, center.y - 3, 10, 6);
          continue;
        }
        if (descriptor.kind === "loading-area") {
          graphics.lineStyle(2, color, 0.9);
          graphics.strokeRect(
            center.x - halfWidth * 0.5,
            center.y - halfHeight * 0.5,
            halfWidth,
            halfHeight,
          );
          continue;
        }
        const alpha =
          descriptor.kind === "path" || descriptor.kind === "hardstanding" ? 0.45 : 0.22;
        graphics.fillStyle(color, alpha);
        graphics.beginPath();
        graphics.moveTo(center.x, center.y - halfHeight);
        graphics.lineTo(center.x + halfWidth, center.y);
        graphics.lineTo(center.x, center.y + halfHeight);
        graphics.lineTo(center.x - halfWidth, center.y);
        graphics.closePath();
        graphics.fillPath();
      }
    }
    /** La caché no puede crecer con propiedades que ya no están en la vista. */
    for (const key of [...this.groundsByProperty.keys()])
      if (!seen.has(key)) this.groundsByProperty.delete(key);
  }

  /**
   * V.d-7C · cuadrillas ligadas al solar. Se lee únicamente información ya autoritativa y
   * proyectada: a qué obra está asignada cada cuadrilla, en qué celda está cada agente y en qué
   * estado está. No hay un segundo sistema de movimiento.
   *
   * V.k.3 · los anillos se fueron: la gente ya se ve como sprites andando, así que sobre la obra
   * sólo cuelga la cuenta de quién está dentro, contada sobre las mismas observaciones que pintó la
   * escena. Escena y etiqueta no pueden discrepar.
   */
  private drawCrewPresence(labelIndex: number): number {
    const economy = this.projection?.economy;
    if (!economy) return labelIndex;
    const sites = economy.constructionSites.filter((site) => site.assignedCrewIds.length > 0);
    if (sites.length === 0) return labelIndex;
    for (const site of sites) {
      let present = 0;
      for (const observation of this.crewObservations.values()) {
        if (observation.siteId !== site.id) continue;
        if (observation.visualState === "on-site" || observation.visualState === "working")
          present += 1;
      }
      const center = gridToScreen(footprintVisualCenter(site.footprintCells), this.layout);
      const label = this.pooledLabel(this.constructionLabels, labelIndex, {
        fontFamily: "Inter, system-ui, sans-serif",
        fontSize: "11px",
        color: "#e8edf5",
        backgroundColor: "#0c1220cc",
        padding: { x: 4, y: 2 },
      });
      /**
       * V.d-UX.S · el tipo de obra se lee en el mundo: una mejora, una reparación y un desescombro
       * no son la misma operación aunque compartan sprite de obra.
       */
      const crew = present > 0 ? `${present} en obra` : "cuadrilla de camino";
      const wanted = `${constructionKindLabel(site.kind)} · ${crew}`;
      if (label && label.text !== wanted) label.setText(wanted);
      if (label && (label.x !== center.x || label.y !== center.y - 34))
        label.setPosition(center.x, center.y - 34);
      labelIndex += 1;
    }
    return labelIndex;
  }

  /**
   * El fantasma usa el asset runtime real del tipo con alpha < 1 (D-097 · Ghost), con el mismo
   * pivote y escala que un edificio terminado: así la silueta coincide con lo que se va a construir.
   * Si el tipo aún no tiene textura, la huella dibujada sigue siendo la representación honesta.
   */
  private updatePlacementGhost(
    cells: readonly GridCell[] | null,
    orientation: BuildingPhysicalOrientation | undefined,
  ): void {
    const target = this.placementTarget;
    if (!cells || !target || !this.assetsReady) {
      this.placementGhost?.setVisible(false);
      return;
    }
    const resolved = this.resolveBuildingVisual(
      target.buildingType,
      target.buildingType,
      "complete",
      orientation,
    );
    if (!resolved) {
      this.placementGhost?.setVisible(false);
      return;
    }
    const center = gridToScreen(footprintVisualCenter(cells), this.layout);
    const origin = originFromPivot(resolved.asset);
    const ghost =
      this.placementGhost ??
      (this.placementGhost = this.add
        .image(center.x, center.y, resolved.key)
        .setDepth(PLACEMENT_GHOST_DEPTH)
        .setActive(false));
    if (ghost.texture.key !== resolved.key) ghost.setTexture(resolved.key);
    ghost.setPosition(center.x, center.y);
    ghost.setOrigin(origin.x, origin.y);
    ghost.setScale(spriteScaleFor(resolved.asset, this.layout.tileWidth));
    ghost.setAlpha(PLACEMENT_GHOST_ALPHA);
    ghost.setDepth(PLACEMENT_GHOST_DEPTH);
    ghost.setVisible(true);
  }

  private drawSelectedParcel(
    parcel: NonNullable<ViewProjectionV3["economy"]>["parcels"][number],
  ): void {
    const graphics = this.mapGraphics;
    if (!graphics) return;
    this.drawParcelGeometry(
      parcel.cells,
      COLORS.selected,
      0.08,
      1,
      this.selectionStroke(3),
    );
    // El frente es un borde hacia la calle, no una colección de nodos GIS. Dibujar los segmentos
    // exteriores comunica la relación parcelaria sin falsear la geometría de las celdas.
    const frontageCells = parcel.roadFrontages.flatMap((frontage) => frontage.cells);
    const frontageKeys = new Set(frontageCells.map((cell) => `${cell.x}:${cell.y}`));
    graphics.lineStyle(this.selectionStroke(4.5), COLORS.selected, 1);
    for (const edge of parcelBoundaryEdges(parcel.cells)) {
      const neighbour = {
        x: edge.cell.x + (edge.side === "e" ? 1 : edge.side === "w" ? -1 : 0),
        y: edge.cell.y + (edge.side === "s" ? 1 : edge.side === "n" ? -1 : 0),
      };
      if (!frontageKeys.has(`${neighbour.x}:${neighbour.y}`)) continue;
      const line = gridEdgeToScreenLine(edge, this.layout);
      graphics.lineBetween(line.from.x, line.from.y, line.to.x, line.to.y);
    }
  }

  /** Contexto catastral secundario para obras/edificios que ocupan varios solares. */
  private drawParcelContext(parcelIds: readonly string[], selected = false): void {
    for (const parcel of this.projection?.economy?.parcels.filter((entry) =>
      parcelIds.includes(entry.id),
    ) ?? [])
      this.drawParcelGeometry(
        parcel.cells,
        COLORS.selected,
        selected ? 0.06 : 0,
        selected ? 0.8 : 0.55,
        this.selectionStroke(2),
      );
  }

  private drawParcelGeometry(
    cells: readonly GridCell[],
    color: number,
    fillAlpha: number,
    lineAlpha: number,
    lineWidth: number,
    graphics = this.mapGraphics,
  ): void {
    if (!graphics) return;
    const halfWidth = this.layout.tileWidth / 2;
    const halfHeight = this.layout.tileHeight / 2;
    graphics.fillStyle(color, fillAlpha);
    for (const cell of cells) {
      const center = gridToScreen(cell, this.layout);
      graphics.beginPath();
      graphics.moveTo(center.x, center.y - halfHeight);
      graphics.lineTo(center.x + halfWidth, center.y);
      graphics.lineTo(center.x, center.y + halfHeight);
      graphics.lineTo(center.x - halfWidth, center.y);
      graphics.closePath();
      graphics.fillPath();
    }
    graphics.lineStyle(lineWidth, color, lineAlpha);
    for (const edge of parcelBoundaryEdges(cells)) {
      const line = gridEdgeToScreenLine(edge, this.layout);
      graphics.lineBetween(line.from.x, line.from.y, line.to.x, line.to.y);
    }
  }

  private selectionStroke(screenPixels: number): number {
    return selectionStrokeWidth(screenPixels, this.cameras.main.zoom);
  }

  /**
   * V.d-UX.S · índice de estado del activo, reconstruido sólo cuando cambia la proyección. Lo
   * comparten el color de las capas, los badges, las placas de parcela y las marcas de fachada:
   * una sola puerta para que el mapa no pueda discrepar del panel (D-103).
   */
  private assetStatusIndex(): AssetStatusIndex {
    const economy = this.projection?.economy;
    if (economy !== this.statusIndexSource) {
      this.statusIndexSource = economy;
      this.statusIndex = indexAssetStatus(economy);
    }
    return this.statusIndex;
  }

  /**
   * V.d-UX.S · la decisión de color vive en `ui/overlay-color.ts`, que es pura y tiene una rama
   * obligatoria por capa. La escena sólo pinta el número: antes una capa sin rama caía en silencio
   * al coloreado de propiedad.
   */
  private parcelOverlayColor(
    parcel: NonNullable<ViewProjectionV3["economy"]>["parcels"][number],
  ): number {
    const economy = this.projection?.economy;
    if (!economy || this.overlay === "none") return COLORS.parcelAvailable;
    return resolveOverlayColor(this.overlay, {
      parcel,
      economy,
      index: this.assetStatusIndex(),
    });
  }

  private createMarkerTexture(key: string, width: number, height: number, color: string): void {
    if (this.textures.exists(key)) return;
    const texture = this.textures.createCanvas(key, width, height);
    if (!texture) return;
    texture.context.fillStyle = color;
    texture.context.fillRect(0, 0, width, height);
    texture.refresh();
  }

  /**
   * Compila las imágenes del manifiesto en texturas de Phaser. El contrato viaja como SVG en data
   * URI; el navegador lo rasteriza al cargar. Si una textura falla, se conserva el rectángulo de
   * respaldo en vez de romper la escena.
   */
  private async registerBuildingTextures(): Promise<void> {
    await this.registerTexturesFromBundle(ASSETS, "");
    await this.registerTexturesFromBundle(ASSETS_BLENDER, "blender-");
    if (this.sliceCharacters) await this.registerSliceCharacterTextures();
    /** En una escena apagada no hay display list que repintar: sería el siguiente error. */
    if (this.sceneDestroyed) return;
    this.assetsReady = true;
    this.syncBuildingSprites();
    this.drawOverlay();
    /** El fantasma necesita texturas: sin `assetsReady` sólo se ve la huella proxy. */
    if (this.placementTarget) this.drawPlacement();
    if (this.sliceLayout) this.renderVisualSlice();
    else {
      this.renderGameplayStreetLife();
      /** Hasta aquí las cuadrillas sólo tenían observaciones: los sprites piden texturas ya de alta. */
      this.syncCrewSprites();
    }
  }

  private async registerTexturesFromBundle(
    manifest: RuntimeAssetManifestV2,
    keyPrefix: string,
  ): Promise<void> {
    for (const [type, asset] of Object.entries(manifest.buildings)) {
      for (const [state, image] of Object.entries(asset.states)) {
        const key = `${keyPrefix}${spriteKeyFor(type, state as BuildingAssetState)}`;
        await this.registerImageTexture(key, image.src, image.width, image.height);
      }
    }
    for (const group of ["terrain", "props", "vehicles"] as const) {
      for (const [id, asset] of Object.entries(manifest[group] ?? {})) {
        const key = `${keyPrefix}sprite-${id}`;
        await this.registerImageTexture(
          key,
          asset.image.src,
          asset.image.width,
          asset.image.height,
        );
        for (const [azimuth, frame] of Object.entries(asset.orientations ?? {})) {
          await this.registerImageTexture(
            `${key}-az${azimuth}`,
            frame.image.src,
            frame.image.width,
            frame.image.height,
          );
        }
      }
    }
  }

  /** Rasteriza un src (data URI o ruta) en una textura de Phaser; un fallo no bloquea al resto. */
  private async registerImageTexture(
    key: string,
    src: string,
    width: number,
    height: number,
    lift?: Uint8Array,
  ): Promise<void> {
    if (this.sceneDestroyed || this.textures.exists(key)) return;
    const element = new Image();
    element.src = src;
    try {
      await element.decode();
    } catch {
      return;
    }
    if (!element.complete || element.naturalWidth === 0) return;
    /** El `await` de arriba es justo la ventana en la que React puede haber apagado la escena. */
    if (this.sceneDestroyed) return;
    const texture = this.textures.createCanvas(key, width, height);
    if (!texture) return;
    texture.context.drawImage(element, 0, 0, width, height);
    if (lift) {
      const frame = texture.context.getImageData(0, 0, width, height);
      const pixels = frame.data;
      for (let i = 0; i < pixels.length; i += 4) {
        pixels[i] = lift[pixels[i]!]!;
        pixels[i + 1] = lift[pixels[i + 1]!]!;
        pixels[i + 2] = lift[pixels[i + 2]!]!;
      }
      texture.context.putImageData(frame, 0, 0);
    }
    texture.refresh();
  }

  private async registerSliceCharacterTextures(): Promise<void> {
    for (const [id, character] of Object.entries(ASSETS.characters)) {
      for (const animation of ["idle", "walk"] as const) {
        for (const [index, frame] of character.animations[animation].frames.entries()) {
          await this.registerImageTexture(
            `character-${id}-${animation}-${index}`,
            frame.src,
            frame.width,
            frame.height,
          );
        }
      }
    }
  }

  /** Capa de presentación del Visual Slice: suelo, edificios, props, vehículos y personajes. */
  private renderVisualSlice(): void {
    const slice = this.sliceLayout;
    if (!slice || !this.assetsReady) return;
    for (const tile of slice.terrain) {
      const key = `blender-sprite-${tile.asset}`;
      const asset = ASSETS_BLENDER.terrain?.[tile.asset];
      if (!asset || !this.textures.exists(key)) continue;
      const center = this.screenCenter(tile.cell);
      const image = this.add
        .image(center.x, center.y, key)
        .setOrigin(asset.pivot.x, asset.pivot.y)
        .setScale(spriteScaleFor(asset, this.layout.tileWidth) * (tile.scale ?? 1))
        .setFlipX(tile.flipX ?? false)
        .setDepth(TERRAIN_DEPTH + tile.cell.x + tile.cell.y);
      this.sliceObjects.push(image);
    }
    const blenderKeys = new Set(this.textures.getTextureKeys());
    for (const building of slice.buildings) {
      const asset = assetFor(ASSETS_BLENDER, building.type) ?? assetFor(ASSETS, building.type);
      const proceduralKey = spriteKeyFor(building.type, building.state ?? "complete");
      const key = selectBuildingTextureKey(proceduralKey, blenderKeys);
      if (!asset || !this.textures.exists(key)) continue;
      const center = gridToScreen(footprintCenter(building.cell, asset.footprint), this.layout);
      const image = this.add
        .image(center.x, center.y, key)
        .setOrigin(asset.pivot.x, asset.pivot.y)
        .setScale(spriteScaleFor(asset, this.layout.tileWidth) * SLICE_BUILDING_SCALE)
        .setFlipX(building.flipX ?? false)
        .setDepth(depthForAsset(building.cell, asset.footprint));
      this.sliceObjects.push(image);
    }
    // Quaternius A/B test: load evidence PNG if ?quaternius=1
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("quaternius") === "1") {
      const quaterniusKey = "qa-quaternius-evidence";
      if (!this.textures.exists(quaterniusKey)) {
        const img = new Image();
        img.src = "/assets/runtime-evidence/bld_downtown-complete.png";
        img.onload = () => {
          this.textures.addImage(quaterniusKey, img);
        };
      }
      if (this.textures.exists(quaterniusKey)) {
        const quaterniusCell = { x: 32, y: 24 };
        const quaterniusFootprint = { width: 4, height: 4 };
        const center = gridToScreen(
          footprintCenter(quaterniusCell, quaterniusFootprint),
          this.layout,
        );
        const image = this.add
          .image(center.x, center.y, quaterniusKey)
          .setOrigin(0.6456, 0.8479) // pivot from evidence metadata
          .setScale(SLICE_BUILDING_SCALE)
          .setDepth(depthForAsset(quaterniusCell, quaterniusFootprint));
        this.sliceObjects.push(image);
      }
    }
    for (const [group, placements] of [
      ["props", slice.props],
      ["vehicles", slice.vehicles],
    ] as const) {
      const assets = ASSETS_BLENDER[group] ?? {};
      for (const placement of placements) {
        const asset = assets[placement.asset];
        if (!asset) continue;
        const frame = this.sceneryFrame(asset, placement.azimuth);
        const key = `blender-sprite-${placement.asset}${frame.keySuffix}`;
        if (!this.textures.exists(key)) continue;
        const center = gridToScreen(footprintCenter(placement.cell, asset.footprint), this.layout);
        const offset = "offset" in placement ? placement.offset : undefined;
        const depth = depthForAsset(placement.cell, asset.footprint);
        const image = this.add
          .image(center.x + (offset?.x ?? 0), center.y + (offset?.y ?? 0), key)
          .setOrigin(frame.pivot.x, frame.pivot.y)
          .setScale(
            spriteScaleFor(frame, this.layout.tileWidth) *
              ("scale" in placement ? (placement.scale ?? 1) : 1),
          )
          .setFlipX(placement.flipX ?? false)
          .setDepth(depth);
        this.sliceObjects.push(image);
      }
    }
    if (slice.lots?.length) this.drawSliceLots(slice.lots);
    if (this.sliceCharacters) {
      for (const character of slice.characters) {
        const asset = ASSETS.characters["vecino_variante"];
        const key = `character-vecino_variante-idle-${character.direction * 2}`;
        if (!asset || !this.textures.exists(key)) continue;
        const center = this.screenCenter(character.cell);
        const image = this.add
          .image(center.x, center.y, key)
          .setOrigin(0.5, 0.94)
          .setScale(0.7)
          .setDepth(depthForAsset(character.cell, { width: 1, height: 1 }));
        this.sliceObjects.push(image);
        this.addSliceShadow(image, center.x, center.y, image.depth);
      }
    }
    window.__visualSliceReady = true;
    window.__visualSliceObjects = this.sliceObjects.length;
    window.__visualSlicePerformance = {
      currentFps: 0,
      samples: [],
      objectCount: this.sliceObjects.length,
    };
  }

  /** Frame por defecto o variante de orientación de un asset escénico. */
  private sceneryFrame(
    asset: SceneryAssetV1,
    azimuth: number | undefined,
  ): { keySuffix: string; pivot: { x: number; y: number }; pixelsPerMeter: number | undefined } {
    const frame = azimuth === undefined ? undefined : asset.orientations?.[String(azimuth)];
    return frame
      ? { keySuffix: `-az${azimuth}`, pivot: frame.pivot, pixelsPerMeter: frame.pixelsPerMeter }
      : { keySuffix: "", pivot: asset.pivot, pixelsPerMeter: asset.pixelsPerMeter };
  }

  /** Contorno discontinuo de parcela en obra: lenguaje visual del juego, sólo presentación. */
  private drawSliceLots(lots: SliceLot[]): void {
    const graphics = this.add.graphics().setDepth(CONSTRUCTION_SITE_DEPTH);
    const halfWidth = this.layout.tileWidth / 2;
    const halfHeight = this.layout.tileHeight / 2;
    for (const lot of lots) {
      const northWest = gridToScreen(lot.from, this.layout);
      const northEast = gridToScreen({ x: lot.to.x, y: lot.from.y }, this.layout);
      const southEast = gridToScreen(lot.to, this.layout);
      const southWest = gridToScreen({ x: lot.from.x, y: lot.to.y }, this.layout);
      const corners = [
        { x: northWest.x, y: northWest.y - halfHeight },
        { x: northEast.x + halfWidth, y: northEast.y },
        { x: southEast.x, y: southEast.y + halfHeight },
        { x: southWest.x - halfWidth, y: southWest.y },
      ];
      graphics.lineStyle(2, COLORS.construction, 0.85);
      for (let index = 0; index < corners.length; index += 1) {
        this.drawDashedSegment(graphics, corners[index]!, corners[(index + 1) % corners.length]!);
      }
      graphics.fillStyle(COLORS.construction, 0.9);
      for (const corner of corners) graphics.fillRect(corner.x - 2, corner.y - 2, 4, 4);
    }
    this.sliceObjects.push(graphics);
  }

  private drawDashedSegment(
    graphics: Phaser.GameObjects.Graphics,
    from: { x: number; y: number },
    to: { x: number; y: number },
  ): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const dash = 7;
    const gap = 5;
    for (let travelled = 0; travelled < length; travelled += dash + gap) {
      const start = Math.min(1, travelled / length);
      const end = Math.min(1, (travelled + dash) / length);
      graphics.beginPath();
      graphics.moveTo(from.x + (to.x - from.x) * start, from.y + (to.y - from.y) * start);
      graphics.lineTo(from.x + (to.x - from.x) * end, from.y + (to.y - from.y) * end);
      graphics.strokePath();
    }
  }

  /**
   * Sombra de contacto para los personajes procedurales, que no pasan por el bake de Blender.
   */
  private addSliceShadow(
    image: Phaser.GameObjects.Image,
    x: number,
    y: number,
    depth: number,
  ): void {
    const key = this.ensureSliceShadowTexture();
    if (!this.textures.exists(key)) return;
    const width = Math.max(12, image.displayWidth * 0.95);
    const shadow = this.add
      .image(x - 6, y + 3, key)
      .setOrigin(0.5, 0.5)
      .setScale(width / 64, (width * 0.36) / 32)
      .setAlpha(0.55)
      .setDepth(depth - 0.5);
    this.sliceObjects.push(shadow);
  }

  private ensureSliceShadowTexture(): string {
    if (this.textures.exists(SLICE_SHADOW_TEXTURE_KEY)) return SLICE_SHADOW_TEXTURE_KEY;
    const texture = this.textures.createCanvas(SLICE_SHADOW_TEXTURE_KEY, 64, 32);
    if (!texture) return SLICE_SHADOW_TEXTURE_KEY;
    const gradient = texture.context.createRadialGradient(32, 16, 2, 32, 16, 30);
    gradient.addColorStop(0, "rgba(10, 16, 26, 0.55)");
    gradient.addColorStop(0.55, "rgba(10, 16, 26, 0.3)");
    gradient.addColorStop(1, "rgba(10, 16, 26, 0)");
    texture.context.fillStyle = gradient;
    texture.context.fillRect(0, 0, 64, 32);
    texture.refresh();
    return SLICE_SHADOW_TEXTURE_KEY;
  }

  /** Mantiene un sprite por edificio y sitio de obra, con pivote y depth derivados del manifiesto. */
  private syncBuildingSprites(): void {
    if (!this.assetsReady || !this.projection?.economy) return;
    const qa = window.__landlordQaState;
    const economy = qa
      ? applyQaStateOverride(this.projection.economy, qa)
      : this.projection.economy;
    const view = this.cameras.main.worldView;
    /**
     * H2-01: el plan de sprites es puro y se construye recorriendo `economy.buildings` y
     * `economy.constructionSites` una vez cada uno, con su `footprintCells` real. Antes el scene
     * resolvía cada edificio buscando `parcel.buildingId === building.id`, que sólo publica el
     * primer edificio derivado: una parcela con dos edificios pintaba uno. Ahora la paridad
     * "sprites == entradas proyectadas renderizables" se sostiene por construcción y se prueba
     * en `building-sprites.test.ts`.
     */
    const plan = buildingSpritePlan(economy, {
      archetypeFor: (id, domainType) => this.buildingArchetypes.get(id) ?? domainType,
      resolveVisual: (archetype, domainType, state, orientation, stage) =>
        this.resolveBuildingVisual(archetype, domainType, state, orientation, stage),
    });
    const seen = new Set<string>();
    for (const placement of plan) {
      const center = gridToScreen(footprintVisualCenter(placement.cells), this.layout);
      const sprite = this.ensureBuildingSprite(
        placement.id,
        placement.textureKey,
        placement.asset,
        { kind: placement.entityKind, id: placement.entityId },
      );
      sprite.setPosition(center.x, center.y);
      sprite.setScale(
        spriteScaleForDomainFootprint(placement.asset, placement.cells, this.layout.tileWidth),
      );
      sprite.setDepth(depthForFootprintCells(placement.cells) + placement.depthBias);
      sprite.setAlpha(placement.alpha);
      sprite.setVisible(this.isInViewport(center.x, center.y, view, 96));
      seen.add(placement.id);
    }
    for (const [id, sprite] of this.buildingSprites) {
      if (seen.has(id)) continue;
      sprite.destroy();
      this.buildingSprites.delete(id);
    }
    // Los rótulos se reconcilian sobre el mismo plan: sólo edificios con sprite real y terminado.
    this.syncBuildingSignage(plan);
    // V.d-UX.S · la marca de mejora lee el mismo plan: nunca sobre una obra, un dañado o un ardiendo.
    this.syncFacadeMarks(plan);
    // V.j.6: acota la memoria de variantes; expulsa LRU lo que no está en uso ni en el distrito
    // observado y elimina esas texturas de Phaser (se recargarán bajo demanda si vuelven a hacer falta).
    const inUseVariantKeys = plan
      .filter((placement) => placement.textureKey.startsWith("blender-variant-"))
      .map((placement) => placement.textureKey);
    const evicted = this.variantCache.settle(
      this.projection?.observedDistrictId ?? "unknown",
      inUseVariantKeys,
    );
    for (const key of evicted) this.textures.remove(key);
  }

  /**
   * Crea, actualiza y destruye las placas de señalización a partir del plan de sprites. La decisión
   * (qué tipos, qué estado, qué texto, qué anclaje) vive en `building-signage.ts` (pura y testeable);
   * aquí sólo se aplica el diff sobre el Map de placas y se coloca cada una DENTRO de la caja visible
   * de su sprite, sobre la fachada / volumen administrativo, nunca flotando sobre el solar.
   *
   * La placa es no interactiva (nunca se llama a setInteractive), así que no intercepta los clicks
   * del edificio, la parcela ni la carretera. Su depth es el del sprite + 1: queda por encima de su
   * propio edificio pero por debajo de los indicadores de mundo (1e6) y de la UI DOM.
   */
  private syncBuildingSignage(plan: readonly SignagePlanInput[]): void {
    const previous = new Map<string, BuildingSignageEntry>();
    for (const [id, plaque] of this.buildingSignage) previous.set(id, plaque.entry);
    const { next, removed } = reconcileBuildingSignage(previous, plan, this.signageLocale);
    for (const id of removed) {
      this.buildingSignage.get(id)?.container.destroy();
      this.buildingSignage.delete(id);
    }
    for (const [id, entry] of next) {
      const sprite = this.buildingSprites.get(id);
      if (!sprite) continue;
      let plaque = this.buildingSignage.get(id);
      if (!plaque) {
        const label = this.add.text(0, 0, entry.text, {
          resolution: 2,
          fontFamily: "Inter, system-ui, sans-serif",
          fontSize: `${SIGNAGE_BASE_FONT_PX}px`,
          fontStyle: "bold",
          color: SIGNAGE_PLATE_TEXT,
        });
        const plate = this.add.graphics();
        const container = this.add.container(0, 0, [plate, label]);
        plaque = { container, plate, label, sprite, entry };
        this.buildingSignage.set(id, plaque);
        this.redrawSignagePlate(plaque);
      } else {
        plaque.sprite = sprite;
        if (plaque.entry.text !== entry.text) {
          plaque.label.setText(entry.text);
          this.redrawSignagePlate(plaque);
        }
      }
      plaque.entry = entry;
      // Anclaje integrado normalizado → mundo, derivado del pivote y del tamaño visible del sprite.
      // Acompaña al sprite al moverse, escalarse o cambiar de orientación (se recalcula cada sync).
      const x = sprite.x + (entry.anchor.x - sprite.originX) * sprite.displayWidth;
      const y = sprite.y + (entry.anchor.y - sprite.originY) * sprite.displayHeight;
      plaque.container.setPosition(x, y);
      plaque.container.setDepth(sprite.depth + SIGNAGE_DEPTH_BIAS);
    }
    this.syncSignageFrame();
  }

  /** Dibuja el fondo + borde fino cálido alrededor del texto, centrado en el anclaje. */
  private redrawSignagePlate(plaque: SignagePlaque): void {
    const banner = plaque.entry.plateStyle === "banner";
    const padX = banner ? SIGNAGE_PAD_X_BANNER : SIGNAGE_PAD_X;
    const padY = banner ? SIGNAGE_PAD_Y_BANNER : SIGNAGE_PAD_Y;
    const w = plaque.label.width + padX * 2;
    const h = plaque.label.height + padY * 2;
    plaque.plate.clear();
    plaque.plate.fillStyle(SIGNAGE_PLATE_BG, SIGNAGE_PLATE_BG_ALPHA);
    plaque.plate.fillRoundedRect(-w / 2, -h / 2, w, h, 3);
    plaque.plate.lineStyle(1, SIGNAGE_PLATE_BORDER, 0.9);
    plaque.plate.strokeRoundedRect(-w / 2, -h / 2, w, h, 3);
    plaque.label.setPosition(-plaque.label.width / 2, -plaque.label.height / 2);
  }

  /**
   * Escala la placa con el edificio (con un mínimo de legibilidad en pantalla) y decide si se pinta.
   * Tres tramos: zoom de juego (≥1) → todas; vista global (0,85–1) → densidad adaptativa, sólo
   * servicios públicos + seleccionado + bajo el cursor; por debajo de 0,85 → ninguna. Se llama cada
   * frame: el zoom cambia el tamaño aparente y el viewport sin necesidad de una nueva proyección.
   */
  private syncSignageFrame(): void {
    if (this.buildingSignage.size === 0) return;
    const view = this.cameras.main.worldView;
    const zoom = this.cameras.main.zoom;
    const zoomOk = zoom >= SIGNAGE_MIN_ZOOM;
    const dense = zoom >= SIGNAGE_DENSE_MIN_ZOOM;
    const selectedIds = dense ? null : this.selectedSignageIds();
    const minWorldScale = SIGNAGE_MIN_ONSCREEN_FONT_PX / (SIGNAGE_BASE_FONT_PX * zoom);
    for (const plaque of this.buildingSignage.values()) {
      const relative = Phaser.Math.Clamp(
        plaque.sprite.displayHeight / SIGNAGE_NOMINAL_HEIGHT_PX,
        0.6,
        1.5,
      );
      const scale = Math.min(Math.max(relative, minWorldScale), SIGNAGE_MAX_SCALE);
      plaque.container.setScale(scale);
      const salient =
        dense ||
        plaque.entry.salience === "public_service" ||
        (selectedIds?.has(plaque.entry.id) ?? false) ||
        this.hoveredSignageId === plaque.entry.id;
      const visible =
        zoomOk && salient && this.isInViewport(plaque.container.x, plaque.container.y, view, 48);
      if (plaque.container.visible !== visible) plaque.container.setVisible(visible);
    }
  }

  /**
   * Placas que merecen verse aunque el mapa esté lejos porque el jugador está mirando ese objeto.
   * `selectionTarget` ya es una identidad resuelta fuera del render; aquí sólo se traduce a la clave
   * estable del plan de sprites (`building:<id>`). Una facility agrupa edificios: se destacan todos.
   */
  private selectedSignageIds(): Set<string> {
    const target = this.selectionTarget;
    if (target?.kind === "building") return new Set([`building:${target.buildingId}`]);
    if (target?.kind !== "facility") return new Set<string>();
    const facility = this.projection?.facilities.find((entry) => entry.id === target.facilityId);
    return new Set((facility?.buildingIds ?? []).map((id) => `building:${id}`));
  }

  /** Cambia el idioma de los rótulos sin regenerar arte ni tocar la simulación. */
  public setSignageLocale(locale: string): void {
    this.signageLocale = resolveSignageLocale(locale);
    this.syncBuildingSprites();
  }

  /**
   * Prioriza el asset Blender del archetype resuelto por el adapter; si no existe, cae al procedural
   * del tipo de dominio. Un edificio nunca desaparece por falta de un Blender: el fallback sostiene
   * la cadena `simulation → projection → archetype → Blender si existe → procedural fallback`.
   *
   * H2-02 · la cadena vive en `resolveBuildingVisual` (helper puro de `building-sprites.ts`); aquí
   * sólo se inyectan los bundles registrados y el estado de `this.textures`, así que los tipos
   * del catálogo se pueden probar sin levantar la escena.
   */
  private resolveBuildingVisual(
    archetype: string,
    domainType: string,
    state: BuildingAssetState,
    orientation: BuildingPhysicalOrientation = 0,
    stage: ConstructionStage | null = null,
  ): { key: string; asset: BuildingAssetV2 } | null {
    return resolveBuildingVisual(archetype, domainType, state, {
      blenderBundle: ASSETS_BLENDER,
      proceduralBundle: ASSETS,
      textureExists: (key) => this.textures.exists(key),
      azimuth: SCENE_AZIMUTH,
      orientation,
      stage,
      resolveVariant: (type, vState, vOrientation, vStage) => {
        const variant = resolveBuildingVariant(
          type,
          vState,
          vOrientation,
          vStage,
          this.buildingVisualMood,
        );
        if (!variant) return null;
        const key = variantTextureKey(type, vState, vOrientation, vStage, this.buildingVisualMood);
        this.ensureVariantTexture(
          key,
          variant.image.src,
          decodedTextureBytes(variant.image.width, variant.image.height),
          this.projection?.observedDistrictId ?? "unknown",
        );
        if (!this.textures.exists(key)) return null;
        return { key, asset: variantAsAsset(type, variant) };
      },
    });
  }

  /** V.j.6: carga perezosa por distrito; el arranque no carga el catálogo (D-102). */
  /**
   * D-111.2 cierre FASE 3 · coloca las muestras candidata QA. La carga de texturas es la misma vía
   * perezosa de `ensureVariantTexture` (`load.image` + `load.start()` post-boot), pero el registro es
   * propio: ninguna de estas imágenes entra en el cache de variantes ni cuenta en el presupuesto de
   * memoria del catálogo. El rótulo bajo cada sprite es lo que distingue la muestra QA de un edificio
   * que la partida haya generado de verdad.
   */
  private placeCandidateQaItems(items: readonly CandidateQaPlacement[]): void {
    if (this.sceneDestroyed) return;
    let pendingUrl = false;
    for (const item of items) {
      if (this.candidateQaSamples.has(item.name)) continue;
      const key = `qa-candidate-${item.name}`;
      if (!this.textures.exists(key)) {
        pendingUrl = true;
        this.load.image(key, item.url);
      }
    }
    // FINAL-ASSET-QA 2.3 · sin sustituciones silenciosas: si la variante pedida no carga se
    // registra quién falló y con qué URL, nunca se deja el hueco sin decirlo.
    this.load.once("loaderror", (file: { key: string; src: string }) => {
      if (!file.key.startsWith("qa-candidate-")) return;
      this.candidateQaLoadErrors.push(
        `${file.key.slice("qa-candidate-".length)}: PNG no cargó (${file.src})`,
      );
    });
    const placeAll = (): void => {
      if (this.sceneDestroyed) return;
      for (const item of items) {
        if (this.candidateQaSamples.has(item.name)) continue;
        const key = `qa-candidate-${item.name}`;
        if (!this.textures.exists(key)) {
          if (!this.candidateQaLoadErrors.some((entry) => entry.startsWith(`${item.name}:`))) {
            this.candidateQaLoadErrors.push(
              `${item.name}: la textura no llegó a existir (${item.url})`,
            );
          }
          continue;
        }
        const center = gridToScreen(footprintCenter(item.cell, item.footprint), this.layout);
        const sprite = this.add.image(center.x, center.y, key);
        const origin = originFromPivot({ pivot: item.pivot });
        const scale = spriteScaleFor(
          { pixelsPerMeter: item.pixelsPerMeter },
          this.layout.tileWidth,
        );
        sprite.setOrigin(origin.x, origin.y);
        sprite.setScale(scale);
        sprite.setDepth(depthForAsset(item.cell, item.footprint));
        const label = this.add
          .text(center.x, sprite.y + sprite.displayHeight * (1 - sprite.originY) + 14, item.label, {
            resolution: 2,
            fontFamily: "monospace",
            fontSize: "13px",
            color: "#ffd9a0",
            backgroundColor: "#0b1422cc",
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5, 0)
          .setDepth(2_000_000);
        const identity = organizationIdentityFor(item.organizationIdentityId);
        const badge = visibleOrganizationBadge(item.organizationBadges ?? []);
        if (badge) {
          const graphics = this.add.graphics();
          const color = Phaser.Display.Color.HexStringToColor(identity.color).color;
          const size = organizationBadgeWorldSize(badge, scale, this.cameras.main.zoom);
          const halfHeight = (size * badge.heightPixels) / Math.max(1, badge.widthPixels) / 2;
          graphics.fillStyle(color, 1);
          graphics.lineStyle(Math.max(1, size * 0.08), 0xf4ead8, 0.95);
          if (identity.emblem === "triangle") {
            graphics.fillTriangle(0, halfHeight, -size / 2, -halfHeight, size / 2, -halfHeight);
            graphics.strokeTriangle(0, halfHeight, -size / 2, -halfHeight, size / 2, -halfHeight);
          } else {
            const diamond = [
              new Phaser.Math.Vector2(0, -size / 2),
              new Phaser.Math.Vector2(size / 2, 0),
              new Phaser.Math.Vector2(0, size / 2),
              new Phaser.Math.Vector2(-size / 2, 0),
            ];
            graphics.fillPoints(diamond, true);
            graphics.strokePoints(diamond, true);
          }
          graphics.setPosition(
            sprite.x + (badge.anchor.x - sprite.originX) * sprite.displayWidth,
            sprite.y + (badge.anchor.y - sprite.originY) * sprite.displayHeight,
          );
          graphics.setDepth(sprite.depth + 2);
          this.candidateQaBadges.set(item.name, {
            graphics,
            sprite,
            badge,
            identityId: identity.id,
            baseSize: size,
          });
        }
        this.candidateQaObjects.set(item.name, { sprite, label });
        this.candidateQaSamples.set(item.name, {
          name: item.name,
          textureKey: key,
          cell: { ...item.cell },
          x: Math.round(sprite.x),
          y: Math.round(sprite.y),
          scale,
          label: item.label,
          visible: sprite.visible && label.visible,
          organizationIdentityId: identity.id,
          organizationEmblem: identity.emblem,
          organizationBadgeCount: badge ? 1 : 0,
        });
      }
    };
    if (pendingUrl) {
      this.load.once("complete", placeAll);
      if (!this.load.isLoading()) this.load.start();
    } else {
      placeAll();
    }
  }

  private clearCandidateQaItems(): void {
    for (const { sprite, label } of this.candidateQaObjects.values()) {
      sprite.destroy();
      label.destroy();
    }
    for (const { graphics } of this.candidateQaBadges.values()) graphics.destroy();
    for (const sample of this.candidateQaSamples.values()) this.textures.remove(sample.textureKey);
    this.candidateQaObjects.clear();
    this.candidateQaBadges.clear();
    this.candidateQaSamples.clear();
    this.candidateQaLoadErrors = [];
  }

  private refreshCandidateQaItems(): void {
    for (const entry of this.candidateQaBadges.values()) {
      const size = organizationBadgeWorldSize(
        entry.badge,
        entry.sprite.scaleX,
        this.cameras.main.zoom,
      );
      entry.graphics.setScale(size / Math.max(0.001, entry.baseSize));
    }
  }

  private ensureVariantTexture(key: string, src: string, bytes: number, districtId: string): void {
    if (this.textures.exists(key)) {
      this.variantCache.recordLoad(key, bytes, districtId);
      return;
    }
    if (this.pendingVariantTextures.has(key)) return;
    this.pendingVariantTextures.set(key, { bytes, districtId });
    this.load.image(key, src);
    this.load.once("complete", () => {
      if (this.sceneDestroyed) return;
      for (const [pendingKey, meta] of [...this.pendingVariantTextures]) {
        if (!pendingKey.includes(`blender-variant-${this.buildingVisualMood}-`)) {
          this.pendingVariantTextures.delete(pendingKey);
          if (this.textures.exists(pendingKey)) this.textures.remove(pendingKey);
          continue;
        }
        if (this.textures.exists(pendingKey)) {
          this.variantCache.recordLoad(pendingKey, meta.bytes, meta.districtId);
          this.pendingVariantTextures.delete(pendingKey);
        }
      }
      this.syncBuildingSprites();
    });
    if (!this.load.isLoading()) this.load.start();
  }

  private ensureBuildingSprite(
    id: string,
    key: string,
    asset: BuildingAssetV2,
    target: { kind: "building" | "construction"; id: string },
  ): Phaser.GameObjects.Image {
    let sprite = this.buildingSprites.get(id);
    if (!sprite) {
      sprite = this.add.image(0, 0, key);
      sprite.setInteractive({ useHandCursor: true });
      sprite.on("pointerup", (pointer: Phaser.Input.Pointer) => {
        if (!pointer.leftButtonReleased()) return;
        const picked = sprite?.getData("entityTarget") as
          { kind: "building" | "construction"; id: string } | undefined;
        if (picked) {
          this.suppressGroundPick = true;
          this.entityPickedListener?.(picked);
        }
        pointer.event.stopPropagation?.();
      });
      this.buildingSprites.set(id, sprite);
    } else if (sprite.texture.key !== key) {
      sprite.setTexture(key);
    }
    const origin = originFromPivot(asset);
    sprite.setOrigin(origin.x, origin.y);
    sprite.setData("entityTarget", target);
    return sprite;
  }

  private buildScreenCenterCache(): void {
    for (let y = 0; y < this.layout.mapHeight; y += 1) {
      for (let x = 0; x < this.layout.mapWidth; x += 1) {
        this.screenCenters[y * this.layout.mapWidth + x] = gridToScreen({ x, y }, this.layout);
      }
    }
  }

  private screenCenter(cell: GridCell): ScreenPoint {
    return this.screenCenters[cell.y * this.layout.mapWidth + cell.x]!;
  }

  private updateBlitterPositions(): void {
    const structures = this.projection?.structures ?? [];
    /**
     * V.k.1 · la proyección también publica a los agentes propios de otros distritos (el jugador
     * conoce su propio roster); `cell` es local a su distrito, así que sólo se pinta lo que está
     * físicamente en el distrito observado.
     */
    const agents = (this.projection?.agents ?? []).filter(
      (agent) => agent.districtId === this.projection?.observedDistrictId && !agent.atBase,
    );
    const view = this.cameras.main.worldView;
    if (this.structureBlitter) {
      while (this.structureBobs.length < structures.length) {
        this.structureBobs.push(this.structureBlitter.create(0, 0));
      }
      this.structureBobs.forEach((bob, index) => {
        const structure = structures[index];
        if (!structure) {
          if (bob.visible) bob.setVisible(false);
          return;
        }
        const center = this.screenCenter(structure.cell);
        if (!this.isInViewport(center.x, center.y, view, 16)) {
          if (bob.visible) bob.setVisible(false);
          return;
        }
        bob.setPosition(center.x - 8, center.y - 10);
        if (!bob.visible) bob.setVisible(true);
      });
    }
    if (this.agentBlitter) {
      while (this.agentBobs.length < agents.length)
        this.agentBobs.push(this.agentBlitter.create(0, 0));
      this.agentBobs.forEach((bob, index) => {
        const agent = agents[index];
        if (!agent) {
          if (bob.visible) bob.setVisible(false);
          return;
        }
        /**
         * V.k.3 · el cuadrado de 4 px era la única señal de un agente del roster; con la cuadrilla
         * ya horneada se clavaba sobre la persona. Cae cuando el agente tiene sprite propio, salvo
         * si está herido o muerto: el clip no puede decir eso y el jugador sí necesita saberlo.
         */
        if (this.crewSprites.has(agent.id) && !AGENT_STATE_TINTS[agent.state ?? ""]) {
          if (bob.visible) bob.setVisible(false);
          return;
        }
        const center = this.screenCenter(agent.cell);
        if (!this.isInViewport(center.x, center.y, view, 4)) {
          if (bob.visible) bob.setVisible(false);
          return;
        }
        bob.setPosition(center.x - 2, center.y - 8);
        const tint =
          AGENT_STATE_TINTS[agent.state ?? ""] ??
          (agent.specialty === "enforcer"
            ? 0xd95757
            : agent.specialty === "maintenance_technician"
              ? 0xb48ead
              : agent.organizationId === "org_00000002"
                ? 0xd97757
                : 0x8fcae7);
        bob.setTint(tint);
        if (!bob.visible) bob.setVisible(true);
      });
    }
  }

  private isInViewport(x: number, y: number, view: Phaser.Geom.Rectangle, margin: number): boolean {
    return (
      x + margin >= view.x &&
      x - margin <= view.right &&
      y + margin >= view.y &&
      y - margin <= view.bottom
    );
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.rightButtonDown()) {
      this.dragStart = {
        x: pointer.x,
        y: pointer.y,
        scrollX: this.cameras.main.scrollX,
        scrollY: this.cameras.main.scrollY,
      };
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    this.updateSignageHover(pointer);
    if (!this.dragStart || !pointer.isDown) return;
    const camera = this.cameras.main;
    const dx = (pointer.x - this.dragStart.x) / camera.zoom;
    const dy = (pointer.y - this.dragStart.y) / camera.zoom;
    camera.setScroll(this.dragStart.scrollX - dx, this.dragStart.scrollY - dy);
  }

  /**
   * Densidad adaptativa · qué edificio está bajo el cursor. Se resuelve contra los bounds reales del
   * sprite (la silueta pintada, no sólo la huella en el suelo) y sin hacer interactiva ninguna placa,
   * así que el puntero sigue sin robarle clicks al mapa. `syncSignageFrame` lo lee al frame siguiente.
   */
  private updateSignageHover(pointer: Phaser.Input.Pointer): void {
    if (this.buildingSignage.size === 0) return;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    let bestId: string | null = null;
    let bestDepth = -Infinity;
    for (const [id, plaque] of this.buildingSignage) {
      const bounds = plaque.sprite.getBounds();
      if (
        world.x < bounds.x ||
        world.x > bounds.x + bounds.width ||
        world.y < bounds.y ||
        world.y > bounds.y + bounds.height
      )
        continue;
      if (plaque.sprite.depth <= bestDepth) continue;
      bestDepth = plaque.sprite.depth;
      bestId = id;
    }
    this.hoveredSignageId = bestId;
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.rightButtonReleased()) {
      this.dragStart = null;
      return;
    }
    if (this.suppressGroundPick) {
      this.suppressGroundPick = false;
      return;
    }
    const camera = this.cameras.main;
    const world = camera.getWorldPoint(pointer.x, pointer.y);
    const selected = pickGridCell(
      {
        x: world.x,
        y: world.y,
      },
      this.layout,
    );
    /**
     * V.d-7C · en modo colocación el puntero NO crea geometría: resuelve la candidata legal más
     * cercana y manda su identidad a React. La cercanía se calcula con la misma función pura que usa
     * la ficha, así que el scene no decide ninguna regla de elegibilidad.
     */
    if (selected && this.placementTarget && this.placementTarget.candidates.length > 0) {
      const candidateId = nearestCandidateToCell(this.placementTarget.candidates, selected);
      if (candidateId) {
        this.placementCandidateListener?.(candidateId);
        return;
      }
    }
    this.selectedCell = selected;
    this.drawOverlay();
    this.debugText?.setText(this.debugLabel());
    if (selected) {
      const value = { ...selected };
      this.events.emit("cell-picked", value);
      this.cellPickedListener?.(value);
    }
  }

  private handleWheel(
    pointer: Phaser.Input.Pointer,
    _gameObjects: Phaser.GameObjects.GameObject[],
    deltaX: number,
    deltaY: number,
  ): void {
    void deltaX;
    void _gameObjects;
    const camera = this.cameras.main;
    const nextZoom = Phaser.Math.Clamp(camera.zoom - deltaY * 0.001, 0.5, 2.5);
    const before = camera.getWorldPoint(pointer.x, pointer.y);
    camera.setZoom(nextZoom);
    // `getWorldPoint` reads Phaser's camera matrix, which is refreshed during pre-render. Refresh it
    // here as well so the second sample observes the new zoom within this wheel event.
    camera.preRender();
    const after = camera.getWorldPoint(pointer.x, pointer.y);
    camera.scrollX += before.x - after.x;
    camera.scrollY += before.y - after.y;
    // Apply bounds now; the next render must not introduce a delayed clamp/jump.
    camera.preRender();
    this.drawOverlay();
    this.debugText?.setText(this.debugLabel());
  }

  /**
   * V.d-UX · indicadores de mundo (spec §9). Sólo asuntos espaciales y accionables, en orden de
   * prioridad: incendio/colapso > mantenimiento crítico > obra sin cuadrilla. Se reconstruyen
   * únicamente cuando cambia su firma —no hay un nodo por edificio ni un rebuild por tick— y su
   * visibilidad depende del zoom: los críticos siempre, el resto a partir de 0,7.
   */
  private prefersReducedMotion(): boolean {
    return (
      typeof window !== "undefined" &&
      (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false)
    );
  }

  /**
   * V.d-UX.S · rasteriza los glifos que faltan del registro único de iconos. Es asíncrono porque
   * `registerImageTexture` decodifica la imagen; mientras no exista la textura el badge se pinta
   * sólo con su forma y tono, y al terminar el lote se fuerza un repintado para colocar el glifo.
   * Nunca se regenera por frame: la clave es (glifo, tono, tamaño) y se pide una sola vez.
   */
  private ensureGlyphTextures(
    used: ReadonlyArray<{ glyph: UiIconName; tone: StatusTone; onDark?: boolean }>,
  ): void {
    const missing = new Map<string, { glyph: UiIconName; tone: StatusTone; onDark: boolean }>();
    for (const entry of used) {
      const onDark = entry.onDark ?? false;
      const key = glyphTextureKey(entry.glyph, entry.tone, GLYPH_TEXTURE_PX, onDark);
      if (this.textures.exists(key) || this.glyphRequests.has(key)) continue;
      missing.set(key, { ...entry, onDark });
    }
    if (missing.size === 0) return;
    for (const key of missing.keys()) this.glyphRequests.add(key);
    void Promise.all(
      [...missing.entries()].map(([key, entry]) =>
        this.registerImageTexture(
          key,
          glyphDataUri(entry.glyph, entry.tone, GLYPH_TEXTURE_PX, entry.onDark),
          GLYPH_TEXTURE_PX,
          GLYPH_TEXTURE_PX,
        ),
      ),
    ).then(() => {
      for (const key of missing.keys()) this.glyphRequests.delete(key);
      if (this.sceneDestroyed) return;
      this.indicatorSignature = "";
      this.parcelMarkSignature = "";
      this.syncWorldIndicators();
      this.syncParcelMarks();
      this.syncFacadeMarks(this.lastSpritePlan);
    });
  }

  private glyphImage(
    glyph: UiIconName,
    tone: StatusTone,
    px: number,
    onDark = false,
  ): Phaser.GameObjects.Image | null {
    const key = glyphTextureKey(glyph, tone, GLYPH_TEXTURE_PX, onDark);
    if (!this.textures.exists(key)) return null;
    return this.add.image(0, 0, key).setDisplaySize(px, px);
  }

  private stopStatusTweens(): void {
    for (const tween of this.statusTweens) tween.stop();
    this.statusTweens = [];
  }

  private pulse(object: Phaser.GameObjects.Container): void {
    if (this.prefersReducedMotion()) return;
    const tween = this.tweens.add({
      targets: object,
      scale: { from: 1, to: 1.14 },
      duration: STATUS_PULSE_MS / 2,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
    this.statusTweens.push(tween);
  }

  private syncWorldIndicators(): void {
    const economy = this.projection?.economy;
    if (!economy) {
      this.indicatorLayer?.setVisible(false);
      return;
    }
    /** La lista la decide `deriveWorldIndicators` (pura y probada); aquí sólo se pinta. */
    const indicators = deriveWorldIndicators(economy);
    /**
     * La firma cubre TODO lo visual y de comportamiento, no sólo la key: `delinquent → defaulted`
     * conserva el identificador lógico pero cambia kind, tono, forma y criticidad.
     */
    const signature = worldIndicatorsSignature(indicators);
    if (!this.indicatorLayer) {
      this.indicatorLayer = this.add.container(0, 0).setDepth(1_000_000);
    }
    if (signature === this.indicatorSignature) {
      this.indicatorLayer.setVisible(true);
      this.syncIndicatorVisibility();
      return;
    }
    this.indicatorSignature = signature;
    this.stopStatusTweens();
    this.indicatorLayer.removeAll(true);
    delete this.indicatorTooltip;
    this.indicatorLayer.setVisible(true);
    this.indicatorEntries = [];
    this.ensureGlyphTextures(indicators);
    for (const entry of indicators) {
      const center = gridToScreen(entry.cell, this.layout);
      const color = toneHex(entry.tone);
      const graphic = this.add.graphics();
      graphic.fillStyle(color, 0.95);
      graphic.lineStyle(2, 0x0c1220, 1);
      if (entry.critical) {
        graphic.beginPath();
        graphic.moveTo(0, -11);
        graphic.lineTo(9, 0);
        graphic.lineTo(0, 11);
        graphic.lineTo(-9, 0);
        graphic.closePath();
        graphic.fillPath();
        graphic.strokePath();
      } else {
        graphic.fillCircle(0, 0, 8);
        graphic.strokeCircle(0, 0, 8);
      }
      const children: Phaser.GameObjects.GameObject[] = [graphic];
      const glyph = this.glyphImage(entry.glyph, entry.tone, BADGE_GLYPH_PX);
      if (glyph) children.push(glyph);
      const hit = this.add.zone(0, 0, 28, 28).setInteractive({ useHandCursor: true });
      const tooltip = [entry.label, ...entry.detail].join("\n");
      hit.on("pointerover", () => this.showIndicatorTooltip(center, tooltip));
      hit.on("pointerout", () => this.indicatorTooltip?.setVisible(false));
      hit.on("pointerdown", () =>
        this.indicatorListener?.({
          parcelId: entry.parcelId,
          ...(entry.buildingId ? { buildingId: entry.buildingId } : {}),
          ...(entry.section ? { section: entry.section } : {}),
        }),
      );
      children.push(hit);
      const item = this.add.container(center.x, center.y, children);
      this.indicatorLayer.add(item);
      this.indicatorEntries.push({
        object: item,
        critical: entry.critical,
        key: entry.key,
        kind: entry.kind,
        glyph: entry.glyph,
        tone: entry.tone,
        label: entry.label,
      });
      if (entry.critical) this.pulse(item);
    }
    this.lastIndicatorZoom = this.cameras.main.zoom;
    this.syncIndicatorVisibility();
  }

  /**
   * V.d-UX.S · placas persistentes de carga. Una por parcela gravada, anclada en la esquina con
   * frente de calle. No interactivas: el hover se resuelve por hit-test en `syncStatusFrame`.
   */
  private syncParcelMarks(): void {
    const economy = this.projection?.economy;
    if (!economy) {
      this.parcelMarkLayer?.setVisible(false);
      return;
    }
    const plan = parcelMarkPlan(economy, this.assetStatusIndex());
    const signature = plan
      .map((entry) => `${entry.id}:${entry.kind}:${entry.tone}:${entry.detail.join("|")}`)
      .join("\u0001");
    if (!this.parcelMarkLayer) {
      this.parcelMarkLayer = this.add.container(0, 0).setDepth(PARCEL_MARK_DEPTH);
    }
    if (signature === this.parcelMarkSignature) {
      this.parcelMarkLayer.setVisible(true);
      return;
    }
    this.parcelMarkSignature = signature;
    const previous = new Map<string, ParcelMarkEntry>();
    for (const [id, mark] of this.parcelMarks) previous.set(id, mark.entry);
    const { next, removed } = reconcileParcelMarks(previous, plan);
    for (const id of removed) {
      this.parcelMarks.get(id)?.container.destroy();
      this.parcelMarks.delete(id);
    }
    this.ensureGlyphTextures(
      plan.map((entry) => ({ glyph: entry.glyph, tone: entry.tone, onDark: true })),
    );
    for (const entry of next.values()) {
      const center = gridToScreen(entry.cell, this.layout);
      let mark = this.parcelMarks.get(entry.id);
      const glyph = this.glyphImage(entry.glyph, entry.tone, PLATE_GLYPH_PX, true);
      if (!mark) {
        const plate = this.add.graphics();
        const container = this.add.container(center.x, center.y, [plate]);
        mark = {
          container,
          plate,
          glyph: null,
          entry,
          bounds: { x: 0, y: 0, width: 0, height: 0 },
        };
        this.parcelMarks.set(entry.id, mark);
        this.parcelMarkLayer.add(container);
      }
      mark.entry = entry;
      mark.container.setPosition(center.x, center.y);
      if (mark.glyph) mark.glyph.destroy();
      mark.glyph = glyph;
      const width = PLATE_GLYPH_PX + PARCEL_MARK_PAD_X * 2;
      const height = PLATE_GLYPH_PX + PARCEL_MARK_PAD_Y * 2;
      mark.plate.clear();
      mark.plate.fillStyle(0x10161f, 0.82);
      mark.plate.fillRoundedRect(-width / 2, -height / 2, width, height, 3);
      mark.plate.lineStyle(1.5, toneHex(entry.tone), 1);
      mark.plate.strokeRoundedRect(-width / 2, -height / 2, width, height, 3);
      if (glyph) mark.container.add(glyph);
      mark.bounds = {
        x: center.x - width / 2,
        y: center.y - height / 2,
        width,
        height,
      };
    }
    this.parcelMarkLayer.setVisible(true);
  }

  /**
   * V.d-UX.S · marca de mejora en fachada. Mismo patrón que los rótulos pero en módulo aparte:
   * mini-placa verde con el glifo de mejora, no interactiva, y un destello único al aparecer.
   */
  private syncFacadeMarks(plan: readonly SignagePlanInput[]): void {
    this.lastSpritePlan = plan;
    const economy = this.projection?.economy;
    if (!economy) return;
    const entries = facadeMarkPlan(plan, economy, this.assetStatusIndex());
    const previous = new Map<string, FacadeMarkEntry>();
    for (const [id, mark] of this.facadeMarks) previous.set(id, mark.entry);
    const { next, created, removed } = reconcileFacadeMarks(previous, entries);
    for (const id of removed) {
      this.facadeMarks.get(id)?.container.destroy();
      this.facadeMarks.delete(id);
    }
    this.ensureGlyphTextures(
      entries.map(() => ({
        glyph: "upgrade" as UiIconName,
        tone: "upgrade" as StatusTone,
        onDark: true,
      })),
    );
    for (const entry of next.values()) {
      const sprite = this.buildingSprites.get(`building:${entry.buildingId}`);
      if (!sprite) continue;
      let mark = this.facadeMarks.get(entry.id);
      if (!mark) {
        const plate = this.add.graphics();
        const container = this.add.container(0, 0, [plate]);
        mark = { container, plate, glyph: null, sprite, entry };
        this.facadeMarks.set(entry.id, mark);
      }
      mark.sprite = sprite;
      mark.entry = entry;
      if (!mark.glyph) {
        const glyph = this.glyphImage("upgrade", "upgrade", PLATE_GLYPH_PX, true);
        if (glyph) {
          mark.glyph = glyph;
          mark.container.add(glyph);
        }
      }
      const size = PLATE_GLYPH_PX + PARCEL_MARK_PAD_Y * 2;
      mark.plate.clear();
      mark.plate.fillStyle(0x10161f, 0.82);
      mark.plate.fillRoundedRect(-size / 2, -size / 2, size, size, 3);
      mark.plate.lineStyle(1.5, STATUS_COLORS.upgrade, 1);
      mark.plate.strokeRoundedRect(-size / 2, -size / 2, size, size, 3);
      const x = sprite.x + (entry.anchor.x - sprite.originX) * sprite.displayWidth;
      const y = sprite.y + (entry.anchor.y - sprite.originY) * sprite.displayHeight;
      mark.container.setPosition(x, y);
      mark.container.setDepth(sprite.depth + FACADE_MARK_DEPTH_BIAS);
      if (created.some((candidate) => candidate.id === entry.id) && !this.prefersReducedMotion()) {
        const shine = this.tweens.add({
          targets: mark.container,
          scale: { from: 1.5, to: 1 },
          alpha: { from: 0.2, to: 1 },
          duration: STATUS_SHINE_MS,
          ease: "Cubic.easeOut",
        });
        this.statusTweens.push(shine);
      }
    }
  }

  /**
   * Visibilidad por zoom y viewport de placas y marcas, más el hover manual de las placas. Se llama
   * cada frame porque el zoom y el paneo cambian sin que llegue una proyección nueva.
   */
  private syncStatusFrame(): void {
    const zoom = this.cameras.main.zoom;
    const view = this.cameras.main.worldView;
    const selectedBuildingId =
      this.selectionTarget?.kind === "building" ? this.selectionTarget.buildingId : null;
    for (const mark of this.parcelMarks.values()) {
      const visible =
        zoom >= PARCEL_MARK_MIN_ZOOM &&
        this.isInViewport(mark.container.x, mark.container.y, view, 32);
      if (mark.container.visible !== visible) mark.container.setVisible(visible);
    }
    for (const mark of this.facadeMarks.values()) {
      const selected = selectedBuildingId === mark.entry.buildingId;
      const minZoom = selected ? FACADE_MARK_SELECTED_MIN_ZOOM : FACADE_MARK_MIN_ZOOM;
      const visible =
        zoom >= minZoom && this.isInViewport(mark.container.x, mark.container.y, view, 32);
      if (mark.container.visible !== visible) mark.container.setVisible(visible);
      const scale = Phaser.Math.Clamp(
        mark.sprite.displayHeight / SIGNAGE_NOMINAL_HEIGHT_PX,
        0.6,
        1.5,
      );
      mark.container.setScale(scale);
    }
    this.updateParcelMarkHover();
  }

  /** Hit-test manual, como `updateSignageHover`: tooltip sin crear una capa interactiva nueva. */
  private updateParcelMarkHover(): void {
    const pointer = this.input.activePointer;
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    let best: ParcelMark | null = null;
    for (const mark of this.parcelMarks.values()) {
      if (!mark.container.visible) continue;
      const { x, y, width, height } = mark.bounds;
      if (world.x < x || world.x > x + width || world.y < y || world.y > y + height) continue;
      if (!best || mark.container.depth > best.container.depth) best = mark;
    }
    const id = best?.entry.id ?? null;
    if (id === this.hoveredParcelMarkId) return;
    this.hoveredParcelMarkId = id;
    if (!best) {
      this.indicatorTooltip?.setVisible(false);
      return;
    }
    this.showIndicatorTooltip(
      { x: best.container.x, y: best.container.y },
      [best.entry.label, ...best.entry.detail].join("\n"),
    );
  }

  private syncIndicatorVisibility(): void {
    const showSecondary = this.lastIndicatorZoom >= 0.7;
    for (const entry of this.indicatorEntries)
      entry.object.setVisible(entry.critical || showSecondary);
  }

  private showIndicatorTooltip(center: { x: number; y: number }, label: string): void {
    if (!this.indicatorLayer) return;
    if (!this.indicatorTooltip) {
      this.indicatorTooltip = this.add
        .text(0, 0, "", {
          fontFamily: "Inter, system-ui, sans-serif",
          fontSize: "12px",
          color: "#f7f1df",
          backgroundColor: "#0c1220",
          padding: { x: 6, y: 4 },
        })
        .setDepth(1);
      this.indicatorLayer.add(this.indicatorTooltip);
    }
    this.indicatorTooltip
      .setText(label)
      .setPosition(center.x + 12, center.y - 30)
      .setVisible(true);
  }

  /**
   * Hook observacional para la regresión Playwright de cámara. Sólo existe con `?cameraTest=1` y no
   * participa en input, reglas ni estado autoritativo: los eventos siguen atravesando Phaser.
   */
  private installCameraTestHook(): void {
    if (new URLSearchParams(window.location.search).get("cameraTest") !== "1") return;
    const camera = this.cameras.main;
    const api: CameraTestApi = {
      configure: (next) => {
        camera.setZoom(next.zoom);
        camera.setScroll(next.scrollX, next.scrollY);
        camera.preRender();
        this.drawOverlay();
      },
      getCamera: () => ({
        zoom: camera.zoom,
        scrollX: camera.scrollX,
        scrollY: camera.scrollY,
      }),
      getCellScreenPoint: (cell) => {
        camera.preRender();
        const world = gridToScreen(cell, this.layout);
        const screen = camera.matrixCombined.transformPoint(world.x, world.y);
        return { x: screen.x, y: screen.y };
      },
      getEntityScreenPoint: (id) => {
        const sprite =
          this.buildingSprites.get(id) ??
          this.buildingSprites.get(`building:${id}`) ??
          this.buildingSprites.get(`site:${id}`);
        if (!sprite) return null;
        camera.preRender();
        const screen = camera.matrixCombined.transformPoint(sprite.x, sprite.y);
        return { x: screen.x, y: screen.y };
      },
      getWorldPoint: (point) => {
        camera.preRender();
        const world = camera.getWorldPoint(point.x, point.y);
        return { x: world.x, y: world.y };
      },
      listSignage: () =>
        [...this.buildingSignage.entries()].map(([id, plaque]) => ({
          id,
          text: plaque.entry.text,
          x: plaque.container.x,
          y: plaque.container.y,
          visible: plaque.container.visible,
          salience: plaque.entry.salience,
          hovered: this.hoveredSignageId === id,
        })),
      getSelectedCell: () => (this.selectedCell ? { ...this.selectedCell } : null),
      centerOnCell: (cell) => {
        // Phaser hace zoom sobre el centro del viewport: el scroll es el mundo del borde
        // superior izquierdo sin escalar, así que el centro cae en scroll + tamaño/2.
        const world = gridToScreen(cell, this.layout);
        camera.setScroll(world.x - camera.width / 2, world.y - camera.height / 2);
        camera.preRender();
      },
      injectProjection: (projection) => {
        this.setProjection(projection);
      },
      setSelectionTarget: (target) => {
        this.setSelectionTarget(target);
      },
      getProjection: () => this.projection,
      placeCandidateQa: (items) => {
        this.placeCandidateQaItems(items);
      },
      listCandidateQa: () => [...this.candidateQaSamples.values()],
      listCandidateQaErrors: () => [...this.candidateQaLoadErrors],
      clearCandidateQa: () => this.clearCandidateQaItems(),
      refreshCandidateQa: () => this.refreshCandidateQaItems(),
      setVisualMood: (mood) => this.setVisualMood(mood),
      groundPixelSha256: async () => {
        const texture = this.textures.get(TILE_TEXTURE_KEY) as Phaser.Textures.CanvasTexture;
        const canvas = texture.getSourceImage() as HTMLCanvasElement;
        const pixels = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
        const digest = await crypto.subtle.digest("SHA-256", pixels.data);
        return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
      },
      listScenery: () => {
        camera.preRender();
        const view = camera.worldView;
        const layers: Array<{
          layer: string;
          total: number;
          enCuadre: number;
          visibles: number;
          /**
           * Visible ∩ en cuadro: lo que el fotograma realmente pinta. `enCuadre` solo mide geometría y
           * `visibles` solo mide el flag del renderizador; cada sprite del dressing se enciende con
           * `isInViewport(x, y, worldView, 96)`, así que ninguna de las dos por separado dice qué se ve.
           * `texturas` se cuenta sobre `pintados`, no sobre `enCuadre`: la prueba de que una textura
           * aparece en el PNG exige que esté dibujada.
           */
          pintados: number;
          texturas: Record<string, number>;
        }> = [];
        const collect = (layer: string, sprites: Iterable<Phaser.GameObjects.Image>) => {
          const texturas: Record<string, number> = {};
          let total = 0;
          let enCuadre = 0;
          let visibles = 0;
          let pintados = 0;
          for (const sprite of sprites) {
            total += 1;
            if (sprite.visible) visibles += 1;
            if (
              sprite.x < view.x ||
              sprite.x > view.right ||
              sprite.y < view.y ||
              sprite.y > view.bottom
            ) {
              continue;
            }
            enCuadre += 1;
            if (!sprite.visible) continue;
            pintados += 1;
            const key = sprite.texture.key;
            texturas[key] = (texturas[key] ?? 0) + 1;
          }
          layers.push({ layer, total, enCuadre, visibles, pintados, texturas });
        };
        const ground = this.textures.exists(TILE_TEXTURE_KEY)
          ? (this.textures.get(TILE_TEXTURE_KEY).getSourceImage() as HTMLCanvasElement)
          : null;
        collect("vehiculos_aparcados", this.parkedVehicleSprites.values());
        collect("peatones_ambientales", this.ambientActorSprites.values());
        collect(
          "cuadrillas",
          [...this.crewSprites.values()].map((entry) => entry.image),
        );
        collect("mobiliario_calle", this.streetFurnitureSprites.values());
        collect("mobiliario_espacio_publico", this.publicSpaceFurnitureSprites.values());
        collect("adornos_parcela", this.parcelDressingSprites.values());
        collect("vegetacion", this.decorSprites);
        collect("fauna", this.wildlifeSprites.values());
        collect("patios", this.courtyardPropSprites.values());
        collect("marcas_viales", this.roadMarkingSprites);
        collect("limites_solares", this.parcelBoundarySprites.values());
        return {
          worldView: { x: view.x, y: view.y, width: view.width, height: view.height },
          buildings: [...this.buildingSprites.entries()].map(([id, sprite]) => ({
            id,
            x: sprite.x,
            y: sprite.y,
            texture: sprite.texture.key,
            scale: sprite.scaleX,
            visible: sprite.visible,
          })),
          layers,
          terrain: {
            textureKey: TILE_TEXTURE_KEY,
            baked: Boolean(ground),
            width: ground?.width ?? 0,
            height: ground?.height ?? 0,
            rebakes: this.groundRebakeCount,
            stage: String(this.terrainStage),
          },
        };
      },
      listIndicators: () =>
        this.indicatorEntries.map((entry) => {
          camera.preRender();
          const screen = camera.matrixCombined.transformPoint(entry.object.x, entry.object.y);
          return {
            key: entry.key,
            kind: entry.kind,
            critical: entry.critical,
            glyph: entry.glyph,
            tone: entry.tone,
            label: entry.label,
            visible: entry.object.visible,
            screen: { x: screen.x, y: screen.y },
          };
        }),
      listParcelMarks: () =>
        [...this.parcelMarks.values()].map((mark) => {
          camera.preRender();
          const screen = camera.matrixCombined.transformPoint(mark.container.x, mark.container.y);
          return {
            id: mark.entry.id,
            parcelId: mark.entry.parcelId,
            kind: mark.entry.kind,
            tone: mark.entry.tone,
            x: mark.container.x,
            y: mark.container.y,
            visible: mark.container.visible,
            screen: { x: screen.x, y: screen.y },
          };
        }),
      listFacadeMarks: () =>
        [...this.facadeMarks.values()].map((mark) => ({
          id: mark.entry.id,
          buildingId: mark.entry.buildingId,
          x: mark.container.x,
          y: mark.container.y,
          visible: mark.container.visible,
        })),
      getIndicatorTooltip: () => {
        const tooltip = this.indicatorTooltip;
        if (!tooltip) return null;
        return {
          visible: tooltip.visible,
          text: Array.isArray(tooltip.text) ? tooltip.text.join("\n") : String(tooltip.text),
        };
      },
    };
    window.__landlordCameraTest = api;
    const placementApi = () => {
      const target = this.placementTarget;
      const selected = target?.candidates.find((entry) => entry.id === target.selectedCandidateId);
      return {
        candidates: target?.candidates.length ?? 0,
        selectedId: target?.selectedCandidateId ?? null,
        selectedOrientation: selected?.orientation ?? null,
        ghostVisible: this.placementGhost?.visible ?? false,
        ghostCenter:
          this.placementGhost && this.placementGhost.visible
            ? { x: this.placementGhost.x, y: this.placementGhost.y }
            : null,
        selectedFootprint: selected ? selected.footprintCells.map((cell) => ({ ...cell })) : null,
        buildingType: target?.buildingType ?? null,
        parcelIds: target ? [...target.parcelIds] : [],
      };
    };
    window.__landlordPlacementTest = placementApi;
    /** Igual que el registro de texturas: `game.destroy()` avisa con DESTROY, no con SHUTDOWN. */
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      if (window.__landlordCameraTest === api) delete window.__landlordCameraTest;
      if (window.__landlordPlacementTest === placementApi) delete window.__landlordPlacementTest;
    });
  }
}

export const isometricSpikeGameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  /**
   * La UI React se superpone al canvas. Phaser escucha eventos de `window` por defecto para
   * detectar un `pointerup` que ocurra fuera del juego, pero eso también convertía los clicks de
   * un botón del panel contextual en una selección del terreno que hay debajo. El mapa sólo debe
   * recibir el input cuyo destino sea su propio canvas.
   */
  input: {
    windowEvents: false,
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: 640,
    height: 480,
  },
  backgroundColor: readVisualMood() === "day" ? "#2b3542" : "#101827",
  render: {
    antialias: true,
    roundPixels: false,
  },
  scene: [IsometricSpikeScene],
};
