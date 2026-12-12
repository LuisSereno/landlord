import type { OrganizationId, OrganizationValuation } from "@landlord/shared";

import { BUILDING_DEFINITIONS, conditionAssetValueMultiplierPercent } from "./game-data";
import { effectiveMarketPriceFor } from "./macro-events";
import type { GameState } from "./state";

/**
 * Valor económico observable para resumen financiero y marcador final. Es una política de
 * patrimonio operativo a precios actuales, no un precio garantizado de venta o liquidación.
 */
export function calculateOrganizationValuation(
  state: GameState,
  organizationId: OrganizationId,
): OrganizationValuation {
  const cash = state.phase2.balances.get(organizationId) ?? 0;
  const stock = state.phase2.inventories.get(organizationId);
  const inventory = stock
    ? stock.cement * effectiveMarketPriceFor(state, "cement") +
      stock.brick * effectiveMarketPriceFor(state, "brick") +
      stock.steel * effectiveMarketPriceFor(state, "steel")
    : 0;
  const land = [...state.phase2.parcels.values()]
    .filter((parcel) => parcel.ownerOrganizationId === organizationId)
    .reduce((total, parcel) => total + parcel.marketValue, 0);
  const improvements = [...state.phase2.buildings.values()]
    .filter(
      (building) => building.ownerOrganizationId === organizationId && building.state !== "ruin",
    )
    .reduce(
      (total, building) =>
        total +
        Math.round(
          (BUILDING_DEFINITIONS[building.type].cost *
            conditionAssetValueMultiplierPercent(building.condition)) /
            100,
        ),
      0,
    );
  const liabilities = [...state.phase2.loans.values()]
    .filter(
      (loan) =>
        loan.borrowerOrganizationId === organizationId &&
        ["active", "delinquent", "defaulted"].includes(loan.status),
    )
    .reduce((total, loan) => total + loan.outstandingPrincipal, 0);
  const assets = cash + inventory + land + improvements;
  return { cash, inventory, land, improvements, assets, liabilities, equity: assets - liabilities };
}
