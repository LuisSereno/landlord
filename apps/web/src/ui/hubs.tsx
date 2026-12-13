import { useState } from "react";
import type { ReactNode } from "react";

import type { ViewProjectionV3 } from "@landlord/shared";

import { CityView } from "../CityView";
import { buildingStatusFor, indexAssetStatus } from "./asset-status";
import { BuildingThumbnail } from "./building-thumbnail";
import { CharacterPortrait, type UiCharacterId } from "./character-portraits";
import { SectionIcon } from "./section-icons";
import { HelpPopover, HelpTooltip } from "./help";
import { ResourceIcon, UiIcon } from "./icons";
import { StatusChip } from "./panels";
import {
  auctionStatusLabel,
  buildingDisplayName,
  buildingStateLabel,
  crewDisplayName,
  formatGameDate,
  formatGameDuration,
  formatMoney,
  insuranceCoverageLabel,
  insuranceStatusLabel,
  loanStatusLabel,
  maintenancePolicyLabel,
  facilityServiceLabel,
  ordinanceStatusLabel,
  resourceLabel,
  signedAmount,
  transactionLabel,
} from "./labels";
import type { Economy, GameActions, GameCalendar, HubKind } from "./types";

const PLAYER = "org_00000001";
const MARKET_RESOURCES = ["cement", "brick", "steel"] as const;

const MACRO_MODIFIER_LABELS: Record<string, string> = {
  materialCostModifierPercent: "materiales",
  rentModifierPercent: "rentas",
  vacancyModifierPercent: "presión de vacancia",
  constructionCostModifierPercent: "esfuerzo de obra",
  laborCostModifierPercent: "coste laboral",
  demandModifierPercent: "demanda de vivienda",
};

function macroModifierSummary(modifiers: Record<string, number | undefined>): string {
  return Object.entries(modifiers)
    .filter((entry): entry is [string, number] => entry[1] !== undefined)
    .map(
      ([key, value]) =>
        `${MACRO_MODIFIER_LABELS[key] ?? "efecto"} ${value >= 0 ? "+" : "−"}${Math.abs(value)} %`,
    )
    .join(", ");
}

function municipalPlannedTotal(planned: Record<string, number>): number {
  return (
    (planned.administration ?? 0) +
    (planned.security ?? 0) +
    (planned.transport ?? 0) +
    (planned.cleaning ?? 0)
  );
}

/** Causa de escasez derivada de la proyección; no añade estado ni reglas nuevas. */
function housingScarcityCause(segment: Economy["housingMarket"]["segments"][number]): string {
  if (segment.population >= segment.populationCap) return "techo de población alcanzado";
  if (segment.compatibleSlots === 0) return "sin edificios compatibles";
  if (segment.vacantSlots === 0) return "sin plazas libres";
  if (segment.affordableVacantSlots === 0) return "rentas sobre el presupuesto del segmento";
  if (segment.appealPercent < 50) return "atractivo bajo: llegan menos hogares";
  return "llegadas activas";
}

export function CollapsibleSection({
  title,
  summary,
  defaultOpen = false,
  children,
}: {
  title: ReactNode;
  summary: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="panel-section collapsible-section">
      <header className="section-heading collapsible-section-heading">
        <h3>{title}</h3>
        <button
          aria-expanded={open}
          className="collapsible-section-toggle"
          onClick={() => setOpen((current) => !current)}
          type="button"
        >
          {open ? "Ocultar" : "Ver detalle"} <span aria-hidden="true">{open ? "⌃" : "⌄"}</span>
        </button>
      </header>
      <p className="collapsible-section-summary">{summary}</p>
      {open ? <div className="collapsible-section-content">{children}</div> : null}
    </section>
  );
}

export type HubProps = {
  economy: Economy;
  projection: ViewProjectionV3;
  calendar: GameCalendar;
  actions: GameActions;
  onClose: () => void;
  onOpenHub: (hub: HubKind) => void;
  onSelectDistrict: (districtId: string) => void;
};

const HUB_TITLES: Record<HubKind, string> = {
  government: "Gobierno municipal",
  finance: "Finanzas",
  portfolio: "Cartera",
  city: "Ciudad",
};

export function HubPanel({ hub, ...props }: HubProps & { hub: HubKind }) {
  const guideCharacter: Record<HubKind, UiCharacterId> = {
    government: "mayor",
    finance: "banker",
    portfolio: "promoter",
    city: "architect",
  };
  return (
    <aside aria-label={HUB_TITLES[hub]} className="context-panel hub-panel">
      <header className="context-header">
        <div className="hub-character-wrap">
          <CharacterPortrait
            character={guideCharacter[hub]}
            className="panel-character-portrait"
            crop="bust"
            decorative
          />
          <SectionIcon
            className="hub-section-badge"
            name={hub === "city" ? "city" : hub}
            size={34}
          />
        </div>
        <div className="context-header-copy">
          <p className="eyebrow">Panel global</p>
          <h2>{HUB_TITLES[hub]}</h2>
          <p className="muted">{props.economy.district.name}</p>
        </div>
        <button
          aria-label="Cerrar panel"
          className="icon-button"
          onClick={props.onClose}
          type="button"
        >
          <UiIcon name="close" size={16} />
        </button>
      </header>
      <div className="context-body">
        {hub === "government" ? <GovernmentHub {...props} /> : null}
        {hub === "finance" ? <FinanceHub {...props} /> : null}
        {hub === "portfolio" ? <PortfolioHub {...props} /> : null}
        {hub === "city" ? <CityHub {...props} /> : null}
      </div>
    </aside>
  );
}

