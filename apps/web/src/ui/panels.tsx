import { useEffect, useRef, useState } from "react";

import type {
  BuildingType,
  CrewId,
  HeadquartersVariantId,
  ViewProjectionV3,
} from "@landlord/shared";

import {
  assetFinanceRows,
  buildingStatusFor,
  indexAssetStatus,
  insuranceText,
  occupancyText,
  parcelLoadFor,
} from "./asset-status";
import { BuildCatalog } from "./build-catalog";
import { BuildingThumbnail } from "./building-thumbnail";
import { World3DBuildingPreview } from "./world3d-building-preview";
import { IllustratedCharacter } from "./illustrated-assets";
import {
  repairBlockedReasons,
  tenantBlockedReason,
  upgradeBlockedReasons,
} from "./disabled-reasons";
import { HelpPopover, HelpTooltip } from "./help";
import { ResourceIcon, UiIcon, type UiIconName } from "./icons";
import { cssColor, STATUS_COLORS, type StatusTone } from "./overlay-catalog";
import { PlacementPanel } from "./placement-panel";
import {
  constructionStageLabel,
  constructionVisualStage,
  crewStateLabel,
} from "../isometric/construction-stages";
import { crewRosterCounts } from "../isometric/crew-presence";
import { resolvePanelTab, type PanelSection, type PanelSectionRequest } from "./world-indicators";
import type { PendingPlacement, PlacementHandlers } from "./placement";
import {
  buildingDisplayName,
  buildingStateLabel,
  constructionHoursFor,
  constructionKindLabel,
  crewDisplayName,
  developmentCodeLabel,
  encumbranceStatusLabel,
  facilityKindLabel,
  facilityServiceLabel,
  formatGameDate,
  formatGameDuration,
  formatMoney,
  insuranceCoverageLabel,
  insuranceStatusLabel,
  landUseLabel,
  maintenancePolicyLabel,
  organizationDisplayName,
  parcelDispositionLabel,
  permitStatusLabel,
  publicSpaceKindLabel,
  signedAmount,
  tenantProfileLabel,
  zoningLabel,
} from "./labels";
import type {
  Economy,
  GameActions,
  GameCalendar,
  HubKind,
  ProjectedBuilding,
  ProjectedFacility,
  ProjectedParcel,
  ProjectedPublicSpace,
  ProjectedSite,
  DevelopmentAvailabilityChecker,
} from "./types";
import { facilityMetricsSummary } from "../facility-metrics";
import { SectionIcon, type SectionIconId } from "./section-icons";
import type { ContextSelection } from "./selection";
import {
  addParcelToSite,
  removeParcelFromSite,
  siteAssemblyCandidates,
  siteAssemblyIssueMessage,
  siteAssemblyIssues,
  siteAssemblyPurchaseCandidates,
  siteRequirementsFor,
  type PendingDevelopmentSite,
} from "./site-assembly";
export type { ContextSelection };

const PLAYER = "org_00000001";

export type PanelContext = {
  economy: Economy;
  projection: ViewProjectionV3;
  projectionDistrictName: string;
  calendar: GameCalendar;
  actions: GameActions;
  onClose: () => void;
  onOpenHub: (hub: HubKind) => void;
  onSelectBuilding: (buildingId: string) => void;
  pendingSite: PendingDevelopmentSite | null;
  onBeginSite: (site: PendingDevelopmentSite) => void;
  onUpdateSite: (site: PendingDevelopmentSite | null) => void;
  onCancelSite: () => void;
  checkAvailability: DevelopmentAvailabilityChecker;
  availabilityKey: string;
  /**
   * V.d-7C · la colocación es estado de React (transitorio, nunca persistido). El panel la enseña y
   * pide acciones; quién decide qué es legal sigue siendo el motor.
   */
  pendingPlacement: PendingPlacement | null;
  placementHandlers: PlacementHandlers | null;
  placementBlockers: readonly string[];
  placementSubmitting: boolean;
  /**
   * V.d-UX.S · sección pedida por un badge del mapa. Lleva un token monotónico por click: sin él,
   * un segundo badge sobre el MISMO edificio no re-dispararía el efecto y la pestaña quedaría
   * obsoleta. El panel la consume una vez y luego el jugador manda.
   */
  sectionRequest?: PanelSectionRequest | undefined;
  onBeginPlacement: (
    buildingType: BuildingType,
    parcelIds: readonly string[],
    variant?: HeadquartersVariantId,
  ) => void;
};

/**
 * V.d-UX · panel contextual (spec §5.3, §6). Aparece sólo cuando hay selección, se cierra con
 * × o Escape y devuelve el espacio al mapa. La cabecera siempre dice qué se está mirando y cómo se
 * llama en el mundo del jugador; el id técnico no aparece.
 */
export function ContextPanel({
  selection,
  context,
}: {
  selection: ContextSelection;
  context: PanelContext;
}) {
  const title =
    selection.kind === "building"
      ? buildingDisplayName(selection.building.type)
      : selection.kind === "construction"
        ? buildingDisplayName(selection.site.buildingType)
        : selection.kind === "facility"
          ? facilityKindLabel(selection.facility.kind)
          : selection.kind === "public-space"
            ? publicSpaceKindLabel(selection.space.kind)
            : selection.parcel.disposition === "public"
              ? "Suelo municipal"
              : selection.parcel.ownerOrganizationId === PLAYER
                ? "Tu solar"
                : "Solar disponible";
  const eyebrow =
    selection.kind === "facility"
      ? "Equipamiento"
      : selection.kind === "public-space"
        ? "Espacio público"
        : selection.kind === "building"
          ? "Edificio"
          : selection.kind === "construction"
            ? "Obra"
            : "Parcela";
  const section: SectionIconId =
    selection.kind === "building"
      ? "portfolio"
      : selection.kind === "construction"
        ? "construction"
        : selection.kind === "facility" || selection.kind === "public-space"
          ? "services"
          : selection.parcel.ownerOrganizationId === PLAYER
            ? "portfolio"
            : "city";
  return (
    <aside aria-label="Inspección de parcela" className="context-panel">
      <header className="context-header">
        {selection.kind === "building" || selection.kind === "construction" ? (
          <div className="context-asset">
            <BuildingThumbnail
              className="context-asset-building"
              size={80}
              type={
                selection.kind === "building"
                  ? selection.building.type
                  : selection.site.buildingType
              }
            />
            <SectionIcon className="context-asset-badge" name={section} size={31} />
          </div>
        ) : (
          <SectionIcon className="context-section-art" name={section} size={80} />
        )}
        <div className="context-header-copy">
          <p className="eyebrow">{eyebrow}</p>
          <h2>{title}</h2>
          <p className="muted">{context.projectionDistrictName}</p>
        </div>
        <button
          aria-label="Cerrar panel"
          className="icon-button"
          onClick={context.onClose}
          type="button"
        >
          <UiIcon name="close" size={16} />
        </button>
      </header>
      <div className="context-body">
        {selection.kind === "parcel" ? (
          <ParcelPanel context={context} parcel={selection.parcel} />
        ) : selection.kind === "building" ? (
          <BuildingPanel
            building={selection.building}
            context={context}
            parcel={selection.parcel}
          />
        ) : selection.kind === "construction" ? (
          <ConstructionPanel context={context} owned={selection.owned} site={selection.site} />
        ) : selection.kind === "facility" ? (
          <FacilityPanel context={context} facility={selection.facility} />
        ) : (
          <PublicSpacePanel space={selection.space} />
        )}
      </div>
    </aside>
  );
}

