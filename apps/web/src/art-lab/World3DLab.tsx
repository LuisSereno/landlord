import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Phaser from "phaser";
import {
  World3DLabScene,
  type World3DLabBuildingInput,
  type World3DLabControls,
  type World3DLabMetrics,
} from "./World3DLabScene";
import type { ProjectedBuilding } from "../ui/types";

type World3DLabProps = {
  onWorldCreated: () => void;
  onWorldDestroyed: () => void;
  building?: World3DLabBuildingInput;
};

function webglProbe(): boolean {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl") ?? canvas.getContext("experimental-webgl");
  if (!context) return false;
  (context as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}

function World3DLabStage({ onWorldCreated, onWorldDestroyed, building }: World3DLabProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<World3DLabControls | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [metrics, setMetrics] = useState<World3DLabMetrics | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    if (!webglProbe()) {
      setUnavailable(true);
      return undefined;
    }

    let worldCreated = false;
    let disposed = false;
    let game: Phaser.Game | undefined;
    const scene = new World3DLabScene({
      ...(building ? { building } : {}),
      onWorldCreated: (controls) => {
        if (disposed) return;
        controlsRef.current = controls;
        worldCreated = true;
        onWorldCreated();
        setMetrics(controls.getMetrics());
      },
    });

    try {
      game = new Phaser.Game({
        type: Phaser.WEBGL,
        parent: host,
        width: 640,
        height: 360,
        backgroundColor: "#263345",
        scene: [scene],
        banner: false,
        audio: { noAudio: true },
        scale: { mode: Phaser.Scale.NONE, width: 640, height: 360 },
      });
    } catch {
      setUnavailable(true);
    }

    const refresh = window.setInterval(() => {
      const current = controlsRef.current;
      if (current) setMetrics(current.getMetrics());
    }, 500);

    return () => {
      disposed = true;
      window.clearInterval(refresh);
      controlsRef.current = null;
      game?.destroy(true);
      if (worldCreated) onWorldDestroyed();
    };
  }, [building, onWorldCreated, onWorldDestroyed]);

  return (
    <div className="world3d-lab-stage-wrap">
      {unavailable ? (
        <div className="world3d-lab-fallback" role="status" data-testid="world3d-fallback">
          <strong>WebGL no está disponible</strong>
          <span>World3D requiere WebGL. La ciudad principal conserva su render isométrico 2.5D.</span>
          <a href="/visual-catalog">Abrir el catálogo visual 2.5D</a>
        </div>
      ) : (
        <div
          className="world3d-lab-canvas"
          data-testid="world3d-canvas"
          ref={hostRef}
          aria-label="Prototipo World3D del Ayuntamiento"
        />
      )}
      <div className="world3d-lab-controls" aria-label="Controles de cámara 3D">
        <button
          type="button"
          onClick={() => controlsRef.current?.rotate(-0.35)}
          disabled={!metrics}
        >
          Girar izquierda
        </button>
        <button
          type="button"
          onClick={() => controlsRef.current?.rotate(0.35)}
          disabled={!metrics}
        >
          Girar derecha
        </button>
        <button type="button" onClick={() => controlsRef.current?.zoom(-1)} disabled={!metrics}>
          Acercar
        </button>
        <button type="button" onClick={() => controlsRef.current?.zoom(1)} disabled={!metrics}>
          Alejar
        </button>
      </div>
      <p className="world3d-lab-help">Arrastra sobre la escena o usa los controles. La rueda acerca o aleja.</p>
      {metrics && (
        <dl
          className="world3d-lab-metrics"
          data-testid="world3d-metrics"
          data-camera-azimuth={metrics.cameraAzimuth}
          data-camera-distance={metrics.cameraDistance}
        >
          <div>
            <dt>Renderer</dt>
            <dd>{metrics.renderer}</dd>
          </div>
          <div>
            <dt>Mallas / luces</dt>
            <dd>
              {metrics.meshCount} / {metrics.lightCount}
            </dd>
          </div>
          <div>
            <dt>Draw calls</dt>
            <dd>{metrics.drawCalls}</dd>
          </div>
          <div>
            <dt>Render target aprox.</dt>
            <dd>
              {metrics.renderTargetWidth}×{metrics.renderTargetHeight} ·{" "}
              {(metrics.estimatedRenderTargetBytes / 1024).toFixed(0)} KiB RGBA8
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

export function World3DBuildingPreview({ building }: { building: ProjectedBuilding }) {
  const [active, setActive] = useState(false);
  const [created, setCreated] = useState(0);
  const [destroyed, setDestroyed] = useState(0);
  const buildingKey = `${building.id}|${building.type}|${building.floors}|${building.state}|${building.footprintCells.map((cell) => `${cell.x},${cell.y}`).join(";")}`;
  const previewBuilding = useMemo<World3DLabBuildingInput>(
    () => ({
      buildingId: building.id,
      buildingType: building.type,
      floors: building.floors,
      footprintCells: building.footprintCells.map(({ x, y }) => ({ x, y })),
      state: building.state,
    }),
    // buildingKey representa los campos públicos que influyen en la maqueta geométrica.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [buildingKey],
  );
  const onWorldCreated = useCallback(() => setCreated((value) => value + 1), []);
  const onWorldDestroyed = useCallback(() => setDestroyed((value) => value + 1), []);

  return (
    <section
      className="world3d-building-preview"
      data-testid="world3d-building-preview"
      data-building-id={building.id}
    >
      <p className="eyebrow">Vista experimental · sólo lectura</p>
      <p>Maqueta derivada de huella, plantas y estado publicados para este edificio.</p>
      <button
        type="button"
        onClick={() => setActive((value) => !value)}
        aria-expanded={active}
        data-testid="world3d-building-toggle"
      >
        {active ? "Cerrar visor 3D" : "Abrir visor 3D del edificio"}
      </button>
      <p className="world3d-lifecycle" data-testid="world3d-building-lifecycle">
        Visores creados: {created} · destruidos: {destroyed}
      </p>
      {active && <World3DLabStage building={previewBuilding} onWorldCreated={onWorldCreated} onWorldDestroyed={onWorldDestroyed} />}
    </section>
  );
}

export function World3DLab() {
  const [active, setActive] = useState(false);
  const [created, setCreated] = useState(0);
  const [destroyed, setDestroyed] = useState(0);
  const onWorldCreated = useCallback(() => setCreated((value) => value + 1), []);
  const onWorldDestroyed = useCallback(() => setDestroyed((value) => value + 1), []);

  return (
    <section className="art-lab-section world3d-lab" aria-labelledby="world3d-lab-title">
      <article className="art-lab-card" data-testid="world3d-lab">
        <div className="art-lab-card-heading">
          <div>
            <p className="eyebrow">Experimental · QA only · does not alter gameplay</p>
            <h2 id="world3d-lab-title">World3D · bloque cívico</h2>
          </div>
          <span className="art-lab-status">Prototype</span>
        </div>
        <p>
          Escena pequeña construida con primitivas Phaser. El Ayuntamiento es una caja proxy para
          evaluar cámara e iluminación; no es el modelo Blender aprobado.
        </p>
        <div className="world3d-lab-lifecycle" data-testid="world3d-lifecycle">
          Mundos creados: {created} · destruidos: {destroyed}
        </div>
        <button
          type="button"
          onClick={() => setActive((value) => !value)}
          aria-expanded={active}
          data-testid="world3d-toggle"
        >
          {active ? "Cerrar laboratorio 3D" : "Activar laboratorio 3D"}
        </button>
        {active && (
          <World3DLabStage
            onWorldCreated={onWorldCreated}
            onWorldDestroyed={onWorldDestroyed}
          />
        )}
      </article>
    </section>
  );
}
