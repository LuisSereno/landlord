import Phaser from "phaser";

type RendererMode = "2.5d" | "world3d";

type DiagnosticScene = {
  children?: { list?: unknown[] };
  sys?: { isActive?: () => boolean };
};

type DiagnosticWorld = { type?: string; meshes?: unknown[] };

type DiagnosticTextureSource = {
  image?: object | null;
  width?: number;
  height?: number;
  glTexture?: object | null;
  isCanvas?: boolean;
};

type DiagnosticTexture = { source?: DiagnosticTextureSource[] };

type DiagnosticGame = {
  canvas?: HTMLCanvasElement;
  scene?: { scenes?: DiagnosticScene[] };
  textures?: { list?: Record<string, DiagnosticTexture> };
  renderer?: { gl?: WebGLRenderingContext | WebGL2RenderingContext };
};

type ResourceSnapshot = {
  canvasConnected: boolean;
  documentCanvasCount: number;
  sceneCount: number;
  activeSceneCount: number;
  sceneChildren: number[];
  textureCount: number;
  textureSourceCount: number;
  textureCanvasCount: number;
  estimatedSourceBytes: number;
  world3dMeshCount: number;
  contextLost: boolean | null;
};

type RendererRecord = {
  id: number;
  mode: RendererMode;
  state: "mounted" | "destroyed";
  game: WeakRef<Phaser.Game>;
  textureObjects: WeakRef<object>[];
  sourceImages: WeakRef<object>[];
  glTextureWrappers: WeakRef<object>[];
  seenTextureObjects: WeakSet<object>;
  seenSourceImages: WeakSet<object>;
  seenGlTextureWrappers: WeakSet<object>;
  beforeDestroy: ResourceSnapshot | null;
  afterDestroy: ResourceSnapshot | null;
  lastObserved: ResourceSnapshot | null;
};

type CanvasPoolSnapshot = {
  count: number;
  freeCount: number;
  usedCount: number;
  freePixelBytes: number;
  usedPixelBytes: number;
  maxFreeWidth: number;
  maxFreeHeight: number;
};

type LifecycleApi = {
  register: (mode: RendererMode, game: Phaser.Game) => {
    beforeDestroy: () => void;
    afterDestroy: () => void;
  };
  sample: () => {
    records: Array<{
      id: number;
      mode: RendererMode;
      state: RendererRecord["state"];
      gameObjectAlive: boolean;
      beforeDestroy: ResourceSnapshot | null;
      afterDestroy: ResourceSnapshot | null;
      lastObserved: ResourceSnapshot | null;
      resources: { textureObjects: number; sourceImages: number; glTextureWrappers: number };
    }>;
    mountedCount: number;
    destroyedCount: number;
    destroyedGameObjectsStillAlive: number[];
    documentCanvasCount: number;
    canvasPool: CanvasPoolSnapshot;
  };
};

declare global {
  interface Window {
    __landlordRendererLifecycleTest?: LifecycleApi;
  }
}

function readSnapshot(game: Phaser.Game): ResourceSnapshot {
  const inspectable = game as unknown as DiagnosticGame;
  const scenes = inspectable.scene?.scenes ?? [];
  const gl = inspectable.renderer?.gl;
  const worlds = scenes.flatMap((scene) => scene.children?.list ?? []) as DiagnosticWorld[];
  const textures = Object.values(inspectable.textures?.list ?? {});
  const textureSources = textures.flatMap((texture) => texture.source ?? []);
  const contextLost = gl ? gl.isContextLost() : null;

  return {
    canvasConnected: Boolean(inspectable.canvas?.isConnected),
    documentCanvasCount: document.querySelectorAll("canvas").length,
    sceneCount: scenes.length,
    activeSceneCount: scenes.filter((scene) => scene.sys?.isActive?.() === true).length,
    sceneChildren: scenes.map((scene) => scene.children?.list?.length ?? 0),
    textureCount: textures.length,
    textureSourceCount: textureSources.length,
    textureCanvasCount: textureSources.filter((source) => source.isCanvas).length,
    estimatedSourceBytes: textureSources.reduce(
      (total, source) => total + (source.width ?? 0) * (source.height ?? 0) * 4,
      0,
    ),
    world3dMeshCount: worlds.reduce(
      (total, world) => total + (world.type === "World3D" ? (world.meshes?.length ?? 0) : 0),
      0,
    ),
    contextLost,
  };
}

function trackTextureObjects(record: RendererRecord, game: Phaser.Game): void {
  const inspectable = game as unknown as DiagnosticGame;
  for (const texture of Object.values(inspectable.textures?.list ?? {})) {
    if (!record.seenTextureObjects.has(texture)) {
      record.seenTextureObjects.add(texture);
      record.textureObjects.push(new WeakRef(texture));
    }
    for (const source of texture.source ?? []) {
      if (source.image && !record.seenSourceImages.has(source.image)) {
        record.seenSourceImages.add(source.image);
        record.sourceImages.push(new WeakRef(source.image));
      }
      if (source.glTexture && !record.seenGlTextureWrappers.has(source.glTexture)) {
        record.seenGlTextureWrappers.add(source.glTexture);
        record.glTextureWrappers.push(new WeakRef(source.glTexture));
      }
    }
  }
}