function ParcelPanel({ parcel, context }: { parcel: ProjectedParcel; context: PanelContext }) {
  const { economy, calendar, actions } = context;
  const owned = parcel.ownerOrganizationId === PLAYER;
  const vacant = parcel.buildingIds.length === 0;
  const potential = parcel.potentialService;
  const coverage = parcel.serviceCoverage;
  return (
    <>
      <section className="panel-section">
        <div className="summary-row">
          <span className="summary-price">{parcel.marketValue} u.</span>
          <span className="chip">
            <UiIcon name="ownership" size={13} />{" "}
            {owned
              ? "Tu solar"
              : parcel.ownerOrganizationId
                ? "Solar de otra empresa"
                : parcelDispositionLabel(parcel.disposition)}
          </span>
          <span className="chip">
            <UiIcon name="ownership" size={13} />{" "}
            {organizationDisplayName(parcel.ownerOrganizationId)}
          </span>
          <span className="chip">
            <UiIcon name="zoning" size={13} /> {developmentCodeLabel(parcel.developmentCodeId)}
          </span>
        </div>
        <dl className="detail-grid">
          <div>
            <dt>Superficie</dt>
            <dd>{parcel.cells.length} celdas</dd>
          </div>
          <div>
            <dt>Acceso vial</dt>
            <dd>
              {parcel.roadFrontages.length === 0
                ? "Sin frente de calle"
                : `${parcel.roadFrontages.reduce((total, frontage) => total + frontage.cells.length, 0)} celdas de frente`}
            </dd>
          </div>
          <div>
            <dt>Valor del suelo</dt>
            <dd>
              {parcel.landValueBreakdown.score} <HelpTooltip topic="land_value" />
            </dd>
          </div>
          <div>
            <dt>Riesgo regulatorio</dt>
            <dd>
              {parcel.regulatoryRiskPercent} % <HelpTooltip topic="regulation" />
            </dd>
          </div>
          <div>
            <dt>Familia</dt>
            <dd>{zoningLabel(parcel.zoning)}</dd>
          </div>
          <div>
            <dt>Impuestos</dt>
            <dd>
              {parcel.estimatedTransferTax} u. transmisión · {parcel.estimatedMonthlyPropertyTax}{" "}
              u./mes <HelpTooltip topic="taxes" />
            </dd>
          </div>
        </dl>
        {(() => {
          const load = parcelLoadFor(indexAssetStatus(economy), parcel.id);
          if (load.kind === "none" || load.kind === "unknown") return null;
          return (
            <div className="chip-row">
              <StatusChip
                icon={load.kind === "auction" || load.kind === "auction_bid" ? "auction" : "lien"}
                tone={
                  load.kind === "auction" || load.kind === "defaulted"
                    ? "loss"
                    : load.kind === "delinquent"
                      ? "arrears"
                      : load.kind === "auction_bid"
                        ? "opportunity"
                        : "lien"
                }
                label={encumbranceStatusLabel(load.kind)}
              />
              {load.detail.map((line) => (
                <span className="chip" key={line}>
                  {line}
                </span>
              ))}
            </div>
          );
        })()}
      </section>

      {context.pendingPlacement && context.placementHandlers ? (
        /**
         * V.d-7C · mientras hay una colocación abierta, el mapa es el protagonista: la ficha muestra
         * las candidatas legales del motor y el ensamblado/catálogo quedan detrás hasta confirmar o
         * cancelar. Cancelar aquí no deshace la propiedad de las parcelas.
         */
        <PlacementPanel
          blockers={context.placementBlockers}
          handlers={context.placementHandlers}
          pending={context.pendingPlacement}
          submitting={context.placementSubmitting}
        />
      ) : (
        <>
          {context.pendingSite ? (
            <SiteAssemblyPanel context={context} parcel={parcel} />
          ) : owned && vacant ? (
            <BuildCatalog
              availabilityKey={context.availabilityKey}
              calendar={calendar}
              checkAvailability={context.checkAvailability}
              economy={economy}
              onBeginPlacement={context.onBeginPlacement}
              onBeginSite={context.onBeginSite}
              parcel={parcel}
            />
          ) : null}
        </>
      )}

      <section className="panel-section">
        <h3>
          <UiIcon name="services" /> {vacant ? "Servicio potencial" : "Servicios"}{" "}
          <HelpTooltip topic="services" />
        </h3>
        <ul className="service-list" role="list">
          {(["security", "fire", "health", "education", "market"] as const).map((service) => {
            const value = vacant ? potential[service] : coverage[service];
            return (
              <li key={service}>
                <UiIcon
                  name={
                    service === "security"
                      ? "security"
                      : service === "fire"
                        ? "fire"
                        : service === "health"
                          ? "health"
                          : service === "education"
                            ? "education"
                            : "market"
                  }
                  size={14}
                />
                {serviceLabel(service)} {value} %
              </li>
            );
          })}
          <li>
            <UiIcon name="services" size={14} /> Transporte {coverage.transport} %
          </li>
          <li>
            <UiIcon name="city" size={14} /> Parques {coverage.parks} %
          </li>
        </ul>
      </section>

      <details className="panel-section">
        <summary>Detalle urbanístico</summary>
        <dl className="detail-grid">
          <div>
            <dt>Usos permitidos</dt>
            <dd>{parcel.allowedUses.map(landUseLabel).join(", ")}</dd>
          </div>
          <div>
            <dt>Usos actuales</dt>
            <dd>
              {parcel.currentUses.length === 0
                ? "Sin uso"
                : parcel.currentUses.map(landUseLabel).join(", ")}
            </dd>
          </div>
          <div>
            <dt>Aptitud productiva</dt>
            <dd className="resource-list">
              {(["cement", "brick", "steel"] as const).map((resource) => (
                <span key={resource}>
                  <ResourceIcon resource={resource} size={14} />
                  {parcel.productionSuitability[resource]} %
                </span>
              ))}
              <HelpTooltip topic="production_suitability" />
            </dd>
          </div>
          <div>
            <dt>Riesgo</dt>
            <dd>
              {parcel.regulatoryRiskPercent} %
              {parcel.permitStatus ? ` · permiso ${permitStatusLabel(parcel.permitStatus)}` : ""}
              {parcel.permitExpiresAtTick !== null
                ? ` · válido hasta el ${formatGameDate(parcel.permitExpiresAtTick, calendar)}`
                : ""}
              <HelpTooltip topic="permits" />
            </dd>
          </div>
        </dl>
      </details>

      {!owned && parcel.disposition === "marketable" && !context.pendingSite ? (
        <button
          className="primary-action"
          onClick={() => actions.buyParcel(parcel.id)}
          type="button"
        >
          <UiIcon name="money" />{" "}
          {context.pendingSite ? "Comprar para ampliar · " : "Comprar parcela · "}
          {parcel.marketValue} u.
        </button>
      ) : null}
      {owned && !vacant ? (
        <p className="muted">
          <UiIcon name="info" size={14} /> Este solar ya está edificado. Selecciona un edificio para
          gestionarlo.
        </p>
      ) : null}
    </>
  );
}