function GovernmentHub({ economy, calendar, actions, projection }: HubProps) {
  return (
    <>
      <CollapsibleSection
        defaultOpen
        summary={`${ordinanceStatusLabel(economy.ordinance.status)} · ${economy.ordinance.name}`}
        title={
          <>
            <UiIcon name="ordinance" /> Ordenanza vigente <HelpPopover topic="ordinance" />
          </>
        }
      >
        <span className="chip">{ordinanceStatusLabel(economy.ordinance.status)}</span>
        <p className="entity-title">{economy.ordinance.name}</p>
        <p className="muted">
          Construcción {economy.ordinance.materialCostModifierPercent} % · renta{" "}
          {economy.ordinance.rentModifierPercent} % · propiedad{" "}
          {economy.ordinance.propertyTaxModifierPercent} % · permisos{" "}
          {economy.ordinance.permitApprovalModifierPercent} %.
          {economy.ordinance.status === "active"
            ? ` Aplicada hasta el ${formatGameDate(economy.ordinance.expiresAtTick ?? 0, calendar)}.`
            : ""}
        </p>
        {economy.ordinance.status === "proposed" ? (
          <p className="muted">
            Apoyo base {economy.ordinance.approvalChancePercent} % · influencia disponible{" "}
            {economy.influence}.
          </p>
        ) : null}
        <div className="button-row">
          <InfluenceLobbyControl economy={economy} actions={actions} />
          <button
            disabled={economy.ordinance.status !== "proposed"}
            onClick={() => actions.withdrawPolicy(economy.ordinance.id)}
            type="button"
          >
            Retirar propuesta
          </button>
        </div>
        {economy.ordinance.status === "proposed" ? (
          economy.influence < 1 ? (
            <p className="muted">No tienes influencia suficiente para apoyar la propuesta.</p>
          ) : null
        ) : (
          <p className="muted">
            No hay ninguna propuesta pendiente: promover o retirar sólo aplica a propuestas, no a la
            ordenanza vigente.
          </p>
        )}
        <ul className="list-plain" role="list">
          {economy.policyOptions
            .filter((option) => option.id !== economy.ordinance.id)
            .map((option) => (
              <li className="policy-row" key={option.id}>
                <button
                  disabled={["active", "proposed"].includes(economy.ordinance.status)}
                  onClick={() => actions.proposePolicy(option.id)}
                  type="button"
                >
                  <UiIcon name="ordinance" /> Proponer {option.name}
                </button>
                <span className="muted">
                  materiales {option.materialCostModifierPercent} % · renta{" "}
                  {option.rentModifierPercent} % · permisos {option.permitApprovalModifierPercent} %
                </span>
              </li>
            ))}
        </ul>
      </CollapsibleSection>

      <CollapsibleSection
        summary={`Propiedad ${economy.taxation.propertyRateBps / 100} % mensual · liquidación ${formatGameDate(economy.taxation.nextSettlementTick, calendar)}`}
        title={
          <>
            <UiIcon name="tax" /> Fiscalidad <HelpTooltip topic="taxes" />
          </>
        }
      >
        <dl className="detail-grid">
          <div>
            <dt>Propiedad</dt>
            <dd>{economy.taxation.propertyRateBps / 100} % mensual</dd>
          </div>
          <div>
            <dt>Próxima liquidación</dt>
            <dd>{formatGameDate(economy.taxation.nextSettlementTick, calendar)}</dd>
          </div>
          <div>
            <dt>Previsión</dt>
            <dd>{economy.taxation.projectedMonthlyPropertyTax} u./mes</dd>
          </div>
          <div>
            <dt>Atrasos</dt>
            <dd>{economy.taxation.playerArrears} u.</dd>
          </div>
        </dl>
      </CollapsibleSection>

      <CollapsibleSection
        summary={`Reservas ${economy.municipal.reserve} u. · gasto ${municipalPlannedTotal(economy.municipal.plannedByCategory)} u.`}
        title={
          <>
            <UiIcon name="money" /> Presupuesto municipal <HelpPopover topic="budget" />
          </>
        }
      >
        <dl className="detail-grid">
          <div>
            <dt>Reservas</dt>
            <dd>{economy.municipal.reserve} u.</dd>
          </div>
          <div>
            <dt>Ingresos del mes</dt>
            <dd>
              {economy.municipal.revenueThisMonthBySource.propertyTax ?? 0} propiedad +{" "}
              {economy.municipal.revenueThisMonthBySource.transferTax ?? 0} transmisión
            </dd>
          </div>
          <div>
            <dt>Tasa de servicios</dt>
            <dd>{economy.municipal.serviceFeeDueNextSettlement} u. previstos</dd>
          </div>
          <div>
            <dt>Gasto planificado</dt>
            <dd>{municipalPlannedTotal(economy.municipal.plannedByCategory)} u.</dd>
          </div>
          <div>
            <dt>Meses en déficit</dt>
            <dd>{economy.municipal.deficitMonths}</dd>
          </div>
        </dl>
        <p className="muted">
          Nivel de servicio · administración{" "}
          {economy.municipal.serviceLevelPercentByCategory.administration ?? 100} % · seguridad{" "}
          {economy.municipal.serviceLevelPercentByCategory.security ?? 100} % · transporte{" "}
          {economy.municipal.serviceLevelPercentByCategory.transport ?? 100} % · limpieza{" "}
          {economy.municipal.serviceLevelPercentByCategory.cleaning ?? 100} %
        </p>
      </CollapsibleSection>

      <CollapsibleSection
        summary={`${economy.urbanServices.length} servicios · ${projection.facilities.length} equipamientos`}
        title={
          <>
            <UiIcon name="services" /> Servicios municipales <HelpTooltip topic="services" />
          </>
        }
      >
        <ul className="list-plain" role="list">
          {economy.urbanServices.map((service) => (
            <li key={service.id}>
              {facilityServiceLabel(service.id)}: calidad {service.qualityPercent} % ·{" "}
              {service.radiusCells > 0
                ? `radio ${service.radiusCells} celdas`
                : "cobertura por acceso, sin radio fijo"}{" "}
              · {service.buildingsCovered}{" "}
              {service.buildingsCovered === 1 ? "edificio cubierto" : "edificios cubiertos"} · media{" "}
              {service.meanCoveragePercent} %
            </li>
          ))}
        </ul>
        <p className="muted">
          Programa del distrito: {projection.facilities.length} equipamientos y{" "}
          {projection.publicSpaces.length} espacios públicos.
        </p>
      </CollapsibleSection>

      <CollapsibleSection
        summary={`Gobierna ${economy.politics.governingPartyName} · próxima elección ${formatGameDate(economy.politics.nextElectionTick, calendar)}`}
        title={
          <>
            <UiIcon name="government" /> Concejo municipal <HelpPopover topic="council" />
          </>
        }
      >
        <p className="muted">
          Gobierna {economy.politics.governingPartyName} · participación{" "}
          {economy.politics.lastTurnoutPercent} % · {economy.politics.electionsHeld} elección(es).
        </p>
        <p className="muted">
          Próxima elección el {formatGameDate(economy.politics.nextElectionTick, calendar)}
          {economy.politics.nextDebateTick !== null
            ? ` · debate el ${formatGameDate(economy.politics.nextDebateTick, calendar)}`
            : " · sin debate programado"}
          .
        </p>
        <ul className="list-plain" role="list">
          {economy.politics.parties.map((party) => (
            <li key={party.id}>
              {party.name}: {party.seats} escaños · {party.supportPercent} % de apoyo
            </li>
          ))}
        </ul>
        <p className="muted">
          Ánimo del distrito · vivienda {economy.politics.moodByIssue.housing} · empleo{" "}
          {economy.politics.moodByIssue.employment} · seguridad{" "}
          {economy.politics.moodByIssue.safety} · servicios {economy.politics.moodByIssue.services}{" "}
          · impuestos {economy.politics.moodByIssue.taxes}
        </p>
      </CollapsibleSection>

      <CollapsibleSection
        summary={`Vecinos ${economy.reputation.standingByGroup.residents} · gobierno ${economy.reputation.standingByGroup.municipality} · banca ${economy.reputation.standingByGroup.banks}`}
        title={
          <>
            <UiIcon name="reputation" /> Reputación <HelpTooltip topic="reputation" />
          </>
        }
      >
        <p className="muted">
          Vecinos {economy.reputation.standingByGroup.residents} · gobierno{" "}
          {economy.reputation.standingByGroup.municipality} · banca{" "}
          {economy.reputation.standingByGroup.banks}.
        </p>
        <p className="muted">
          La banca aplica {economy.reputation.bankRateModifierBps} puntos básicos al préstamo, los
          residentes valoran tu parque al {economy.reputation.residentFactorPercent} % y el gobierno
          te deja {economy.reputation.influenceGainPerMonth} de influencia al mes.
        </p>
      </CollapsibleSection>

      <CollapsibleSection
        summary={`${economy.publicContracts.open.length} licitación(es) abierta(s) · ${economy.publicContracts.reliability.awarded} adjudicada(s)`}
        title={
          <>
            <UiIcon name="contract" /> Contratos públicos <HelpPopover topic="public_contracts" />
          </>
        }
      >
        <p className="muted">
          {economy.publicContracts.open.length} en curso ·{" "}
          {economy.publicContracts.reliability.completed} completados ·{" "}
          {economy.publicContracts.reliability.defaulted} incumplidos ·
          {economy.publicContracts.reliability.awarded} adjudicados a tu empresa.
        </p>
        {economy.publicContracts.open.length === 0 ? (
          <p className="muted">No hay licitaciones abiertas este mes.</p>
        ) : (
          <ul className="list-plain" role="list">
            {economy.publicContracts.open.map((contract) => (
              <li key={contract.id}>
                <ContractBidForm
                  action={(amount) => actions.submitPublicBid(contract.id, amount)}
                  cash={economy.cash}
                  contract={contract}
                  disabled={contract.status !== "open"}
                />
              </li>
            ))}
          </ul>
        )}
      </CollapsibleSection>
    </>
  );
}