function aliveCount(references: WeakRef<object>[]): number {
  return references.filter((reference) => reference.deref() !== undefined).length;
}

function currentSourceImages(game: Phaser.Game): object[] {
  const inspectable = game as unknown as DiagnosticGame;
  return Object.values(inspectable.textures?.list ?? {}).flatMap((texture) =>
    (texture.source ?? []).flatMap((source) => (source.image ? [source.image] : [])),
  );
}

function readCanvasPool(): CanvasPoolSnapshot {
  const canvasPool = Phaser.Display.Canvas.CanvasPool as unknown as {
    pool?: Array<{ parent?: unknown; canvas: HTMLCanvasElement }>;
  };
  const entries = canvasPool.pool ?? [];
  const free = entries.filter((entry) => !entry.parent);
  const used = entries.filter((entry) => Boolean(entry.parent));
  const pixelBytes = (entry: (typeof entries)[number]) =>
    entry.canvas.width * entry.canvas.height * 4;
  return {
    count: entries.length,
    freeCount: free.length,
    usedCount: used.length,
    freePixelBytes: free.reduce((total, entry) => total + pixelBytes(entry), 0),
    usedPixelBytes: used.reduce((total, entry) => total + pixelBytes(entry), 0),
    maxFreeWidth: Math.max(0, ...free.map((entry) => entry.canvas.width)),
    maxFreeHeight: Math.max(0, ...free.map((entry) => entry.canvas.height)),
  };
}

function lifecycleApi(): LifecycleApi | null {
  if (new URLSearchParams(window.location.search).get("cameraTest") !== "1") return null;
  if (window.__landlordRendererLifecycleTest) return window.__landlordRendererLifecycleTest;

  const records: RendererRecord[] = [];
  let nextId = 1;
  let totalDestroyedCount = 0;
  const api: LifecycleApi = {
    register(mode, game) {
      const record: RendererRecord = {
        id: nextId++,
        mode,
        state: "mounted",
        game: new WeakRef(game),
        textureObjects: [],
        sourceImages: [],
        glTextureWrappers: [],
        seenTextureObjects: new WeakSet(),
        seenSourceImages: new WeakSet(),
        seenGlTextureWrappers: new WeakSet(),
        beforeDestroy: null,
        afterDestroy: null,
        lastObserved: null,
      };
      records.push(record);
      return {
        beforeDestroy: () => {
          trackTextureObjects(record, game);
          record.beforeDestroy = readSnapshot(game);
        },
        afterDestroy: () => {
          trackTextureObjects(record, game);
          record.afterDestroy = readSnapshot(game);
          record.state = "destroyed";
          totalDestroyedCount += 1;
        },
      };
    },
    sample() {
      const liveGames = records.map((record) => ({ record, game: record.game.deref() }));
      const activeSourceImages = new Set<object>();
      for (const { record, game } of liveGames) {
        if (game) {
          trackTextureObjects(record, game);
          record.lastObserved = readSnapshot(game);
          for (const image of currentSourceImages(game)) activeSourceImages.add(image);
        }
      }
      const sampled = liveGames.map(({ record, game }) => {
        return {
          id: record.id,
          mode: record.mode,
          state: record.state,
          gameObjectAlive: game !== undefined,
          beforeDestroy: record.beforeDestroy,
          afterDestroy: record.afterDestroy,
          lastObserved: record.lastObserved,
          resources: {
            textureObjects: aliveCount(record.textureObjects),
            sourceImages: aliveCount(record.sourceImages),
            glTextureWrappers: aliveCount(record.glTextureWrappers),
            sourceImagesReusedByActiveRenderer: record.sourceImages.filter((reference) => {
              const image = reference.deref();
              return image !== undefined && activeSourceImages.has(image);
            }).length,
          },
        };
      });
      while (records.length > 8) {
        const oldest = records[0];
        if (
          !oldest ||
          oldest.game.deref() ||
          aliveCount(oldest.textureObjects) > 0 ||
          aliveCount(oldest.sourceImages) > 0 ||
          aliveCount(oldest.glTextureWrappers) > 0
        )
          break;
        records.shift();
      }
      return {
        records: sampled,
        mountedCount: records.filter((record) => record.state === "mounted").length,
        destroyedCount: totalDestroyedCount,
        destroyedGameObjectsStillAlive: sampled
          .filter((record) => record.state === "destroyed" && record.gameObjectAlive)
          .map((record) => record.id),
        documentCanvasCount: document.querySelectorAll("canvas").length,
        canvasPool: readCanvasPool(),
      };
    },
  };
  window.__landlordRendererLifecycleTest = api;
  return api;
}

export function trackRendererLifecycle(
  mode: RendererMode,
  game: Phaser.Game,
): { beforeDestroy: () => void; afterDestroy: () => void } {
  const api = lifecycleApi();
  return api?.register(mode, game) ?? { beforeDestroy: () => {}, afterDestroy: () => {} };
}