function SiteAssemblyPanel({
  context,
  parcel,
}: {
  context: PanelContext;
  parcel: ProjectedParcel;
}) {
  const pending = context.pendingSite;
  if (!pending) return null;
  const requirements = siteRequirementsFor(context.economy, pending.buildingType);
  if (!requirements) return null;
  const selected = pending.parcelIds.includes(parcel.id);
  const candidates = siteAssemblyCandidates(context.economy, pending);
  const purchaseCandidates = siteAssemblyPurchaseCandidates(context.economy, pending);
  const canAdd = candidates.some((candidate) => candidate.id === parcel.id);
  const canPurchase = purchaseCandidates.some((candidate) => candidate.id === parcel.id);
  const issues = siteAssemblyIssues(context.economy, pending);
  const area = pending.parcelIds.reduce(
    (total, id) =>
      total + (context.economy.parcels.find((candidate) => candidate.id === id)?.cells.length ?? 0),
    0,
  );
  const ready = issues.length === 0;
  return (
    <section aria-label="Ensamblado de solar" className="panel-section site-assembly">
      <h3>
        <UiIcon name="construction" /> Proyecto en preparación
      </h3>
      <p className="muted">
        {pending.parcelIds.length}/{requirements.requiredParcels} parcelas ·{" "}
        {pending.parcelIds.map((_, index) => `Solar ${index + 1}`).join(", ")}
      </p>
      <p className="muted">
        Superficie disponible: {area} celdas · mínima: {requirements.minCombinedAreaCells}
        {requirements.requireEdgeContiguous ? " y solares contiguos por borde." : "."}
      </p>
      {selected ? (
        <button
          onClick={() => context.onUpdateSite(removeParcelFromSite(pending, parcel.id))}
          type="button"
        >
          Quitar este solar
        </button>
      ) : canAdd ? (
        <button
          className="primary-action"
          onClick={() => context.onUpdateSite(addParcelToSite(context.economy, pending, parcel.id))}
          type="button"
        >
          <UiIcon name="construction" /> Añadir este solar
        </button>
      ) : canPurchase ? (
        <button
          className="primary-action"
          onClick={() => context.actions.buyParcel(parcel.id)}
          type="button"
        >
          <UiIcon name="money" /> Comprar para ampliar · {parcel.marketValue} u.
        </button>
      ) : null}
      {ready ? (
        <button
          className="primary-action"
          onClick={() =>
            context.onBeginPlacement(
              pending.buildingType,
              pending.parcelIds,
              pending.headquartersVariantId,
            )
          }
          type="button"
        >
          <UiIcon name="construction" /> Elegir ubicación para {pending.parcelIds.length} solares
        </button>
      ) : (
        <>
          <ul className="blocked-reasons" role="list">
            {issues.map((issue) => (
              <li key={issue}>
                <UiIcon name="warning" size={14} /> {siteAssemblyIssueMessage(issue)}
              </li>
            ))}
          </ul>
          <p className="muted">
            {purchaseCandidates.length > 0
              ? "Selecciona un solar marcado como disponible para comprarlo y añadirlo al proyecto."
              : "Selecciona los solares contiguos que faltan para iniciar la obra."}
          </p>
        </>
      )}
      <button className="text-action" onClick={context.onCancelSite} type="button">
        Cancelar proyecto
      </button>
    </section>
  );
}

/**
 * V.k.4 (el resumen nació en V.d-7C) · la plantilla de una cuadrilla. No mueve ni un agente y no
 * decide nada: el recuento por estado lo hace `crewRosterCounts`, la misma puerta por la que la
 * escena sabe quién está en obra. Mientras el panel formatee y la escena pinte a través de ese
 * helper, las dos superficies no pueden discrepar sobre la misma proyección.
 */
function crewRosterSummary(context: PanelContext, site: ProjectedSite, crewId: CrewId): string {
  const counts = crewRosterCounts({
    economy: context.economy,
    agents: context.projection.agents,
    siteId: site.id,
    crewId,
  });
  if (counts.length === 0) return "sin datos";
  return counts
    .map(({ state, members }) => `${members} ${crewStateLabel(state).toLowerCase()}`)
    .join(" · ");
}

function serviceLabel(service: "security" | "fire" | "health" | "education" | "market"): string {
  return {
    security: "Seguridad",
    fire: "Bomberos",
    health: "Salud",
    education: "Educación",
    market: "Mercado",
  }[service];
}

/**
 * V.d-UX.S · chip de estado del activo. El borde toma el tono de la única paleta del mapa, así que
 * el panel y el mundo nombran el mismo estado con el mismo color (D-103). El texto queda en la
 * tinta del panel para mantener el contraste legible.
 */
export function StatusChip({
  icon,
  tone,
  label,
}: {
  icon: UiIconName;
  tone: StatusTone;
  label: string;
}) {
  return (
    <span className="chip" style={{ borderColor: cssColor(STATUS_COLORS[tone]) }}>
      <UiIcon name={icon} size={12} /> {label}
    </span>
  );
}

/**
 * Explicación de satisfacción derivada de la proyección (renta, presupuesto y condición), con los
 * mismos modificadores que aplica el motor al cierre mensual; no introduce estado duplicado.
 */
function contractSatisfactionSummary(
  tenant: Economy["tenants"][number],
  building: ProjectedBuilding,
): { factors: string; atRisk: boolean } {
  const rentPenalty = building.effectiveRent > tenant.budget ? 20 : 0;
  const conditionPenalty = building.condition < 60 ? 10 : 0;
  const nextSatisfaction = Math.max(
    0,
    Math.min(100, tenant.satisfaction + 2 - rentPenalty - conditionPenalty),
  );
  const parts = ["+2 base"];
  if (rentPenalty > 0) parts.push("−20 renta sobre presupuesto");
  if (conditionPenalty > 0) parts.push("−10 condición bajo 60");
  return {
    factors: parts.join(" · "),
    atRisk: building.condition < 20 || nextSatisfaction < 30,
  };
}

