// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { ViewProjectionV3 } from "@landlord/shared";
import { HubPanel } from "./hubs";
import { economy, PLAYER } from "./status-fixtures";
import type { GameActions } from "./types";

/**
 * P2-1 (playtest 2026-12-11): el crédito tenía un único botón fijo (600 u. / 12 meses) que además
 * desaparecía en cuanto todas las parcelas propias estaban edificadas, aunque el motor admite
 * 500-8000 u., plazos 6/12/24 y garantía sobre parcela edificada. Este test fija el formulario:
 * acota importe y plazo con la política publicada y ofrece TODAS las parcelas propias como garantía.
 */

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const calendar = { ticksPerMonth: 36_000, ticksPerDay: 1_200, daysPerMonth: 30 };

const ownedParcel = (id: string, cells: number, buildingIds: string[]) =>
  ({
    id,
    cell: { x: 1, y: 1 },
    cells: Array.from({ length: cells }, (_, index) => ({ x: 1 + index, y: 1 })),
    roadFrontages: [],
    baseLandValue: 900,
    marketValue: 900,
    disposition: "marketable",
    ownerOrganizationId: PLAYER,
    buildingIds,
    buildingId: buildingIds[0] ?? null,
    permittedBuildingTypes: ["row_house"],
    allowedUses: ["residential"],
  }) as never;

function renderFinanceHub(e: ReturnType<typeof economy>) {
  const calls: string[] = [];
  const actions = new Proxy(
    {},
    {
      get: (_target, property: string) =>
        (...args: unknown[]) => {
          calls.push(`${property}(${args.join(",")})`);
        },
    },
  ) as unknown as GameActions;
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(
      <HubPanel
        actions={actions}
        calendar={calendar as never}
        economy={e}
        hub="finance"
        onClose={() => undefined}
        onOpenHub={() => undefined}
        onSelectDistrict={() => undefined}
        projection={{ economy: e } as unknown as ViewProjectionV3}
      />,
    );
  });
  return { container, root, calls };
}

describe("formulario de préstamo (WP-4)", () => {
  let root: Root | null = null;

  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    if (root) act(() => root!.unmount());
    root = null;
  });

  it("acota importe y plazo con la política publicada y ofrece toda parcela propia como garantía", () => {
    const e = economy({
      parcels: [
        ownedParcel("parcel_00000001", 12, []),
        ownedParcel("parcel_00000002", 14, ["building_00000001"]),
      ],
    });
    const session = renderFinanceHub(e);
    root = session.root;
    // Abre la sección de préstamos.
    const toggles = Array.from(
      session.container.querySelectorAll("button.collapsible-section-toggle"),
    );
    const loansToggle = toggles.find((toggle) =>
      (toggle.closest(".collapsible-section")?.textContent ?? "").includes("Préstamos"),
    ) as HTMLButtonElement;
    act(() => loansToggle.click());

    const amount = session.container.querySelector(
      ".loan-request-form input[type=number]",
    ) as HTMLInputElement;
    expect(amount).not.toBeNull();
    expect(amount.min).toBe("500");
    expect(amount.max).toBe("8000");

    const selects = Array.from(session.container.querySelectorAll(".loan-request-form select"));
    const term = selects[0] as HTMLSelectElement;
    expect(Array.from(term.options).map((option) => option.value)).toEqual(["6", "12", "24"]);
    const collateral = selects[1] as HTMLSelectElement;
    // La parcela edificada también es garantía elegible: el motor la acepta (LTV sobre su valor).
    expect(Array.from(collateral.options).map((option) => option.value)).toEqual([
      "parcel_00000001",
      "parcel_00000002",
    ]);
    expect(collateral.options[1]?.textContent).toContain("edificado");
  });

  it("envía importe, plazo y garantía elegidos al solicitar", () => {
    const e = economy({ parcels: [ownedParcel("parcel_00000001", 12, [])] });
    const session = renderFinanceHub(e);
    root = session.root;
    const toggles = Array.from(
      session.container.querySelectorAll("button.collapsible-section-toggle"),
    );
    const loansToggle = toggles.find((toggle) =>
      (toggle.closest(".collapsible-section")?.textContent ?? "").includes("Préstamos"),
    ) as HTMLButtonElement;
    act(() => loansToggle.click());

    const amount = session.container.querySelector(
      ".loan-request-form input[type=number]",
    ) as HTMLInputElement;
    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setValue?.call(amount, "2400");
      amount.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const term = session.container.querySelector(
      ".loan-request-form select",
    ) as HTMLSelectElement;
    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
      setValue?.call(term, "24");
      term.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const request = Array.from(session.container.querySelectorAll("button")).find((button) =>
      button.textContent?.includes("Solicitar"),
    ) as HTMLButtonElement;
    expect(request.textContent).toContain("2400 u. a 24 meses");
    act(() => request.click());
    expect(session.calls.some((call) => call.startsWith("requestLoan(2400,24,parcel_00000001)"))).toBe(
      true,
    );
  });
});
