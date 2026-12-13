// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ViewProjectionV3 } from "@landlord/shared";
import { CrewTransferSection } from "./hubs";
import { economy, PLAYER } from "./status-fixtures";
import type { GameActions } from "./types";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const ORIGIN = "district_00000001";
const DESTINATION = "district_00000002";
const UNREACHABLE = "district_00000003";
const calendar = {
  month: 1,
  day: 1,
  hour: 0,
  ticksPerMonth: 36_000,
  ticksPerDay: 1_200,
  daysPerMonth: 30,
};

function renderPortfolioHub({
  available = true,
  travel = null,
  assignedWorkOrderId = null,
  transferDestinations = [DESTINATION],
  transferCrew,
}: {
  available?: boolean;
  travel?: { toDistrictId: string; arriveAtTick: number } | null;
  assignedWorkOrderId?: string | null;
  transferDestinations?: string[];
  transferCrew: GameActions["transferCrew"];
}) {
  const e = economy({
    crews: [
      {
        id: "crew_00000001",
        organizationId: PLAYER,
        supervisorAgentId: "agent_00000001",
        workerAgentIds: ["agent_00000002", "agent_00000003"],
        assignedWorkOrderId,
        districtId: ORIGIN,
        travel,
        availableForTransfer: available,
        transferDestinationIds: transferDestinations,
      },
    ],
    constructionSites: assignedWorkOrderId
      ? [
          {
            id: assignedWorkOrderId,
            ownerOrganizationId: PLAYER,
            districtId: ORIGIN,
            buildingType: "workshop",
          },
        ]
      : [],
  });
  const projection = {
    observedDistrictId: ORIGIN,
    tick: 20,
    city: {
      districts: [
        { id: ORIGIN, name: "Barrio inicial" },
        { id: DESTINATION, name: "Barrio industrial" },
        { id: UNREACHABLE, name: "Barrio sin ruta" },
      ],
    },
    agents: [
      {
        id: "agent_00000001",
        organizationId: PLAYER,
        districtId: ORIGIN,
        state: travel ? "moving" : "idle",
        returningToBase: false,
      },
      {
        id: "agent_00000002",
        organizationId: PLAYER,
        districtId: ORIGIN,
        state: travel ? "moving" : "idle",
        returningToBase: false,
      },
      {
        id: "agent_00000003",
        organizationId: PLAYER,
        districtId: ORIGIN,
        state: travel ? "moving" : "idle",
        returningToBase: false,
      },
    ],
  } as unknown as ViewProjectionV3;
  const actions = {
    transferCrew,
  } as unknown as GameActions;
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <CrewTransferSection
        actions={actions}
        calendar={calendar}
        economy={e}
        projection={projection}
      />,
    );
  });
  return { container, root };
}

describe("gestión multidistrito de cuadrillas", () => {
  let root: Root | null = null;
  let container: HTMLElement | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    if (root) act(() => root!.unmount());
    root = null;
    container?.remove();
    container = null;
  });

  it("limita destinos a rutas publicadas y espera la respuesta real del motor", async () => {
    let resolveTransfer!: (accepted: boolean) => void;
    const transferCrew = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveTransfer = resolve;
        }),
    );
    const rendered = renderPortfolioHub({ transferCrew });
    ({ container, root } = rendered);

    const destination = container.querySelector(
      'select[aria-label="Distrito de destino para Cuadrilla 1"]',
    ) as HTMLSelectElement;
    expect(Array.from(destination.options).map((option) => option.value)).toEqual([
      "",
      DESTINATION,
    ]);
    expect(destination.textContent).not.toContain("Barrio sin ruta");

    act(() => {
      destination.value = DESTINATION;
      destination.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const transferButton = Array.from(container.querySelectorAll("button")).find(
      (button) => button.textContent?.trim() === "Trasladar",
    ) as HTMLButtonElement;
    expect(transferButton.disabled).toBe(false);

    await act(async () => {
      transferButton.click();
      await Promise.resolve();
    });
    expect(transferCrew).toHaveBeenCalledWith("crew_00000001", DESTINATION);
    expect(transferButton.disabled).toBe(true);
    expect(container.textContent).toContain("Esperando confirmación del motor");

    await act(async () => {
      resolveTransfer(true);
    });
    expect(container.textContent).toContain("Traslado aceptado; esperando actualización");
  });

  it("muestra distrito y llegada estimada del viaje en curso sin ofrecer otro traslado", () => {
    const transferCrew = vi.fn(() => Promise.resolve(true));
    const rendered = renderPortfolioHub({
      available: false,
      travel: { toDistrictId: DESTINATION, arriveAtTick: 120 },
      transferCrew,
    });
    ({ container, root } = rendered);

    expect(container.textContent).toContain("Distrito actual: Barrio inicial");
    expect(container.textContent).toContain("En traslado a Barrio industrial");
    expect(container.textContent).toContain("llegada estimada en 2 horas");
    expect(container.querySelector("select")).toBeNull();
    expect(transferCrew).not.toHaveBeenCalled();
  });

  it("oculta la acción de una cuadrilla ocupada", () => {
    const transferCrew = vi.fn(() => Promise.resolve(true));
    const rendered = renderPortfolioHub({
      available: false,
      assignedWorkOrderId: "site_00000001",
      transferCrew,
    });
    ({ container, root } = rendered);

    expect(container.textContent).toContain("Asignada a Taller en Barrio inicial");
    expect(container.querySelector("select")).toBeNull();
    expect(
      Array.from(container.querySelectorAll("button")).some(
        (button) => button.textContent?.trim() === "Trasladar",
      ),
    ).toBe(false);
    expect(transferCrew).not.toHaveBeenCalled();
  });
});