function BuildingPanel({
  building,
  parcel,
  context,
}: {
  building: ProjectedBuilding;
  parcel: ProjectedParcel;
  context: PanelContext;
}) {
  const { economy, calendar, actions } = context;
  const world3dPreviewEnabled =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("world3d") === "1";
  const owned = building.ownerOrganizationId === PLAYER;
  /**
   * El estado de la pestaña se declara antes de cualquier retorno: un edificio rival delega en
   * `RivalPanel`, pero los hooks deben ejecutarse siempre en el mismo orden.
   */
  const [tab, setTab] = useState<PanelSection>("summary");
  /**
   * V.d-UX.S · routing reactivo. `useState(sección)` sólo se inicializa en el primer montaje, así
   * que un segundo badge sobre el mismo edificio no cambiaría la pestaña. El efecto consume cada
   * token una vez; al cambiar de edificio sin petición vuelve al resumen; el click manual del
   * jugador no pasa por aquí y se respeta.
   */
  const previousBuilding = useRef<string | null>(null);
  const consumedToken = useRef<number>(-1);
  const request = context.sectionRequest;
  useEffect(() => {
    const changed = previousBuilding.current !== building.id;
    previousBuilding.current = building.id;
    const fresh = request && request.token !== consumedToken.current ? request : undefined;
    if (fresh) consumedToken.current = fresh.token;
    setTab((current) => resolvePanelTab(current, changed, fresh));
  }, [building.id, request]);
  if (!owned) return <RivalPanel building={building} context={context} />;
  const option = economy.constructionOptions.find((entry) => entry.type === building.type);
  const production = economy.production.find((entry) => entry.buildingId === building.id);
  const contract = economy.insurance.contracts.find((entry) => entry.buildingId === building.id);
  const offers = economy.insurance.offers.filter((offer) => offer.buildingId === building.id);
  const compatibleTenants = economy.tenants.filter(
    (tenant) =>
      !tenant.activeContractBuildingId &&
      tenant.preferredBuildingType === building.type &&
      (!tenant.marketDistrictId || tenant.marketDistrictId === building.districtId),
  );
  const upgradeReasons = option
    ? upgradeBlockedReasons({ economy, option, alreadyUpgraded: building.upgraded })
    : [];
  const repairReasons = repairBlockedReasons({ economy, condition: building.condition });
  const occupied = building.tenantIds.length;
  const headquartersBase =
    building.type === "headquarters"
      ? context.projection.bases.find(
          (base) => base.organizationId === building.ownerOrganizationId,
        )
      : undefined;
  const headquartersAgents =
    building.type === "headquarters"
      ? context.projection.agents.filter(
          (agent) => agent.organizationId === building.ownerOrganizationId,
        )
      : [];
  const activeHeadquartersAgents = headquartersAgents.filter((agent) => agent.state !== "dead");
  const organizationOverview =
    economy.organizationOverview?.organizationId === building.ownerOrganizationId
      ? economy.organizationOverview
      : undefined;
  const headquartersSpecialties = [
    ["supervisor", "Supervisores"],
    ["construction_worker", "Peones"],
    ["maintenance_technician", "Técnicos"],
    ["enforcer", "Matones"],
  ] as const;
  const headquartersAvailability = {
    based: activeHeadquartersAgents.filter((agent) => agent.atBase && agent.state === "idle")
      .length,
    returning: activeHeadquartersAgents.filter((agent) => agent.returningToBase).length,
    working: activeHeadquartersAgents.filter((agent) => agent.state === "working").length,
    moving: activeHeadquartersAgents.filter((agent) => agent.state === "moving").length,
    injured: activeHeadquartersAgents.filter((agent) => agent.state === "injured").length,
  };
  const status = buildingStatusFor(indexAssetStatus(economy), building.id);
  const load = parcelLoadFor(indexAssetStatus(economy), parcel.id);
  return (
    <>
      {world3dPreviewEnabled ? <World3DBuildingPreview building={building} /> : null}
      <section className="panel-section entity-head entity-head-text-only">
        <div>
          <p className="entity-title">{buildingDisplayName(building.type)}</p>
          <p className="muted">
            {buildingStateLabel(building.state)} · nivel {building.level} ·{" "}
            {organizationDisplayName(building.ownerOrganizationId)}
          </p>
          {building.type !== "headquarters" ? (
            <p className="muted">
              Condición {building.condition} % · integridad {building.structuralIntegrity} %
            </p>
          ) : null}
          {building.type === "headquarters" ? (
            <div className="chip-row">
              <StatusChip icon="crew" tone="occupied" label="Centro de operaciones" />
            </div>
          ) : status ? (
            <div className="chip-row">
              {status.upgraded ? (
                <StatusChip icon="upgrade" tone="upgrade" label="Mejorado" />
              ) : null}
              {status.occupancy !== "unknown" ? (
                <StatusChip
                  icon={status.occupancy === "production" ? "production" : "tenants"}
                  tone={
                    status.occupancy === "empty"
                      ? "vacancy"
                      : status.occupancy === "partial"
                        ? "partial"
                        : status.occupancy === "production"
                          ? "upkeep"
                          : "occupied"
                  }
                  label={occupancyText(status)}
                />
              ) : null}
              {status.insurance !== "unknown" ? (
                <StatusChip
                  icon="insurance"
                  tone={
                    status.insurance === "active"
                      ? "occupied"
                      : status.insurance === "lapsed"
                        ? "arrears"
                        : "uninsured"
                  }
                  label={insuranceText(economy, status)}
                />
              ) : null}
              {status.backlog > 0 ? (
                <StatusChip icon="expense" tone="arrears" label={`Atraso ${status.backlog} u.`} />
              ) : null}
              {load.kind !== "none" && load.kind !== "unknown" ? (
                <StatusChip
                  icon={load.kind === "auction" || load.kind === "auction_bid" ? "auction" : "lien"}
                  tone={
                    load.kind === "auction" || load.kind === "defaulted"
                      ? "loss"
                      : load.kind === "delinquent"
                        ? "arrears"
                        : load.kind === "auction_bid"
                          ? "opportunity"
                          : "lien"
                  }
                  label={encumbranceStatusLabel(load.kind)}
                />
              ) : null}
            </div>
          ) : null}
          {building.parcelIds.length > 1 ? (
            <p className="muted">
              Complejo sobre {building.parcelIds.length} parcelas · {building.footprintCells.length}{" "}
              celdas
            </p>
          ) : null}
        </div>
      </section>
      {building.type === "headquarters" ? (
        <section aria-label="Sede operativa" className="panel-section">
          <h3>Base de operaciones</h3>
          {headquartersBase ? (
            <p className="chip-row">
              <span
                className="status-chip"
                style={{
                  borderColor:
                    headquartersBase.visualIdentityId === "company_turquoise"
                      ? "#4DB6AC"
                      : "#D97757",
                }}
              >
                {headquartersBase.visualIdentityId === "company_turquoise"
                  ? "◆ Identidad turquesa"
                  : "▲ Identidad terracota"}
              </span>
            </p>
          ) : null}
          <p>
            {headquartersBase?.provisional
              ? "Sede no operativa; personal en el local provisional."
              : "Sede operativa; el personal disponible regresa aquí."}
          </p>
          <p className="muted">{activeHeadquartersAgents.length} agentes en plantilla</p>
          <p className="muted">
            {headquartersSpecialties
              .map(
                ([specialty, label]) =>
                  `${label} ${activeHeadquartersAgents.filter((agent) => agent.specialty === specialty).length}`,
              )
              .join(" · ")}
          </p>
          <p className="muted">
            Disponibles {headquartersAvailability.based} · en tarea{" "}
            {headquartersAvailability.working} · viajando {headquartersAvailability.moving} ·
            heridos {headquartersAvailability.injured}
          </p>
          <p className="muted">Incluye la actividad de la organización en todos los distritos.</p>
        </section>
      ) : null}

      <nav aria-label="Secciones del edificio" className="tab-row">
        {(
          [
            ["summary", "Resumen", "info"],
            building.type === "headquarters"
              ? (["tenants", "Plantilla", "crew"] as const)
              : (["tenants", "Inquilinos", "tenants"] as const),
            ["maintenance", "Mantenimiento", "maintenance"],
            ["insurance", "Seguro", "insurance"],
            ["finance", "Finanzas", "finance"],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            aria-pressed={tab === id}
            className="tab"
            key={id}
            onClick={() => setTab(id)}
            type="button"
          >
            <UiIcon name={icon} size={14} /> {label}
          </button>
        ))}
      </nav>

      {tab === "summary" ? (
        <section className="panel-section">
          {building.type === "headquarters" ? (
            <>
              <h3>
                <UiIcon name="portfolio" /> Estado de la organización
              </h3>
              {organizationOverview ? (
                <dl className="detail-grid">
                  <div>
                    <dt>Resultado del mes</dt>
                    <dd>{signedAmount(economy.financials.period.netIncome)}</dd>
                  </div>
                  <div>
                    <dt>Caja</dt>
                    <dd>{formatMoney(economy.cash)}</dd>
                  </div>
                  <div>
                    <dt>Cartera en la ciudad</dt>
                    <dd>
                      {organizationOverview.buildings} edificios · {organizationOverview.parcels}{" "}
                      parcelas
                    </dd>
                  </div>
                  <div>
                    <dt>Obras en curso</dt>
                    <dd>{organizationOverview.constructionSites}</dd>
                  </div>
                  <div>
                    <dt>Plazas ocupadas</dt>
                    <dd>
                      {organizationOverview.occupiedUnits}/{organizationOverview.rentableCapacity}
                    </dd>
                  </div>
                  <div>
                    <dt>Plantilla activa</dt>
                    <dd>{activeHeadquartersAgents.length} agentes</dd>
                  </div>
                </dl>
              ) : (
                <p className="muted">Resumen global no disponible en esta proyección.</p>
              )}
              <p className="muted">
                Resultado acumulado de los movimientos registrados este mes para toda la
                organización. El detalle y la previsión están en Finanzas.
              </p>
              <button
                className="secondary-action"
                onClick={() => context.onOpenHub("portfolio")}
                type="button"
              >
                <UiIcon name="portfolio" /> Abrir Cartera
              </button>
            </>
          ) : (
            <>
              <dl className="detail-grid">
                <div>
                  <dt>Ocupación</dt>
                  <dd>{production ? "Producción" : `${occupied}/${building.capacity} plazas`}</dd>
                </div>
                <div>
                  <dt>Ingresos</dt>
                  <dd>
                    {production
                      ? `${production.averageOutputAmount.toFixed(2)} ${production.output}/ciclo`
                      : `${building.effectiveRent} u./plaza`}
                  </dd>
                </div>
                <div>
                  <dt>Gastos</dt>
                  <dd>{building.maintenanceCost} u./mes</dd>
                </div>
                <div>
                  <dt>Rentabilidad</dt>
                  <dd>
                    {production
                      ? `Aptitud ${production.suitabilityPercent} %`
                      : `${occupied * building.effectiveRent - building.maintenanceCost} u./mes`}
                    <HelpTooltip topic="profitability" />
                  </dd>
                </div>
              </dl>
              {production ? (
                <>
                  <p className="muted">
                    Ciclo {production.cycleProgress}/{production.cycleLength} · próximo +
                    {production.nextCycleOutputAmount} · coste {production.operatingCost} u. ·
                    condición {production.conditionPercent} % · ampliación{" "}
                    {production.upgradePercent} % ·{" "}
                    {production.paused ? "producción detenida" : "producción en marcha"}
                  </p>
                  {owned ? (
                    <button
                      onClick={() => actions.setProductionPaused(building.id, !production.paused)}
                      type="button"
                    >
                      <UiIcon name="production" />{" "}
                      {production.paused ? "Reanudar producción" : "Detener producción"}
                    </button>
                  ) : null}
                </>
              ) : null}
              {option && !building.upgraded ? (
                <button
                  disabled={upgradeReasons.length > 0}
                  onClick={() => actions.upgradeBuilding(building.id)}
                  title={
                    upgradeReasons.length > 0
                      ? "La mejora no está disponible todavía."
                      : "Iniciar mejora"
                  }
                  type="button"
                >
                  <UiIcon name="upgrade" /> Mejorar · {option.upgradeCost} u. ·{" "}
                  {option.upgradeWorkRequired} h
                </button>
              ) : building.upgraded ? (
                <p className="muted">Mejora completada.</p>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {tab === "tenants" ? (
        <section className="panel-section">
          {building.type === "headquarters" ? (
            <>
              <h3>
                <UiIcon name="crew" /> Plantilla de{" "}
                {organizationDisplayName(building.ownerOrganizationId)}
              </h3>
              <p className="muted">
                Recuento de toda la organización. La sede es el punto de regreso del personal
                disponible; sus tareas pueden estar en otros solares.
              </p>
              {headquartersSpecialties.map(([specialty, label]) => {
                const members = activeHeadquartersAgents.filter(
                  (agent) => agent.specialty === specialty,
                );
                const states = [
                  [
                    "en sede",
                    members.filter((agent) => agent.atBase && agent.state === "idle").length,
                  ],
                  ["en tarea", members.filter((agent) => agent.state === "working").length],
                  ["en camino", members.filter((agent) => agent.state === "moving").length],
                  ["heridos", members.filter((agent) => agent.state === "injured").length],
                  ["regresando", members.filter((agent) => agent.returningToBase).length],
                ] as const;
                return (
                  <p key={specialty}>
                    <strong>
                      {label}: {members.length}
                    </strong>
                    {members.length > 0 ? (
                      <span className="muted">
                        {" · "}
                        {states
                          .filter(([, count]) => count > 0)
                          .map(([state, count]) => `${count} ${state}`)
                          .join(" · ")}
                      </span>
                    ) : null}
                  </p>
                );
              })}
              <p className="muted">
                Total activo: {activeHeadquartersAgents.length} · en sede{" "}
                {headquartersAvailability.based} · regresando {headquartersAvailability.returning}
              </p>
            </>
          ) : production ? (
            <p className="muted">
              <UiIcon name="production" size={14} /> Una instalación productiva no se ocupa con
              hogares: su rendimiento depende de la aptitud y la condición.
            </p>
          ) : (
            <>
              <h3>
                <UiIcon name="tenants" /> Inquilinos
              </h3>
              {building.tenantIds.length === 0 ? (
                <p className="muted">Sin contratos activos.</p>
              ) : (
                <ul className="list-plain" role="list">
                  {building.tenantIds.map((tenantId) => {
                    const tenant = economy.tenants.find((entry) => entry.id === tenantId);
                    if (!tenant) return <li key={tenantId}>Inquilino</li>;
                    const summary = contractSatisfactionSummary(tenant, building);
                    return (
                      <li key={tenantId}>
                        {tenantProfileLabel(tenant.profile)} · satisfacción {tenant.satisfaction} %
                        · contrato {tenant.leaseRemaining} meses
                        <span className="muted">
                          {" "}
                          · {summary.factors}
                          {summary.atRisk
                            ? " · riesgo de salida forzosa (satisfacción < 30 o condición < 20)"
                            : ""}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {occupied < building.capacity ? (
                compatibleTenants.length > 0 ? (
                  <>
                    <p className="muted">
                      Solicitudes compatibles:{" "}
                      {(["household", "maker", "shopkeeper"] as const)
                        .map((segment) => ({
                          segment,
                          count: compatibleTenants.filter((tenant) => tenant.segmentId === segment)
                            .length,
                        }))
                        .filter((entry) => entry.count > 0)
                        .map(
                          (entry) =>
                            `${entry.count} ${tenantProfileLabel(entry.segment).toLowerCase()}`,
                        )
                        .join(" · ")}
                    </p>
                    <ul className="list-plain" role="list">
                      {compatibleTenants.map((tenant) => {
                        const blocked = tenantBlockedReason(tenant.budget, building.effectiveRent);
                        const deadline =
                          tenant.origin === "market"
                            ? `caduca en ${Math.max(0, economy.housingMarket.maximumSearchMonths - tenant.searchMonths)} meses`
                            : "reserva inicial, sin caducidad";
                        return (
                          <li key={tenant.id}>
                            <button
                              disabled={blocked !== null}
                              onClick={() => actions.assignTenant(building.id, tenant.id)}
                              type="button"
                            >
                              <UiIcon name="tenants" /> Ocupar con{" "}
                              {tenantProfileLabel(tenant.profile)} · presupuesto {tenant.budget}{" "}
                              u.
                            </button>
                            <span className="muted"> {deadline}</span>
                            {blocked ? <span className="muted"> · {blocked.message}</span> : null}
                          </li>
                        );
                      })}
                    </ul>
                  </>
                ) : (
                  <p className="muted">
                    No hay solicitudes compatibles disponibles. El mercado genera nuevas al cierre
                    mensual cuando hay vivienda asequible; tú decides a quién contratar.
                  </p>
                )
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {tab === "maintenance" ? (
        <section className="panel-section">
          {building.type === "headquarters" ? (
            <>
              <h3>
                <UiIcon name="maintenance" /> Mantenimiento de la cartera
              </h3>
              <dl className="detail-grid">
                <div>
                  <dt>Política</dt>
                  <dd>{maintenancePolicyLabel(economy.maintenance.policy)}</dd>
                </div>
                <div>
                  <dt>Carga mensual prevista</dt>
                  <dd>{formatMoney(economy.maintenance.monthlyCost)}</dd>
                </div>
                <div>
                  <dt>Atrasos acumulados</dt>
                  <dd>{formatMoney(economy.maintenance.backlog)}</dd>
                </div>
                <div>
                  <dt>Edificios con atrasos</dt>
                  <dd>{organizationOverview?.buildingsWithMaintenanceBacklog ?? "—"}</dd>
                </div>
              </dl>
              <button
                className="secondary-action"
                onClick={() => context.onOpenHub("portfolio")}
                type="button"
              >
                <UiIcon name="portfolio" /> Gestionar Cartera
              </button>
            </>
          ) : (
            <>
              <h3>
                <UiIcon name="maintenance" /> Mantenimiento <HelpTooltip topic="maintenance" />
              </h3>
              <p className="muted">
                Coste {building.maintenanceCost} u./mes · deuda acumulada {building.maintenanceDue}{" "}
                u. · política {maintenancePolicyLabel(economy.maintenance.policy)}
              </p>
              {building.maintenanceDue > building.maintenanceCost ? (
                <p className="muted">
                  <UiIcon name="expense" size={13} /> Atraso de mantenimiento:{" "}
                  {building.maintenanceDue - building.maintenanceCost} u. acumuladas al margen del
                  coste del mes.
                </p>
              ) : null}
              <button
                disabled={repairReasons.length > 0}
                onClick={() => actions.repairBuilding(building.id)}
                type="button"
              >
                <UiIcon name="maintenance" /> Reparar · {economy.maintenance.repairCost} u.
              </button>
              {repairReasons.length > 0 ? (
                <ul className="blocked-reasons" role="list">
                  {repairReasons.map((reason) => (
                    <li key={reason.code}>
                      <UiIcon name="warning" size={13} /> {reason.message}
                    </li>
                  ))}
                </ul>
              ) : null}
              <button
                disabled={building.state === "ruin"}
                onClick={() => actions.assignMaintenance(building.id)}
                type="button"
              >
                <UiIcon name="crew" /> Enviar técnico
              </button>
              {building.state === "ruin" ? (
                <button onClick={() => actions.clearRuin(building.id)} type="button">
                  <UiIcon name="construction" /> Despejar ruina
                </button>
              ) : null}
            </>
          )}
        </section>
      ) : null}

      {tab === "insurance" ? (
        <section className="panel-section">
          {building.type === "headquarters" ? (
            <>
              <h3>
                <UiIcon name="insurance" /> Seguros de la organización
              </h3>
              <dl className="detail-grid">
                <div>
                  <dt>Edificios cubiertos</dt>
                  <dd>{organizationOverview?.insuredBuildings ?? "—"}</dd>
                </div>
                <div>
                  <dt>Sin cobertura activa</dt>
                  <dd>{organizationOverview?.uninsuredBuildings ?? "—"}</dd>
                </div>
                <div>
                  <dt>Pólizas vencidas</dt>
                  <dd>
                    {
                      economy.insurance.contracts.filter((entry) => entry.status === "lapsed")
                        .length
                    }
                  </dd>
                </div>
                <div>
                  <dt>Primas mensuales</dt>
                  <dd>
                    {formatMoney(
                      economy.insurance.contracts
                        .filter((entry) => entry.status === "active")
                        .reduce((total, entry) => total + entry.premium, 0),
                    )}
                  </dd>
                </div>
              </dl>
              <button
                className="secondary-action"
                onClick={() => context.onOpenHub("portfolio")}
                type="button"
              >
                <UiIcon name="portfolio" /> Gestionar Cartera
              </button>
            </>
          ) : (
            <>
              <h3>
                <UiIcon name="insurance" /> Seguro <HelpTooltip topic="insurance" />
              </h3>
              {contract && (contract.status === "active" || contract.status === "lapsed") ? (
                <>
                  <p className="muted">
                    {insuranceCoverageLabel(contract.coverage)} · prima {contract.premium} u./mes ·
                    límite {contract.coverageLimit} u.
                    {contract.nextPremiumTick !== null
                      ? ` · próximo cobro el ${formatGameDate(contract.nextPremiumTick, calendar)}`
                      : ""}
                  </p>
                  {contract.status === "lapsed" ? (
                    <p className="muted">
                      <UiIcon name="warning" size={13} /> Póliza vencida: el edificio quedó sin
                      cobertura. Termínala para poder contratar una nueva.
                    </p>
                  ) : null}
                  <button onClick={() => actions.cancelInsurance(building.id)} type="button">
                    {contract.status === "lapsed" ? "Terminar póliza vencida" : "Cancelar seguro"}
                  </button>
                </>
              ) : offers.length > 0 ? (
                <ul className="list-plain" role="list">
                  {offers.map((offer) => (
                    <li key={offer.coverage}>
                      <button
                        disabled={economy.cash < offer.premium}
                        onClick={() => actions.buyInsurance(offer.buildingId, offer.coverage)}
                        type="button"
                      >
                        <UiIcon name="insurance" /> {insuranceCoverageLabel(offer.coverage)} ·{" "}
                        {offer.premium} u./mes · límite {offer.coverageLimit} u.
                      </button>
                      {economy.cash < offer.premium ? (
                        <span className="muted">
                          {" "}
                          Necesitas {offer.premium} u. y la caja no llega.
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">
                  No hay coberturas disponibles para este edificio.
                  {contract ? ` Estado actual: ${insuranceStatusLabel(contract.status)}.` : ""}
                </p>
              )}
            </>
          )}
        </section>
      ) : null}

      {tab === "finance" ? (
        <section className="panel-section">
          {building.type === "headquarters" ? (
            <>
              <h3>
                <UiIcon name="finance" /> Finanzas de la organización
              </h3>
              <p className="muted">Toda la ciudad · mes {economy.financials.period.month}</p>
              <dl className="detail-grid">
                <div>
                  <dt>Ingresos registrados</dt>
                  <dd>{formatMoney(economy.financials.period.income)}</dd>
                </div>
                <div>
                  <dt>Gastos registrados</dt>
                  <dd>{formatMoney(economy.financials.period.expenses)}</dd>
                </div>
                <div>
                  <dt>Resultado del mes</dt>
                  <dd>{signedAmount(economy.financials.period.netIncome)}</dd>
                </div>
                <div>
                  <dt>Flujo mensual previsto</dt>
                  <dd>{signedAmount(economy.financials.forecast.netCashFlow)}</dd>
                </div>
                <div>
                  <dt>Caja</dt>
                  <dd>{formatMoney(economy.cash)}</dd>
                </div>
                <div>
                  <dt>Caja al cierre prevista</dt>
                  <dd>{formatMoney(economy.financials.forecast.closingCash)}</dd>
                </div>
                <div>
                  <dt>Deuda</dt>
                  <dd>{formatMoney(economy.financials.liabilities)}</dd>
                </div>
                <div>
                  <dt>Patrimonio</dt>
                  <dd>{formatMoney(economy.financials.equity)}</dd>
                </div>
              </dl>
              <p className="muted">
                El resultado suma movimientos registrados del mes; la previsión estima el flujo de
                caja del próximo cierre.
              </p>
              <button
                className="secondary-action"
                onClick={() => context.onOpenHub("finance")}
                type="button"
              >
                <UiIcon name="finance" /> Abrir Finanzas
              </button>
            </>
          ) : (
            <>
              <h3>
                <UiIcon name="finance" /> Finanzas del activo <HelpPopover topic="portfolio" />
              </h3>
              <dl className="detail-grid">
                {assetFinanceRows(economy, building).map((row) => (
                  <div key={row.label}>
                    <dt>{row.label}</dt>
                    <dd>
                      {row.value}
                      {row.helpTopic ? <HelpTooltip topic={row.helpTopic} /> : null}
                    </dd>
                  </div>
                ))}
              </dl>
              <button
                className="secondary-action"
                onClick={() => context.onOpenHub("finance")}
                type="button"
              >
                <UiIcon name="finance" /> Abrir Finanzas
              </button>
              <AuctionCard actions={actions} economy={economy} parcel={parcel} />
            </>
          )}
        </section>
      ) : null}
    </>
  );
}

function AuctionCard({
  economy,
  parcel,
  actions,
}: {
  economy: Economy;
  parcel: ProjectedParcel;
  actions: GameActions;
}) {
  const auction = economy.banking.auctions.find(
    (entry) => entry.collateralParcelId === parcel.id && entry.status === "open",
  );
  if (!auction) return null;
  const bid = Math.max(auction.reservePrice, auction.highestBid + 1);
  return (
    <div className="notice-card">
      <p>
        <UiIcon name="auction" /> <strong>Garantía en subasta</strong> · reserva{" "}
        {auction.reservePrice} u. · puja actual {auction.highestBid} u.{" "}
        <HelpTooltip topic="auction" />
      </p>
      {auction.sellerOrganizationId === PLAYER ? (
        <button onClick={() => actions.requestRefinancing(auction.loanId, 12)} type="button">
          Refinanciar a 12 meses
        </button>
      ) : auction.highestBidderOrganizationId === PLAYER ? (
        <button onClick={() => actions.withdrawAuctionBid(auction.loanId)} type="button">
          Retirar puja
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
    </div>
  );
}

function ConstructionPanel({
  site,
  owned,
  context,
}: {
  site: ProjectedSite;
  owned: boolean;
  context: PanelContext;
}) {
  const { economy, calendar, actions } = context;
  const progress = Math.floor((site.progress / Math.max(1, site.workRequired)) * 100);
  // El ritmo real del motor es 2 unidades de obra por hora y cuadrilla con operarios presentes;
  // anunciar el residuo crudo como horas sobreestimaba 2–4× (P2-2).
  const assignedCrews = site.assignedCrewIds.length;
  const remainingHours = constructionHoursFor(Math.max(0, site.workRequired - site.progress), assignedCrews);
  const freeCrews = economy.crews.filter((crew) => !crew.assignedWorkOrderId);
  return (
    <>
      <section aria-label="Consejo de obra" className="panel-section construction-adviser">
        <IllustratedCharacter
          alt=""
          className="construction-adviser-character"
          decorative
          height={144}
          name="jefa_obra"
          variant="portrait"
          width={126}
        />
        <div>
          <p className="eyebrow">Jefa de obra</p>
          <p className="construction-adviser-message">
            {progress === 0
              ? "La obra está preparada. Asigna una cuadrilla para empezar."
              : `La obra avanza: ${progress} % completado.`}
          </p>
          <p className="muted">
            {assignedCrews === 0
              ? "Sin cuadrilla asignada: la obra no avanza."
              : `${formatGameDuration((remainingHours * calendar.ticksPerDay) / 24, calendar)} de trabajo restante con ${assignedCrews} ${assignedCrews === 1 ? "cuadrilla" : "cuadrillas"}.`}
          </p>
        </div>
      </section>
      <section className="panel-section entity-head entity-head-text-only">
        <div>
          <p className="eyebrow">Estado de obra</p>
          <p className="muted">
            {constructionKindLabel(site.kind)} · {organizationDisplayName(site.ownerOrganizationId)}
          </p>
          <div className="chip-row">
            <StatusChip
              icon={
                site.kind === "clear_ruin"
                  ? "demolition"
                  : site.kind === "upgrade"
                    ? "upgrade"
                    : site.kind === "repair"
                      ? "maintenance"
                      : "construction"
              }
              tone={site.kind === "clear_ruin" ? "loss" : "upkeep"}
              label={constructionKindLabel(site.kind)}
            />
          </div>
          <p className="muted">
            {assignedCrews === 0
              ? "Sin cuadrilla asignada: la obra no avanza"
              : `${formatGameDuration((remainingHours * calendar.ticksPerDay) / 24, calendar)} de trabajo restante con ${assignedCrews} ${assignedCrews === 1 ? "cuadrilla" : "cuadrillas"}`}
          </p>
          <p className="muted">
            {site.parcelIds.length} {site.parcelIds.length === 1 ? "solar" : "solares"} en el
            proyecto
          </p>
          {site.buildingType === "headquarters" ? (
            <p className="muted">
              Variante{" "}
              {site.headquartersVariantId === "courtyard" ? "patio de servicio" : "mirador urbano"}{" "}
              · acceso de servicio{" "}
              {site.headquartersAccess
                ? `${site.headquartersAccess.service.x}, ${site.headquartersAccess.service.y}`
                : "pendiente"}
            </p>
          ) : null}
        </div>
      </section>
      <section className="panel-section">
        <div
          aria-label={`Progreso ${progress} %`}
          className="progress"
          role="progressbar"
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={progress}
        >
          <span style={{ width: `${progress}%` }} />
        </div>
        <p className="muted">
          {progress} % completado ·{" "}
          {constructionStageLabel(constructionVisualStage(site.progress, site.workRequired))}
        </p>
        <h3>
          <UiIcon name="crew" /> Cuadrillas <HelpTooltip topic="crew" />
        </h3>
        {site.assignedCrewIds.length === 0 ? (
          <p className="muted">Ninguna cuadrilla asignada todavía.</p>
        ) : (
          <>
            <ul className="list-plain" role="list">
              {site.assignedCrewIds.map((crewId) => (
                <li key={crewId}>
                  <UiIcon name="crew" size={14} /> {crewDisplayName(crewId)} ·{" "}
                  {crewRosterSummary(context, site, crewId)}
                  {owned ? (
                    <>
                      {" "}
                      <button
                        className="text-action"
                        onClick={() => actions.releaseCrew(crewId)}
                        type="button"
                      >
                        Liberar
                      </button>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="muted">
              La obra sólo avanza con gente presente en el solar: los estados salen de la posición y
              la tarea que ya decide la simulación.
            </p>
          </>
        )}
        {owned ? (
          <ul className="list-plain" role="list">
            {freeCrews.map((crew) => (
              <li key={crew.id}>
                <button onClick={() => actions.assignCrew(crew.id, site.id)} type="button">
                  <UiIcon name="crew" /> Asignar {crewDisplayName(crew.id)}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {owned && freeCrews.length === 0 && site.assignedCrewIds.length === 0 ? (
          <p className="muted">No tienes una cuadrilla libre.</p>
        ) : null}
        <MaterialsHint economy={economy} />
        {owned ? (
          <button
            className="danger-action"
            onClick={() => actions.cancelConstruction(site.id)}
            type="button"
          >
            <UiIcon name="close" /> Cancelar obra
          </button>
        ) : null}
      </section>
    </>
  );
}

function MaterialsHint({ economy }: { economy: Economy }) {
  return (
    <p className="muted resource-row">
      Inventario:
      {(["cement", "brick", "steel"] as const).map((resource) => (
        <span key={resource}>
          <ResourceIcon resource={resource} size={14} /> {economy.inventory[resource]}
        </span>
      ))}
    </p>
  );
}

function RivalPanel({ building, context }: { building: ProjectedBuilding; context: PanelContext }) {
  const enforcer = context.projection.agents.find(
    (agent) =>
      agent.organizationId === PLAYER && agent.specialty === "enforcer" && agent.state === "idle",
  );
  return (
    <section className="panel-section">
      <p className="muted">
        Edificio rival · {buildingStateLabel(building.state)} · integridad{" "}
        {building.structuralIntegrity} %.
      </p>
      <p className="muted">
        <UiIcon name="info" size={14} /> Sólo se muestra lo que tu sistema de información puede
        conocer del rival.
      </p>
      <button
        disabled={!enforcer || building.state === "ruin" || building.state === "burning"}
        onClick={() => enforcer && context.actions.orderEnforcerSabotage(enforcer.id, building.id)}
        type="button"
      >
        <UiIcon name="rival" /> Ordenar sabotaje físico
      </button>
      {!enforcer ? <p className="muted">No tienes un enforcer libre para esta operación.</p> : null}
      {enforcer && (building.state === "ruin" || building.state === "burning") ? (
        <p className="muted">
          El objetivo ya no es sabotable: un edificio en ruinas o ardiendo no tiene nada más que
          dañar.
        </p>
      ) : null}
      {enforcer && building.state === "operational" ? (
        <p className="muted">
          Detección {context.economy.illegalRoute.detectionChancePercent} %: si te pillan sube el
          heat y la presión policial sobre tu empresa.
        </p>
      ) : null}
    </section>
  );
}

function FacilityPanel({
  facility,
  context,
}: {
  facility: ProjectedFacility;
  context: PanelContext;
}) {
  const world3dPreviewEnabled =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("world3d") === "1";
  const facilityBuilding = context.economy.buildings.find((building) =>
    facility.buildingIds.includes(building.id),
  );
  return (
    <section className="panel-section">
      {world3dPreviewEnabled && facilityBuilding ? (
        <World3DBuildingPreview building={facilityBuilding} />
      ) : null}
      <p className="entity-title">
        <UiIcon name="government" /> {facilityKindLabel(facility.kind)}
      </p>
      <p className="muted">Suelo municipal · gestionado por el Ayuntamiento; no es transferible.</p>
      <dl className="detail-grid">
        <div>
          <dt>Servicio</dt>
          <dd>{facilityServiceLabel(facility.serviceProfileId)}</dd>
        </div>
        <div>
          <dt>Capacidad de servicio</dt>
          <dd>{facility.serviceMetrics?.effectiveCapacity ?? "Sin informe"}</dd>
        </div>
        <div>
          <dt>Operador</dt>
          <dd>{organizationDisplayName(facility.operatorOrganizationId)}</dd>
        </div>
        <div>
          <dt>Acceso vial</dt>
          <dd>{facility.accessCells.length > 0 ? "Conectado" : "Sin conexión"}</dd>
        </div>
      </dl>
      {facility.serviceMetrics ? (
        <dl className="detail-grid">
          <div>
            <dt>Atendidas</dt>
            <dd>{facility.serviceMetrics.served}</dd>
          </div>
          <div>
            <dt>Utilización</dt>
            <dd>{facility.serviceMetrics.utilizationPercent} %</dd>
          </div>
        </dl>
      ) : (
        <p className="muted">{facilityMetricsSummary(null)}</p>
      )}
      <button
        className="secondary-action"
        onClick={() => context.onOpenHub("government")}
        type="button"
      >
        <UiIcon name="government" /> Ir al Ayuntamiento
      </button>
    </section>
  );
}

function PublicSpacePanel({ space }: { space: ProjectedPublicSpace }) {
  return (
    <section className="panel-section">
      <p className="entity-title">
        <UiIcon name="services" /> {publicSpaceKindLabel(space.kind)}
      </p>
      <p className="muted">
        Suelo municipal · {space.cells.length} celdas de espacio público gestionadas por el
        ayuntamiento.
      </p>
    </section>
  );
}
