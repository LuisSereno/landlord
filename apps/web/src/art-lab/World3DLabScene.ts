import Phaser from "phaser";

export type World3DLabMetrics = {
  renderer: string;
  meshCount: number;
  lightCount: number;
  drawCalls: number;
  renderTargetWidth: number;
  renderTargetHeight: number;
  estimatedRenderTargetBytes: number;
  cameraAzimuth: number;
  cameraDistance: number;
};

export type World3DLabControls = {
  rotate: (radians: number) => void;
  zoom: (direction: -1 | 1) => void;
  getMetrics: () => World3DLabMetrics;
};

type World3DLabSceneOptions = {
  onWorldCreated: (controls: World3DLabControls) => void;
};

const WIDTH = 640;
const HEIGHT = 360;

/** Prototipo visual aislado: sus cajas no representan assets finales ni estado de dominio. */
export class World3DLabScene extends Phaser.Scene {
  private readonly onWorldCreated: World3DLabSceneOptions["onWorldCreated"];
  private world?: Phaser.GameObjects.World3D;
  private azimuth = 0.68;
  private distance = 10;
  private pointerX: number | null = null;
  private meshCount = 0;

  constructor(options: World3DLabSceneOptions) {
    super("world3d-lab");
    this.onWorldCreated = options.onWorldCreated;
  }

  create(): void {
    const world = this.add.world3D(WIDTH / 2, HEIGHT / 2, WIDTH, HEIGHT);
    this.world = world;
    world.setBackgroundColor(0x263345);
    world.setAmbientColor(0x6a7280);
    world.setDirectionalLight(-0.45, -1, -0.3, 0xffe6bf, 1.15);

    this.addMesh(world.addPlane(0, -0.08, 0, 24, 20).setTint(0x718267));

    // Volúmenes de calle y edificios vecinos para dar escala al bloque cívico.
    this.addMesh(world.addBox(-5.4, 0.8, -2.5, 2.8, 1.6, 2.4).setTint(0x8292a2));
    this.addMesh(world.addBox(5.1, 1.2, -3.2, 2.6, 2.4, 2.8).setTint(0x66788a));
    this.addMesh(world.addBox(5.8, 0.65, 3.8, 3, 1.3, 2.4).setTint(0x8c7c69));

    // Ayuntamiento de prueba: proxy geométrico explícito, no modelo Blender aprobado.
    this.addMesh(world.addBox(0, 1.25, 0, 4.2, 2.5, 3.5).setTint(0xd0b28a));
    this.addMesh(world.addBox(0, 3, 0.15, 2.25, 1.15, 2.1).setTint(0x71839a));
    this.addMesh(world.addBox(0, 3.78, 0.15, 1.5, 0.42, 1.45).setTint(0xd7bd90));

    // Luz puntual cálida para comprobar iluminación local y orientación del volumen.
    world.addLight(2.4, 4.6, 3.4, 8, 0xffbd73, 1.4);
    world.addLight(-2.2, 2.2, 2.8, 4.5, 0x9bc7ff, 0.55);
    this.positionCamera();

    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      this.pointerX = pointer.x;
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, () => {
      this.pointerX = null;
    });
    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (this.pointerX === null || !pointer.isDown) return;
      this.azimuth += (pointer.x - this.pointerX) * 0.008;
      this.pointerX = pointer.x;
      this.positionCamera();
    });
    this.input.on(
      Phaser.Input.Events.POINTER_WHEEL,
      (_pointer: Phaser.Input.Pointer, _objects: Phaser.GameObjects.GameObject[], _dx: number, dy: number) => {
        this.distance = Phaser.Math.Clamp(this.distance + dy * 0.008, 7, 18);
        this.positionCamera();
      },
    );

    this.onWorldCreated({
      rotate: (radians) => {
        this.azimuth += radians;
        this.positionCamera();
      },
      zoom: (direction) => {
        this.distance = Phaser.Math.Clamp(this.distance + direction, 7, 18);
        this.positionCamera();
      },
      getMetrics: () => {
        const gl = (this.game.canvas.getContext("webgl2") ??
          this.game.canvas.getContext("webgl")) as WebGLRenderingContext | null;
        return {
          renderer: gl ? gl.getParameter(gl.RENDERER) : "WebGL activo",
          meshCount: this.meshCount,
          lightCount: world.lights.length,
          drawCalls: world.drawCalls,
          renderTargetWidth: WIDTH,
          renderTargetHeight: HEIGHT,
          // Estimación RGBA8 del target de World3D; no incluye buffers ni texturas internas.
          estimatedRenderTargetBytes: WIDTH * HEIGHT * 4,
          cameraAzimuth: this.azimuth,
          cameraDistance: this.distance,
        };
      },
    });
  }

  private addMesh<T>(mesh: T): T {
    this.meshCount += 1;
    return mesh;
  }

  private positionCamera(): void {
    if (!this.world) return;
    this.world.camera.setPosition(
      Math.sin(this.azimuth) * this.distance,
      this.distance * 0.62,
      Math.cos(this.azimuth) * this.distance,
    );
    this.world.camera.lookAt(0, 1.1, 0);
  }
}
