import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import {
  effectiveSpeedFeedback,
  nextSimulationSpeed,
  SIMULATION_SPEEDS,
  SimulationSpeedControl,
} from "./game-hud";

describe("avance rápido del HUD", () => {
  it("recorre todas las velocidades y vuelve a 1×", () => {
    expect(SIMULATION_SPEEDS.map(nextSimulationSpeed)).toEqual([2, 4, 8, 16, 1]);
  });

  it("identifica la velocidad solicitada y sólo publica una efectiva con desvío material", () => {
    expect(effectiveSpeedFeedback(8, 7.7)).toBeNull();
    expect(effectiveSpeedFeedback(8, 6)).toBe("Solicitada 8× · efectiva 6.0×");
    const markup = renderToStaticMarkup(
      <SimulationSpeedControl speed={8} effectiveSpeed={6} onChange={() => undefined} />,
    );
    expect(markup).toContain('aria-label="Velocidad solicitada 8×. Pulsar para cambiar a 16×"');
    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain("Solicitada 8× · efectiva 6.0×");
  });
});
