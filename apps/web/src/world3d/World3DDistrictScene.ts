import Phaser from "phaser";
import type { PilotCell, World3DPilotModel } from "./district-pilot-adapter";

export type PilotEntityPick =
  | { kind: "building"; id: string }
  | { kind: "construction"; id: string }
  | { kind: "parcel"; id: string };

export type World3DDistrictControls = {
  update: (model: World3DPilotModel) => void;
  select: (entityId: string | null) => void;
  projectCell: (cell: PilotCell) => { x: number; y: number } | null;
  getMetrics: () => { meshCount: number; drawCalls: number; renderTargetBytes: number };
};

type Options = {
  model: World3DPilotModel;
  onCreated: (controls: World3DDistrictControls) => void;
  onPick: (target: PilotEntityPick) => void;
};

const WIDTH = 960;
const HEIGHT = 540;
const CELL = 1.35;
const GRID_MID = 31.5;

const typeColors: Record<string, number> = {
  courtyard_home: 0xa6a27f,
  row_house: 0xb9a17f,
  apartment_block: 0x9b927f,
  mixed_tenement: 0xb08e71,
  workshop: 0x8a836f,
  warehouse: 0x797e78,
  cement_plant: 0x9a927f,
  brickworks: 0x9b6551,
  steelworks: 0x6f7782,
  cleaning_depot: 0x82806f,
  town_hall: 0xcbb58f,
  school_block: 0xc1aa83,
  clinic: 0xa9b8b2,
  police_station: 0x768699,
  fire_station: 0xa85b4b,
  market_hall: 0xc19a58,
  headquarters: 0x788da5,
};

function cellCenter(cell: PilotCell) {
  return { x: (cell.x - GRID_MID) * CELL, z: (cell.y - GRID_MID) * CELL };
}

function buildingColor(type: string, state: World3DPilotModel["buildings"][number]["state"]) {
  if (state === "burning") return 0xb64d32;
  if (state === "ruin") return 0x56514c;
  if (state === "collapse_pending") return 0x9c613b;
  return typeColors[type] ?? 0xb9a17f;
}

function structuralKey(model: World3DPilotModel) {
  return JSON.stringify({
    roads: model.roads,
    parcels: model.parcels.map(({ id, cells, disposition, ownerOrganizationId }) => [
      id,
      cells,
      disposition,
      ownerOrganizationId,
    ]),
    publicSpaces: model.publicSpaces,
    buildings: model.buildings.map(({ id, type, floors, footprintCells }) => [
      id,
      type,
      floors,
      footprintCells,
    ]),
    constructionSites: model.constructionSites.map(({ id, type, footprintCells }) => [
      id,
      type,
      footprintCells,
    ]),
  });
}

/** Prototipo de barrio: geometría proxy derivada exclusivamente de la proyección del Worker. */
export class World3DDistrictScene extends Phaser.Scene {
  private model: World3DPilotModel;
  private readonly onCreated: Options["onCreated"];
  private readonly onPick: Options["onPick"];
  private world?: Phaser.GameObjects.World3D;
  private meshesByEntity = new Map<string, Phaser.GameObjects.Mesh3D[]>();
  private entityColors = new Map<string, number>();
  private entityAtCell = new Map<string, PilotEntityPick>();
  private geometryKey = "";
  private selectedEntityId: string | null = null;
  private azimuth = 0.68;
  private distance = 79;
  private pointerStart: { x: number; y: number; button: number; shift: boolean } | null = null;
  private meshCount = 0;

  constructor(options: Options) {
    super("world3d-district-pilot");
    this.model = options.model;
    this.onCreated = options.onCreated;
    this.onPick = options.onPick;
  }

  create(): void {
    const world = this.add.world3D(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT);
    this.world = world;
    world.setBackgroundColor(0x263345);
    world.setAmbientColor(0x747b83);
    world.setDirectionalLight(-0.45, -1, -0.3, 0xffe6bf, 1.05);
    world.camera.setOrthographic(106, 0.1, 240);
    this.drawDistrict();
    this.positionCamera();

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      this.pointerStart = {
        x: pointer.x,
        y: pointer.y,
        button: pointer.button,
        shift: pointer.event.shiftKey,
      };
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, (pointer: Phaser.Input.Pointer) => {
      const start = this.pointerStart;
      this.pointerStart = null;
      if (!start || Math.hypot(pointer.x - start.x, pointer.y - start.y) > 5) return;
      if (start.button !== 0) return;
      this.pickCell(pointer.x, pointer.y);
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      const start = this.pointerStart;
      if (!start || !pointer.isDown) return;
      const dx = pointer.x - start.x;
      const dy = pointer.y - start.y;
      if (start.button === 0 && !start.shift) this.azimuth += dx * 0.006;
      else {
        this.world?.camera.moveRight(-dx * 0.025);
        this.world?.camera.moveUp(dy * 0.025);
      }
      this.pointerStart = { ...start, x: pointer.x, y: pointer.y };
      this.positionCamera();
    });
    this.input.on(
      Phaser.Input.Events.POINTER_WHEEL,
      (
        _pointer: Phaser.Input.Pointer,
        _objects: Phaser.GameObjects.GameObject[],
        _dx: number,
        dy: number,
      ) => {
        this.distance = Phaser.Math.Clamp(this.distance + dy * 0.035, 54, 118);
        this.positionCamera();
      },
    );

