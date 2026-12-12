import { lazy, Suspense } from "react";

import type { ProjectedBuilding } from "./types";

/**
 * Mantiene Phaser fuera del grafo inicial de los paneles. Sólo la ruta optativa `?world3d=1`
 * descarga el módulo que crea el visor tridimensional.
 */
const World3DBuildingPreviewStage = lazy(async () => {
  const module = await import("../art-lab/World3DLab");
  return { default: module.World3DBuildingPreview };
});

export function World3DBuildingPreview({ building }: { building: ProjectedBuilding }) {
  return (
    <Suspense fallback={null}>
      <World3DBuildingPreviewStage building={building} />
    </Suspense>
  );
}