type ProjectedContract = Economy["publicContracts"]["open"][number];

function ContractBidForm({
  contract,
  cash,
  disabled,
  action,
}: {
  contract: ProjectedContract;
  cash: number;
  disabled: boolean;
  action: (amount: number) => void;
}) {
  const [amount, setAmount] = useState(String(Math.ceil((contract.budget * 92) / 100)));
  const parsed = Number(amount);
  const valid = Number.isSafeInteger(parsed) && parsed > 0 && parsed <= contract.budget;
  return (
    <div className="notice-card">
      <p>
        <strong>{contract.title}</strong> · presupuesto {contract.budget} u. · fianza{" "}
        {contract.bond} u. · {contract.bidCount} oferta(s)
        {contract.playerBid !== null ? ` · tu oferta ${contract.playerBid} u.` : ""}
      </p>
      {contract.status === "open" && contract.playerBid === null ? (
        <>
          <label className="field-row">
            <span>Importe de la oferta</span>
            <input
              max={contract.budget}
              min={1}
              onChange={(event) => setAmount(event.target.value)}
              type="number"
              value={amount}
            />
          </label>
          <button
            disabled={disabled || !valid || cash < contract.bond}
            onClick={() => action(parsed)}
            type="button"
          >
            <UiIcon name="contract" /> Presentar oferta · {valid ? parsed : "—"} u.
          </button>
          {!valid ? (
            <p className="muted">La oferta debe ser un entero entre 1 y {contract.budget} u.</p>
          ) : null}
          {cash < contract.bond ? (
            <p className="muted">La caja no cubre la fianza de {contract.bond} u.</p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function FinanceHub({ economy, calendar, actions }: HubProps) {
  const occupiedInventory =
    economy.inventory.cement + economy.inventory.brick + economy.inventory.steel;
  return (
    <>
      <CollapsibleSection
        defaultOpen
        summary={`Caja ${formatMoney(economy.cash)} · patrimonio ${formatMoney(economy.financials.equity)}`}
        title={
          <>
            <UiIcon name="finance" /> Posición <HelpPopover topic="debt" />
          </>
        }
      >
        <dl className="detail-grid">
          <div>
            <dt>Caja</dt>
            <dd>{formatMoney(economy.cash)}</dd>
          </div>
          <div>
            <dt>Activos</dt>
            <dd>{formatMoney(economy.financials.assets)}</dd>
          </div>
          <div>
            <dt>Pasivos</dt>
            <dd>{formatMoney(economy.financials.liabilities)}</dd>
          </div>
          <div>
            <dt>Patrimonio</dt>
            <dd>{formatMoney(economy.financials.equity)}</dd>
          </div>
        </dl>
      </CollapsibleSection>
      <CollapsibleSection
        summary={`Resultado ${signedAmount(economy.financials.period.netIncome)} · cierre previsto ${economy.financials.forecast.closingCash} u.`}
        title={
          <>
            <UiIcon name="income" /> Mes actual
          </>
        }
      >
        <p className="muted">
          Ingresos {economy.financials.period.income} u. · gastos{" "}
          {economy.financials.period.expenses} u. · resultado{" "}
          {signedAmount(economy.financials.period.netIncome)}
        </p>
        <p className="muted">
          Previsión: {economy.financials.forecast.income} u. de ingresos ·{" "}
          {economy.financials.forecast.expenses} u. de gastos · cierre{" "}
          {economy.financials.forecast.closingCash} u.
          {economy.financials.forecast.shortfall > 0
            ? ` · faltan ${economy.financials.forecast.shortfall} u.`
            : ""}
        </p>
      </CollapsibleSection>
      <CollapsibleSection
        summary={`Almacén ${occupiedInventory}/${economy.inventory.capacity} unidades`}
        title={
          <>
            <UiIcon name="market" /> Mercado de materiales <HelpPopover topic="materials_market" />
          </>
        }
      >
        <p className="muted">
          Almacén {occupiedInventory}/{economy.inventory.capacity} unidades. Compra inmediata al
          precio vigente.
        </p>
        <ul className="list-plain material-market" role="list">
          {MARKET_RESOURCES.map((resource) => {
            const price = economy.market.prices[resource];
            return (
              <li key={resource}>
                <span className="material-market-resource">
                  <ResourceIcon resource={resource} showLabel />
                  <span>
                    {economy.inventory[resource]} en almacén · {formatMoney(price)}/unidad
                  </span>
                </span>
                <span className="material-market-actions">
                  {[1, 5].map((amount) => {
                    const cost = price * amount;
                    const unavailable =
                      economy.cash < cost ||
                      occupiedInventory + amount > economy.inventory.capacity;
                    return (
                      <button
                        aria-label={`Comprar ${amount} de ${resourceLabel(resource)} por ${formatMoney(cost)}`}
                        disabled={unavailable}
                        key={amount}
                        onClick={() => actions.buyMaterials(resource, amount)}
                        type="button"
                      >
                        +{amount} · {formatMoney(cost)}
                      </button>
                    );
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      </CollapsibleSection>
      <CollapsibleSection
        summary={`${economy.banking.loans.length} préstamo(s) · ${economy.banking.offers.length} oferta(s)`}
        title={
          <>
            <UiIcon name="loan" /> Préstamos <HelpPopover topic="collateral" />
          </>
        }
      >
        <ul className="list-plain" role="list">
          {economy.banking.offers.map((offer) => (
            <li key={offer.id} className="notice-card">
              <p>
                Oferta {offer.principal} u. · {offer.termMonths} meses ·{" "}
                {offer.annualInterestRateBps / 100} % anual · garantía: parcela propia
              </p>
              <button onClick={() => actions.acceptLoanOffer(offer.id)} type="button">
                Aceptar oferta
              </button>
            </li>
          ))}
          {economy.banking.loans.map((loan) => {
            const collateral = economy.parcels.find(
              (entry) => entry.id === loan.collateralParcelId,
            );
            return (
              <li key={loan.id}>
                {loanStatusLabel(loan.status)} · deuda {loan.outstandingPrincipal} u. · cuota{" "}
                {loan.monthlyPayment} u. · {loan.remainingMonths} meses restantes
                {loan.missedPayments > 0 ? ` · impagos: ${loan.missedPayments}` : ""}
                <span className="chip-row">
                  <StatusChip
                    icon="lien"
                    tone={
                      loan.status === "defaulted"
                        ? "loss"
                        : loan.status === "delinquent"
                          ? "arrears"
                          : "lien"
                    }
                    label={
                      collateral
                        ? `Garantía: solar de ${collateral.marketValue} u.`
                        : "Garantía fuera de este distrito"
                    }
                  />
                </span>
              </li>
            );
          })}
          {economy.banking.offers.length === 0 && economy.banking.loans.length === 0 ? (
            <li className="muted">Sin préstamos ni ofertas activas.</li>
          ) : null}
        </ul>
        <p className="muted">
          Garantía respaldada por una parcela propia; el impago puede abrir subasta.
        </p>
        <LoanRequestForm economy={economy} actions={actions} />
      </CollapsibleSection>
      <CollapsibleSection
        summary={`${economy.banking.auctions.length} subasta(s) activa(s)`}
        title={
          <>
            <UiIcon name="auction" /> Subastas <HelpTooltip topic="auction" />
          </>
        }
      >
        <ul className="list-plain" role="list">
          {economy.banking.auctions.map((auction) => {
            const bid = Math.max(auction.reservePrice, auction.highestBid + 1);
            const parcel = economy.parcels.find((entry) => entry.id === auction.collateralParcelId);
            return (
              <li key={auction.loanId} className="notice-card">
                <p>
                  {auctionStatusLabel(auction.status)} ·{" "}
                  {parcel
                    ? `solar de ${parcel.zoning === "industrial" ? "uso industrial" : "uso urbano"}`
                    : "garantía"}{" "}
                  · reserva {auction.reservePrice} u. · puja actual {auction.highestBid} u.
                </p>
                {auction.status !== "open" ? null : auction.sellerOrganizationId === PLAYER ? (
                  <button
                    onClick={() => actions.requestRefinancing(auction.loanId, 12)}
                    type="button"
                  >
                    Refinanciar a 12 meses
                  </button>
                ) : auction.highestBidderOrganizationId === PLAYER ? (
                  <button onClick={() => actions.withdrawAuctionBid(auction.loanId)} type="button">
                    <UiIcon name="auction" /> Retirar puja
                  </button>
                ) : (
                  <button
                    disabled={economy.cash < bid}
                    onClick={() => actions.placeAuctionBid(auction.loanId, bid)}
                    type="button"
                  >
                    Pujar {bid} u.
                  </button>
                )}
              </li>
            );
          })}
          {economy.banking.auctions.length === 0 ? (
            <li className="muted">No hay subastas activas.</li>
          ) : null}
        </ul>
      </CollapsibleSection>
      <CollapsibleSection
        summary={`${economy.recentTransactions.length} movimiento(s) recientes`}
        title={
          <>
            <UiIcon name="portfolio" /> Libro de caja
          </>
        }
      >
        <ul className="list-plain ledger" role="list">
          {economy.recentTransactions.map((transaction, index) => (
            <li key={`${transaction.tick}-${transaction.cause}-${index}`}>
              {formatGameDate(transaction.tick, calendar)} · {transactionLabel(transaction.cause)} ·{" "}
              {transaction.direction === "credit" ? "+" : "−"}
              {transaction.amount} u.
            </li>
          ))}
        </ul>
      </CollapsibleSection>
    </>
  );
}

type CrewTransferSectionProps = Pick<HubProps, "actions" | "calendar" | "economy" | "projection">;

export function CrewTransferSection({
  economy,
  actions,
  projection,
  calendar,
}: CrewTransferSectionProps) {
  const [selectedDistrictByCrew, setSelectedDistrictByCrew] = useState<Record<string, string>>({});
  const [pendingCrewIds, setPendingCrewIds] = useState<Set<string>>(() => new Set());
  const [acceptedDestinationByCrew, setAcceptedDestinationByCrew] = useState<
    Record<string, string>
  >({});
  const districtName = (districtId: string | null) =>
    projection.city.districts.find((district) => district.id === districtId)?.name ??
    "Distrito desconocido";
  const crews = economy.crews.filter((crew) => crew.organizationId === PLAYER);

  const transferCrew = async (crewId: string, districtId: string) => {
    setPendingCrewIds((current) => new Set(current).add(crewId));
    try {
      const accepted = await actions.transferCrew(crewId, districtId);
      if (accepted) {
        setAcceptedDestinationByCrew((current) => ({ ...current, [crewId]: districtId }));
      }
    } finally {
      setPendingCrewIds((current) => {
        const next = new Set(current);
        next.delete(crewId);
        return next;
      });
    }
  };

  return (
    <CollapsibleSection
      defaultOpen
      summary={`${crews.length} cuadrilla(s) de la organización`}
      title={
        <>
          <UiIcon name="crew" /> Cuadrillas
        </>
      }
    >
      {crews.length === 0 ? (
        <p className="muted">Esta organización no tiene cuadrillas.</p>
      ) : (
        <ul aria-label="Gestión de cuadrillas" className="list-plain" role="list">
          {crews.map((crew) => {
            const members = [crew.supervisorAgentId, ...crew.workerAgentIds].map((agentId) =>
              projection.agents.find((agent) => agent.id === agentId),
            );
            const site = economy.constructionSites.find(
              (entry) => entry.id === crew.assignedWorkOrderId,
            );
            const travelDestination = crew.travel ? districtName(crew.travel.toDistrictId) : null;
            const acceptedDestination = acceptedDestinationByCrew[crew.id];
            const awaitingProjection =
              acceptedDestination !== undefined &&
              crew.districtId !== acceptedDestination &&
              crew.travel?.toDistrictId !== acceptedDestination;
            const selectedDestination =
              crew.transferDestinationIds.find(
                (districtId) => districtId === selectedDistrictByCrew[crew.id],
              ) ?? "";
            const isPending = pendingCrewIds.has(crew.id);
            const status = crew.travel
              ? `En traslado a ${travelDestination}; llegada estimada en ${formatGameDuration(
                  Number(crew.travel.arriveAtTick) - Number(projection.tick),
                  calendar,
                )}.`
              : site
                ? `Asignada a ${buildingDisplayName(site.buildingType)} en ${districtName(site.districtId)}.`
                : crew.availableForTransfer
                  ? "Disponible para trabajar o trasladarse."
                  : members.some((member) => member?.returningToBase)
                    ? "Regresando a la sede."
                    : members.some((member) => member?.state === "injured")
                      ? "No disponible: hay miembros heridos."
                      : "No disponible en este momento.";

            return (
              <li className="crew-transfer-row" key={crew.id}>
                <strong>
                  {crewDisplayName(crew.id)} · {members.length} integrantes
                </strong>
                <span className="muted">Distrito actual: {districtName(crew.districtId)}</span>
                <span>{status}</span>
                {crew.availableForTransfer ? (
                  crew.transferDestinationIds.length > 0 ? (
                    <div className="crew-transfer-controls">
                      <label>
                        Distrito de destino
                        <select
                          aria-label={`Distrito de destino para ${crewDisplayName(crew.id)}`}
                          disabled={isPending || awaitingProjection}
                          onChange={(event) =>
                            setSelectedDistrictByCrew((current) => ({
                              ...current,
                              [crew.id]: event.currentTarget.value,
                            }))
                          }
                          value={selectedDestination}
                        >
                          <option value="">Elige un distrito conectado</option>
                          {crew.transferDestinationIds.map((districtId) => (
                            <option key={districtId} value={districtId}>
                              {districtName(districtId)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        disabled={
                          !selectedDestination ||
                          isPending ||
                          awaitingProjection ||
                          !crew.availableForTransfer
                        }
                        onClick={() => void transferCrew(crew.id, selectedDestination)}
                        type="button"
                      >
                        Trasladar
                      </button>
                    </div>
                  ) : (
                    <p className="muted">No hay otro distrito conectado disponible.</p>
                  )
                ) : null}
                {isPending ? (
                  <span aria-live="polite" className="muted" role="status">
                    Esperando confirmación del motor…
                  </span>
                ) : awaitingProjection ? (
                  <span aria-live="polite" className="muted" role="status">
                    Traslado aceptado; esperando actualización de la ciudad…
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </CollapsibleSection>
  );
}

function PortfolioHub({ economy, calendar, actions, projection }: HubProps) {
  const owned = economy.buildings.filter((building) => building.ownerOrganizationId === PLAYER);
  const statusIndex = indexAssetStatus(economy);
  const sites = economy.constructionSites.filter((site) => site.ownerOrganizationId === PLAYER);
  const ownedParcels = economy.parcels.filter((parcel) => parcel.ownerOrganizationId === PLAYER);

  return (
    <>
      <CrewTransferSection
        actions={actions}
        calendar={calendar}
        economy={economy}
        projection={projection}
      />
      <CollapsibleSection
        defaultOpen
        summary={`${owned.length} edificio(s) · ${ownedParcels.length} parcela(s) propia(s)`}
        title={
          <>
            <UiIcon name="portfolio" /> Activos <HelpPopover topic="portfolio" />
          </>
        }
      >
        <span className="chip">{owned.length} edificios</span>
        {owned.length === 0 ? (
          <p className="muted">Todavía no tienes edificios.</p>
        ) : (
          <ul className="asset-list" role="list">
            {owned.map((building) => {
              const occupied = building.tenantIds.length;
              const status = buildingStatusFor(statusIndex, building.id);
              return (
                <li key={building.id}>
                  <BuildingThumbnail size={40} type={building.type} />
                  <span className="asset-body">
                    <strong>{buildingDisplayName(building.type)}</strong>
                    <span className="muted">
                      {buildingStateLabel(building.state)} · ocupación {occupied}/
                      {building.capacity} · condición {building.condition} %
                    </span>
                    {status ? (
                      <span className="chip-row">
                        {status.upgraded ? (
                          <StatusChip icon="upgrade" tone="upgrade" label="Mejorado" />
                        ) : null}
                        {status.occupancy === "empty" ? (
                          <StatusChip icon="vacancy" tone="vacancy" label="Sin inquilinos" />
                        ) : null}
                        {status.insurance === "lapsed" ? (
                          <StatusChip icon="insurance" tone="arrears" label="Póliza vencida" />
                        ) : null}
                        {status.insurance === "none" ? (
                          <StatusChip icon="insurance" tone="uninsured" label="Sin seguro" />
                        ) : null}
                        {status.backlog > 0 ? (
                          <StatusChip
                            icon="expense"
                            tone="arrears"
                            label={`Atraso ${status.backlog} u.`}
                          />
                        ) : null}
                      </span>
                    ) : null}
                  </span>
                  <span className="asset-numbers">
                    <span>{building.effectiveRent} u./plaza</span>
                    <span className="muted">{building.maintenanceDue} u. pendientes</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        {sites.length > 0 ? (
          <p className="muted">
            {sites.length} obra(s) en curso · {ownedParcels.length} parcelas propias
          </p>
        ) : (
          <p className="muted">{ownedParcels.length} parcelas propias</p>
        )}
      </CollapsibleSection>
      <CollapsibleSection
        summary={`${economy.insurance.contracts.filter((contract) => contract.status === "active").length} póliza(s) activa(s)`}
        title={
          <>
            <UiIcon name="insurance" /> Seguros
          </>
        }
      >
        <ul className="list-plain" role="list">
          {economy.insurance.contracts
            .filter((contract) => contract.status === "active")
            .map((contract) => (
              <li key={contract.buildingId}>
                {insuranceCoverageLabel(contract.coverage)} · prima {contract.premium} u./mes ·
                límite {contract.coverageLimit} u.
              </li>
            ))}
          {economy.insurance.contracts.filter((contract) => contract.status === "active").length ===
          0 ? (
            <li className="muted">Sin pólizas activas.</li>
          ) : null}
        </ul>
        {economy.insurance.contracts.some((contract) => contract.status !== "active") ? (
          <p className="muted">
            {economy.insurance.contracts
              .filter((contract) => contract.status !== "active")
              .map((contract) => insuranceStatusLabel(contract.status))
              .join(" · ")}
          </p>
        ) : null}
      </CollapsibleSection>
      <CollapsibleSection
        summary={`Política ${maintenancePolicyLabel(economy.maintenance.policy)} · ${economy.automation.routineTaskCount} tarea(s)`}
        title={
          <>
            <UiIcon name="maintenance" /> Mantenimiento y automatización
          </>
        }
      >
        <p className="muted">
          Política {maintenancePolicyLabel(economy.maintenance.policy)} · próxima liquidación el{" "}
          {formatGameDate(economy.maintenance.nextSettlementTick, calendar)} · carga{" "}
          {economy.maintenance.monthlyCost} u. · backlog {economy.maintenance.backlog} u.
        </p>
        <div className="button-row">
          <button
            onClick={() =>
              actions.setMaintenancePolicy(
                economy.maintenance.policy === "balanced" ? "deferred" : "balanced",
              )
            }
            type="button"
          >
            <UiIcon name="maintenance" /> Cambiar a{" "}
            {economy.maintenance.policy === "balanced" ? "diferida" : "equilibrada"}
          </button>
          <button
            onClick={() =>
              actions.setAutomationPolicy({
                property:
                  economy.automation.policies.property === "manual" ? "fill_vacancies" : "manual",
              })
            }
            type="button"
          >
            <UiIcon name="automation" />{" "}
            {economy.automation.policies.property === "manual"
              ? "Activar gestor de propiedad"
              : "Desactivar gestor de propiedad"}
          </button>
          <button
            onClick={() =>
              actions.setAutomationPolicy({
                finance:
                  economy.automation.policies.finance === "manual" ? "cover_shortfall" : "manual",
              })
            }
            type="button"
          >
            <UiIcon name="automation" />{" "}
            {economy.automation.policies.finance === "manual"
              ? "Activar gestor financiero"
              : "Desactivar gestor financiero"}
          </button>
          <button
            onClick={() =>
              actions.setAutomationPolicy({
                maintenanceRepairThreshold:
                  economy.automation.policies.maintenanceRepairThreshold === null ? 40 : null,
              })
            }
            type="button"
          >
            <UiIcon name="automation" />{" "}
            {economy.automation.policies.maintenanceRepairThreshold === null
              ? "Reparar bajo 40 %"
              : "Desactivar reparación automática"}
          </button>
          <button onClick={() => actions.runPortfolioRoutine()} type="button">
            <UiIcon name="crew" /> Repartir solicitudes pendientes
          </button>
        </div>
        <p className="muted">
          Automatización · propiedad{" "}
          {economy.automation.policies.property === "manual" ? "manual" : "gestor de vacantes"} ·
          finanzas {economy.automation.policies.finance === "manual" ? "manual" : "cubre la caja"} ·
          {economy.automation.routineTaskCount} excepción(es) en la bandeja; repartir solicitudes
          sólo coloca inquilinos compatibles en plazas libres.
        </p>
      </CollapsibleSection>
      <CollapsibleSection
        summary={
          economy.alerts.length === 0
            ? "Sin excepciones prioritarias"
            : `${economy.alerts.length} excepción(es) prioritaria(s)`
        }
        title={
          <>
            <UiIcon name="warning" /> Excepciones
          </>
        }
      >
        <ul className="list-plain" role="list">
          {economy.alerts.length === 0 ? (
            <li className="muted">Sin excepciones prioritarias.</li>
          ) : (
            economy.alerts.map((alert) => (
              <li key={alert.id}>
                {alert.severity === "high"
                  ? "Urgente"
                  : alert.severity === "medium"
                    ? "Importante"
                    : "Informativa"}
                {" · "}
                {alert.kind === "maintenance"
                  ? "mantenimiento"
                  : alert.kind === "occupancy"
                    ? "ocupación"
                    : alert.kind === "permit"
                      ? "permiso"
                      : alert.kind === "auction"
                        ? "subasta"
                        : alert.kind === "debt"
                          ? "deuda"
                          : "liquidez"}
              </li>
            ))
          )}
        </ul>
      </CollapsibleSection>
    </>
  );
}

function CityHub({ economy, projection, calendar, actions, onSelectDistrict }: HubProps) {
  return (
    <>
      <CityView
        districts={projection.city.districts}
        observedDistrictId={projection.observedDistrictId}
        onSelect={onSelectDistrict}
      />
      <CollapsibleSection
        summary={`Rival: ${economy.rival.parcels} parcelas · ${economy.rival.buildings} edificios`}
        title={
          <>
            <UiIcon name="rival" /> Competencia <HelpPopover topic="intelligence" />
          </>
        }
      >
        <p className="muted">
          Rival: {economy.rival.parcels} {economy.rival.parcels === 1 ? "parcela" : "parcelas"} ·{" "}
          {economy.rival.buildings} {economy.rival.buildings === 1 ? "edificio" : "edificios"} ·{" "}
          {economy.rival.occupiedBuildings} ocupados. Su caja, contratos e intención no son
          observables.
        </p>
        <p className="muted">
          Encargo: {economy.intelligence.commissionCost} u. · disponible{" "}
          {economy.intelligence.cooldownRemainingTicks > 0
            ? `en ${formatGameDuration(economy.intelligence.cooldownRemainingTicks, calendar)}`
            : "ahora"}
          .
        </p>
        <ul className="list-plain" role="list">
          {economy.intelligence.kinds.map((entry) => (
            <li key={entry.kind}>
              <button
                disabled={
                  economy.intelligence.cooldownRemainingTicks > 0 ||
                  economy.cash < economy.intelligence.commissionCost
                }
                onClick={() => actions.commissionIntelligence("org_00000002", entry.kind)}
                type="button"
              >
                <UiIcon name="intelligence" /> Investigar {entry.label} ·{" "}
                {economy.intelligence.commissionCost} u.
              </button>
            </li>
          ))}
        </ul>
        {economy.intelligence.estimates.length === 0 ? (
          <p className="muted">El expediente está vacío.</p>
        ) : (
          <ul className="list-plain" role="list">
            {economy.intelligence.estimates.map((estimate) => (
              <li key={estimate.id}>
                {estimate.label}: {estimate.value} u. · {estimate.effectiveAccuracyPercent} % de
                acierto · {estimate.ageMonths} meses de antigüedad
              </li>
            ))}
          </ul>
        )}
      </CollapsibleSection>
      <CollapsibleSection
        summary={
          economy.macroEvents.active.length === 0
            ? "Sin eventos activos"
            : `${economy.macroEvents.active.length} evento(s) activo(s)`
        }
        title={
          <>
            <UiIcon name="calendar" /> Clima económico <HelpPopover topic="macro_climate" />
          </>
        }
      >
        <p className="muted">
          {economy.macroEvents.active.length === 0
            ? `Sin eventos activos · próximo sorteo el ${formatGameDate(economy.macroEvents.nextCheckTick, calendar)}`
            : economy.macroEvents.active
                .map(
                  (event) =>
                    `${event.label} (intensidad ${Math.round(event.intensity * 100)} % · hasta el ${formatGameDate(event.endTick, calendar)})`,
                )
                .join(" · ")}
        </p>
        {economy.macroEvents.active.length > 0 &&
        Object.keys(economy.macroEvents.aggregatedModifiers).length > 0 ? (
          <p className="muted">
            Efectos: {macroModifierSummary(economy.macroEvents.aggregatedModifiers)}
          </p>
        ) : null}
      </CollapsibleSection>
      <CollapsibleSection
        summary={`${economy.employment.jobs} ${economy.employment.jobs === 1 ? "puesto" : "puestos"} · ${
          economy.employment.workers === 0
            ? "sin población trabajadora registrada"
            : `paro ${100 - economy.employment.employmentRatePercent} %`
        }`}
        title={
          <>
            <UiIcon name="tenants" /> Empleo y vivienda <HelpTooltip topic="housing_market" />
          </>
        }
      >
        <p className="muted">
          {economy.employment.jobs} {economy.employment.jobs === 1 ? "puesto" : "puestos"} ·{" "}
          {economy.employment.workers} trabajadores ·{" "}
          {economy.employment.workers === 0
            ? "sin población trabajadora registrada"
            : `paro ${100 - economy.employment.employmentRatePercent} %`}{" "}
          · salario índice {economy.employment.salaryIndexPercent} %
        </p>
        <p className="muted">
          Vacancia patio {economy.housingMarket.vacancyPercentByBuildingType.courtyard_home ?? 0} %
          · taller {economy.housingMarket.vacancyPercentByBuildingType.workshop ?? 0} % ·{" "}
          {economy.housingMarket.arrivalsTotal} llegadas y {economy.housingMarket.departuresTotal}{" "}
          salidas
        </p>
        <ul className="list-plain" role="list">
          {economy.housingMarket.segments.map((segment) => {
            const requests = economy.tenants.filter(
              (tenant) => tenant.status === "available" && tenant.segmentId === segment.id,
            );
            const marketRequests = requests.filter((tenant) => tenant.origin === "market");
            const shortestDeadline =
              marketRequests.length > 0
                ? Math.min(
                    ...marketRequests.map((tenant) =>
                      Math.max(0, economy.housingMarket.maximumSearchMonths - tenant.searchMonths),
                    ),
                  )
                : null;
            return (
              <li key={segment.id}>
                {segment.label}: {segment.population}/{segment.populationCap} hogares · atractivo{" "}
                {segment.appealPercent} % · {segment.vacantSlots} plazas libres (
                {segment.affordableVacantSlots} asequibles) · {requests.length} solicitudes
                {shortestDeadline !== null ? ` (plazo más corto: ${shortestDeadline} meses)` : ""}
                <span className="muted"> · {housingScarcityCause(segment)}</span>
              </li>
            );
          })}
        </ul>
        <p className="muted">
          La contratación es manual: ninguna solicitud se instala sola. Seguridad, transporte,
          limpieza, parques, empleo y reputación atraen nuevas llegadas; no penalizan la
          satisfacción de los contratos ya firmados.
        </p>
      </CollapsibleSection>
    </>
  );
}

/**
 * P2-1 (playtest 2026-12-11): el crédito deja de ser un botón fijo de 600 u. a 12 meses con una
 * garantía implícita. Importe, plazo y parcela de garantía los elige el jugador dentro de la política
 * que publica el motor; la validación (LTV, deuda máxima, garantía) sigue siendo del simulador.
 */
function LoanRequestForm({ economy, actions }: { economy: Economy; actions: GameActions }) {
  const policy = economy.banking.loanPolicy;
  const owned = economy.parcels.filter((parcel) => parcel.ownerOrganizationId === PLAYER);
  const [amount, setAmount] = useState(600);
  const [term, setTerm] = useState(12);
  const [collateralId, setCollateralId] = useState<string | null>(owned[0]?.id ?? null);
  if (owned.length === 0)
    return <p className="muted">Necesitas al menos una parcela propia como garantía.</p>;
  const collateral = owned.find((parcel) => parcel.id === collateralId) ?? owned[0]!;
  const clampedAmount = Math.min(
    Math.max(amount || policy.minimumPrincipal, policy.minimumPrincipal),
    policy.maximumPrincipal,
  );
  const termChoices = policy.allowedTermsMonths.includes(term)
    ? policy.allowedTermsMonths
    : [...policy.allowedTermsMonths, term].sort((left, right) => left - right);
  return (
    <div className="loan-request-form">
      <label className="field-row">
        Importe
        <input
          max={policy.maximumPrincipal}
          min={policy.minimumPrincipal}
          onChange={(event) => setAmount(Number(event.target.value))}
          step={100}
          type="number"
          value={clampedAmount}
        />
      </label>
      <label className="field-row">
        Plazo
        <select onChange={(event) => setTerm(Number(event.target.value))} value={term}>
          {termChoices.map((months) => (
            <option key={months} value={months}>
              {months} meses
            </option>
          ))}
        </select>
      </label>
      <label className="field-row">
        Garantía
        <select onChange={(event) => setCollateralId(event.target.value)} value={collateral.id}>
          {owned.map((parcel) => (
            <option key={parcel.id} value={parcel.id}>
              Solar de {parcel.marketValue} u. · {parcel.cells.length} celdas
              {parcel.buildingIds.length > 0 ? " · edificado" : ""}
            </option>
          ))}
        </select>
      </label>
      <div>
        <p className="muted">
          El banco presta hasta el {policy.collateralLoanToValuePercent} % del valor de la garantía
          y {policy.maximumDebt} u. de deuda máxima; el impago puede abrir subasta.
        </p>
        <button
          className="secondary-action"
          onClick={() => actions.requestLoan(clampedAmount, term as 6 | 12 | 24, collateral.id)}
          type="button"
        >
          <UiIcon name="loan" /> Solicitar {clampedAmount} u. a {term} meses
        </button>
      </div>
    </div>
  );
}

/**
 * Balance (decisión del 2026-12-12): un clic ya no gasta toda la influencia de golpe. El jugador elige
 * cuántos puntos gastar (1-3) y `LobbyPolicy` suma 15 % de apoyo por punto extra; el concejo puede
 * desviar el resultado, así que la cifra sigue siendo una estimación.
 */
function InfluenceLobbyControl({ economy, actions }: { economy: Economy; actions: GameActions }) {
  const [spend, setSpend] = useState(1);
  const clamped = Math.min(Math.max(spend, 1), 3);
  return (
    <>
      <label className="field-row">
        Influencia a gastar
        <select onChange={(event) => setSpend(Number(event.target.value))} value={clamped}>
          {[1, 2, 3].map((amount) => (
            <option disabled={amount > economy.influence} key={amount} value={amount}>
              {amount} {amount === 1 ? "punto" : "puntos"}
            </option>
          ))}
        </select>
      </label>
      <button
        disabled={economy.ordinance.status !== "proposed" || economy.influence < 1}
        onClick={() => actions.lobbyPolicy(economy.ordinance.id, clamped)}
        type="button"
      >
        <UiIcon name="influence" /> Promover con {clamped} {clamped === 1 ? "punto" : "puntos"}
      </button>
      <p className="muted">
        Cada punto extra suma 15 % de apoyo; el concejo gobernante puede empujar o frenar la
        votación.
      </p>
    </>
  );
}

/**
 * WP-6d · pantalla de resultado de la campaña acotada (24 meses). Sólo aparece al cerrar la
 * campaña y revela el marcador comparado con el rival, que mientras dura es información privada.
 * No hay parada dura: "Seguir jugando" descarta la pantalla y la partida continúa.
 */
export function CampaignResult({ economy, onClose }: { economy: Economy; onClose: () => void }) {
  const campaign = economy.campaign;
  const score = campaign.score;
  if (!campaign.finished || !score) return null;
  const rows = [
    {
      label: "Patrimonio",
      player: formatMoney(score.player.equity),
      rival: formatMoney(score.rival.equity),
    },
    { label: "Caja", player: formatMoney(score.player.cash), rival: formatMoney(score.rival.cash) },
    { label: "Parcelas", player: `${score.player.parcels}`, rival: `${score.rival.parcels}` },
    { label: "Edificios", player: `${score.player.buildings}`, rival: `${score.rival.buildings}` },
    {
      label: "Unidades ocupadas",
      player: `${score.player.occupiedUnits}`,
      rival: `${score.rival.occupiedUnits}`,
    },
    {
      label: "Deuda",
      player: formatMoney(score.player.debt),
      rival: formatMoney(score.rival.debt),
    },
  ];
  return (
    <aside aria-label="Resultado de la campaña" className="campaign-result">
      <h2>
        Fin de la campaña · {campaign.lengthMonths} meses ·{" "}
        {campaign.verdict === "player"
          ? "Has ganado al rival"
          : campaign.verdict === "rival"
            ? "El rival te ha superado"
            : "Empate técnico"}
      </h2>
      <table>
        <thead>
          <tr>
            <th />
            <th>Tu empresa</th>
            <th>Rival</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th>{row.label}</th>
              <td>{row.player}</td>
              <td>{row.rival}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">
        El marcador compara el patrimonio al cierre del mes {campaign.lengthMonths}; la partida
        sigue abierta si quieres continuar.
      </p>
      <button className="primary-action" onClick={onClose} type="button">
        Seguir jugando
      </button>
    </aside>
  );
}