    this.onCreated({
      update: (model) => {
        this.model = model;
        if (structuralKey(model) !== this.geometryKey) this.drawDistrict();
        else this.refreshDynamicColors();
      },
      select: (entityId) => {
        this.selectedEntityId = entityId;
        this.refreshDynamicColors();
      },
      projectCell: (cell) => {
        world.camera.update();
        const { x, z } = cellCenter(cell);
        const point = world.camera.project(x, 0.1, z);
        return point.z > 0 ? { x: point.x, y: point.y } : null;
      },
      getMetrics: () => ({
        meshCount: this.meshCount,
        drawCalls: world.drawCalls,
        renderTargetBytes: WIDTH * HEIGHT * 4,
      }),
    });
  }

  private drawDistrict(): void {
    const world = this.world;
    if (!world) return;
    for (const mesh of world.meshes.slice()) world.remove(mesh);
    this.meshesByEntity.clear();
    this.entityColors.clear();
    this.entityAtCell.clear();
    this.meshCount = 0;
    this.geometryKey = structuralKey(this.model);
    this.addMesh(world.addPlane(0, -0.06, 0, 88, 88).setTint(0x77836d));

    for (const parcel of this.model.parcels) {
      const color =
        parcel.disposition === "public"
          ? 0x7d8c71
          : parcel.disposition === "infrastructure"
            ? 0x727d84
            : parcel.ownerOrganizationId
              ? 0xa38d6e
              : 0x9aa583;
      this.entityColors.set(parcel.id, color);
      const pick = { kind: "parcel", id: parcel.id } as const;
      for (const cell of parcel.cells) {
        const { x, z } = cellCenter(cell);
        this.addEntityMesh(
          parcel.id,
          world.addBox(x, 0.015, z, CELL * 0.98, 0.035, CELL * 0.98).setTint(color),
        );
        this.entityAtCell.set(`${cell.x},${cell.y}`, pick);
      }
    }

    for (const space of this.model.publicSpaces) {
      for (const cell of space.cells) {
        const { x, z } = cellCenter(cell);
        this.addMesh(world.addBox(x, 0.045, z, CELL * 0.88, 0.04, CELL * 0.88).setTint(0x64855d));
      }
    }

    for (const cell of this.model.roads) {
      const { x, z } = cellCenter(cell);
      this.addMesh(world.addBox(x, 0.055, z, CELL * 0.9, 0.045, CELL * 0.9).setTint(0x444b54));
    }

    for (const building of this.model.buildings) {
      const color = buildingColor(building.type, building.state);
      this.entityColors.set(building.id, color);
      const height = 0.48 + Math.max(1, building.floors) * 0.48;
      const pick = { kind: "building", id: building.id } as const;
      for (const cell of building.footprintCells) {
        const { x, z } = cellCenter(cell);
        this.addEntityMesh(
          building.id,
          world.addBox(x, height / 2, z, CELL * 0.94, height, CELL * 0.94).setTint(color),
        );
        this.entityAtCell.set(`${cell.x},${cell.y}`, pick);
      }
    }

    for (const site of this.model.constructionSites) {
      const color = 0xc9ad71;
      this.entityColors.set(site.id, color);
      const height = 0.3 + Math.max(0, Math.min(1, site.progress)) * 1.3;
      const pick = { kind: "construction", id: site.id } as const;
      for (const cell of site.footprintCells) {
        const { x, z } = cellCenter(cell);
        this.addEntityMesh(
          site.id,
          world.addBox(x, height / 2, z, CELL * 0.8, height, CELL * 0.8).setTint(color),
        );
        this.entityAtCell.set(`${cell.x},${cell.y}`, pick);
      }
    }
    this.refreshDynamicColors();
  }

  private addMesh(mesh: Phaser.GameObjects.Mesh3D): void {
    this.meshCount += 1;
    void mesh;
  }

  private addEntityMesh(entityId: string, mesh: Phaser.GameObjects.Mesh3D): void {
    this.addMesh(mesh);
    const group = this.meshesByEntity.get(entityId) ?? [];
    group.push(mesh);
    this.meshesByEntity.set(entityId, group);
  }

  private refreshDynamicColors(): void {
    for (const building of this.model.buildings)
      this.entityColors.set(building.id, buildingColor(building.type, building.state));
    for (const site of this.model.constructionSites) {
      const height = 0.3 + Math.max(0, Math.min(1, site.progress)) * 1.3;
      const meshes = this.meshesByEntity.get(site.id) ?? [];
      for (const mesh of meshes) {
        mesh.setPosition(mesh.x, height / 2, mesh.z);
        mesh.setSize(CELL * 0.8, height, CELL * 0.8);
      }
    }
    for (const [id, meshes] of this.meshesByEntity) {
      const color =
        id === this.selectedEntityId ? 0xf2c14e : (this.entityColors.get(id) ?? 0xffffff);
      for (const mesh of meshes) mesh.setTint(color);
    }
  }

  private pickCell(screenX: number, screenY: number): void {
    const world = this.world;
    if (!world) return;
    world.camera.update();
    const ray = world.camera.getRay(screenX, screenY);
    if (Math.abs(ray.direction.y) < 0.0001) return;
    const distance = (0 - ray.origin.y) / ray.direction.y;
    if (distance < 0) return;
    const worldX = ray.origin.x + ray.direction.x * distance;
    const worldZ = ray.origin.z + ray.direction.z * distance;
    const cell = {
      x: Math.round(worldX / CELL + GRID_MID),
      y: Math.round(worldZ / CELL + GRID_MID),
    };
    const target = this.entityAtCell.get(`${cell.x},${cell.y}`);
    if (target) this.onPick(target);
  }

  private positionCamera(): void {
    const world = this.world;
    if (!world) return;
    world.camera.setPosition(
      Math.sin(this.azimuth) * this.distance,
      this.distance * 0.78,
      Math.cos(this.azimuth) * this.distance,
    );
    world.camera.lookAt(0, 0, 0);
  }
}
