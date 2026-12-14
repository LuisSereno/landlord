import { useEffect, useMemo, useRef, useState } from "react";
import Phaser from "phaser";
import type { ViewProjectionV3 } from "@landlord/shared";
import { projectWorld3DPilot } from "./district-pilot-adapter";
import { trackRendererLifecycle } from "../isometric/render-lifecycle-diagnostics";
import {
  World3DDistrictScene,
  type PilotEntityPick,
  type World3DDistrictControls,
} from "./World3DDistrictScene";

type Props = {
  projection: ViewProjectionV3;
  selectedEntityId: string | null;
  onPick: (target: PilotEntityPick) => void;
  onUnavailable: () => void;
};

declare global {
  interface Window {
    __landlordWorld3DTest?: {
      projectCell: (cell: { x: number; y: number }) => { x: number; y: number } | null;
      ready: () => boolean;
    };
  }
}

function webglProbe(): boolean {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
  if (!context) return false;
  (context as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}

export function World3DDistrictPilot({
  projection,
  selectedEntityId,
  onPick,
  onUnavailable,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<World3DDistrictControls | null>(null);
  const model = useMemo(() => projectWorld3DPilot(projection), [projection]);
  const modelRef = useRef(model);
  const selectedEntityIdRef = useRef(selectedEntityId);
  const handlersRef = useRef({ onPick, onUnavailable });
  const [metrics, setMetrics] = useState<{ meshCount: number; drawCalls: number } | null>(null);

  useEffect(() => {
    modelRef.current = model;
    if (model) controlsRef.current?.update(model);
  }, [model]);

  useEffect(() => {
    handlersRef.current = { onPick, onUnavailable };
  }, [onPick, onUnavailable]);

  useEffect(() => {
    controlsRef.current?.select(selectedEntityId);
    selectedEntityIdRef.current = selectedEntityId;
  }, [selectedEntityId]);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("cameraTest") !== "1") return undefined;
    window.__landlordWorld3DTest = {
      projectCell: (cell) => controlsRef.current?.projectCell(cell) ?? null,
      ready: () => controlsRef.current !== null,
    };
    return () => {
      delete window.__landlordWorld3DTest;
    };
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    const initialModel = modelRef.current;
    if (!host || !initialModel) return undefined;
    if (!webglProbe()) {
      handlersRef.current.onUnavailable();
      return undefined;
    }

    let disposed = false;
    const scene = new World3DDistrictScene({
      model: initialModel,
      onCreated: (controls) => {
        if (disposed) return;
        controlsRef.current = controls;
        controls.update(modelRef.current ?? initialModel);
        controls.select(selectedEntityIdRef.current);
        const nextMetrics = controls.getMetrics();
        setMetrics({ meshCount: nextMetrics.meshCount, drawCalls: nextMetrics.drawCalls });
      },
      onPick: (target) => handlersRef.current.onPick(target),
    });

    let game: Phaser.Game;
    try {
      game = new Phaser.Game({
        type: Phaser.WEBGL,
        parent: host,
        width: 960,
        height: 540,
        backgroundColor: "#263345",
        scene: [scene],
        banner: false,
        audio: { noAudio: true },
        scale: { mode: Phaser.Scale.NONE, width: 960, height: 540 },
      });
    } catch {
      handlersRef.current.onUnavailable();
      return undefined;
    }
    const lifecycle = trackRendererLifecycle("world3d", game);

    const canvas = game.canvas;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      handlersRef.current.onUnavailable();
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    const refresh = window.setInterval(() => {
      const current = controlsRef.current;
      if (!current) return;
      const nextMetrics = current.getMetrics();
      setMetrics({ meshCount: nextMetrics.meshCount, drawCalls: nextMetrics.drawCalls });
    }, 1000);

    return () => {
      disposed = true;
      window.clearInterval(refresh);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      controlsRef.current = null;
      lifecycle.beforeDestroy();
      game.destroy(true);
      lifecycle.afterDestroy();
    };
  }, []);

  if (!model) {
    return <p role="status">La proyección todavía no publica datos para el barrio observado.</p>;
  }

  return (
    <section
      className="world3d-district-pilot"
      aria-label={`Barrio World3D: ${model.districtName}`}
      data-selected-entity-id={selectedEntityId ?? ""}
    >
      <div className="world3d-district-header">
        <div>
          <strong>{model.districtName} · World3D experimental</strong>
          <span>Geometría proxy de la proyección; las acciones siguen en el HUD compartido.</span>
        </div>
        <span data-testid="world3d-district-metrics">
          {metrics
            ? `${metrics.meshCount} mallas · ${metrics.drawCalls} draw calls`
            : "Preparando WebGL…"}
        </span>
      </div>
      <div
        ref={hostRef}
        className="world3d-district-canvas"
        data-testid="world3d-district-canvas"
      />
      <p className="world3d-district-help">
        Arrastra para orbitar; Mayús y arrastre para desplazar; rueda para zoom; pulsa una parcela o
        edificio para abrir el inspector compartido.
      </p>
    </section>
  );
}
