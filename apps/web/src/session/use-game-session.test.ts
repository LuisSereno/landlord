import { describe, expect, it } from "vitest";

import { commandFeedbackMessage, commandResultMessage } from "./use-game-session";

/**
 * P1-3 (playtest 2026-12-11): con el reloj en pausa el Worker no resuelve el comando hasta el
 * siguiente tick; el mensaje tiene que avisar de la cola en vez de quedarse en silencio.
 */
describe("commandFeedbackMessage", () => {
  it("marca una orden en cola mientras la simulación avanza", () => {
    expect(commandFeedbackMessage("running", "comprar parcela")).toContain("En cola");
    expect(commandFeedbackMessage("running", "comprar parcela")).toContain("siguiente tick");
  });

  it("marca una orden en cola durante la pausa y dice que espera a reanudar", () => {
    const message = commandFeedbackMessage("paused", "comprar parcela");
    expect(message).toContain("comprar parcela");
    expect(message).toContain("En cola");
    expect(message).toContain("reanudar");
  });

  it("sólo confirma una orden tras la respuesta aceptada del motor", () => {
    expect(
      commandResultMessage({ type: "RequestSucceeded", acceptedAtTick: 24 }, "parcela comprada"),
    ).toBe("Aceptado en el tick 24: parcela comprada");
  });

  it("identifica un rechazo del motor sin mostrarlo como éxito", () => {
    expect(
      commandResultMessage({ type: "RequestFailed", message: "Caja insuficiente" }, "comprar"),
    ).toBe("Rechazado: Caja insuficiente");
  });

  it("no interpreta una respuesta ajena al resultado como éxito o rechazo", () => {
    expect(commandResultMessage({ type: "RequestUnconfirmed" }, "comprar")).toContain(
      "Sin confirmar",
    );
  });
});
