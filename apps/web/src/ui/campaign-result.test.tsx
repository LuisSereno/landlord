// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CampaignResult } from "./hubs";
import { economy } from "./status-fixtures";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

function campaignEconomy(verdict: "player" | "rival" | "draw") {
  return economy({
    campaign: {
      finished: true,
      currentMonth: 24,
      lengthMonths: 24,
      verdict,
      score: {
        player: {
          equity: 1200,
          cash: 700,
          parcels: 2,
          buildings: 1,
          occupiedUnits: 3,
          debt: 100,
        },
        rival: {
          equity: 1000,
          cash: 600,
          parcels: 1,
          buildings: 1,
          occupiedUnits: 2,
          debt: 200,
        },
      },
    },
  });
}

describe("resultado de campaña", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it.each([
    ["player", "Has ganado al rival"],
    ["rival", "El rival te ha superado"],
    ["draw", "Empate técnico"],
  ] as const)("presenta el veredicto %s con su marcador", (verdict, label) => {
    act(() => {
      root.render(<CampaignResult economy={campaignEconomy(verdict)} onClose={() => undefined} />);
    });

    expect(container.querySelector("h2")?.textContent).toContain(label);
    expect(container.querySelector("h2")?.textContent).toContain("24 meses");
    const rowValues = Object.fromEntries(
      Array.from(container.querySelectorAll("tbody tr")).map((row) => [
        row.querySelector("th")?.textContent,
        Array.from(row.querySelectorAll("td")).map((cell) => cell.textContent),
      ]),
    );
    expect(rowValues.Patrimonio).toEqual(["1200 u.", "1000 u."]);
    expect(rowValues.Caja).toEqual(["700 u.", "600 u."]);
    expect(rowValues.Parcelas).toEqual(["2", "1"]);
    expect(rowValues.Edificios).toEqual(["1", "1"]);
    expect(rowValues["Unidades ocupadas"]).toEqual(["3", "2"]);
  });

  it("permite seguir jugando al cerrar el resultado", () => {
    const onClose = vi.fn();
    act(() => {
      root.render(<CampaignResult economy={campaignEconomy("player")} onClose={onClose} />);
    });

    act(() => {
      (container.querySelector("button") as HTMLButtonElement).click();
    });

    expect(onClose).toHaveBeenCalledOnce();
  });

  it("no aparece durante una campaña activa ni si falta el score", () => {
    const active = campaignEconomy("player");
    active.campaign.finished = false;
    act(() => {
      root.render(<CampaignResult economy={active} onClose={() => undefined} />);
    });
    expect(container.querySelector('[aria-label="Resultado de la campaña"]')).toBeNull();

    active.campaign.finished = true;
    active.campaign.score = null;
    act(() => {
      root.render(<CampaignResult economy={active} onClose={() => undefined} />);
    });
    expect(container.querySelector('[aria-label="Resultado de la campaña"]')).toBeNull();
  });
});
