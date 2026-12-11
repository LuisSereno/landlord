import { describe, expect, it } from "vitest";

import { commandFeedbackMessage } from "./use-game-session";

/**
 * P1-3 (playtest 2026-12-11): con el reloj en pausa el Worker no resuelve el comando hasta el
 * siguiente tick; el mensaje tiene que avisar de la cola en vez de quedarse en silencio.
 */
describe("commandFeedbackMessage", () => {
  it("devuelve el mensaje de éxito tal cual con la simulación en marcha", () => {
    expect(commandFeedbackMessage("running", "Parcela comprada")).toBe("Parcela comprada");
  });

  it("avisa de la cola cuando la simulación está en pausa", () => {
    const message = commandFeedbackMessage("paused", "Parcela comprada");
    expect(message).toContain("Parcela comprada");
    expect(message).toContain("En cola");
    expect(message).toContain("reanudar");
  });
});
