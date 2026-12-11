import { useEffect, useState } from "react";

import type {
  BuildingType,
  DevelopmentAvailability,
  HeadquartersVariantId,
} from "@landlord/shared";

import { BuildingThumbnail } from "./building-thumbnail";
import {
  constructionBlockedReasons,
  developmentAvailabilityReason,
  reasonSummary,
} from "./disabled-reasons";
import { HelpPopover, HelpTooltip } from "./help";
import { ResourceIcon, UiIcon } from "./icons";
import {
  buildingTypeLabel,
  constructionHoursFor,
  formatGameDuration,
  resourceLabel,
} from "./labels";
import type {
  DevelopmentAvailabilityChecker,
  Economy,
  GameCalendar,
  ProjectedParcel,
} from "./types";
import type { PendingDevelopmentSite } from "./site-assembly";
import { placementEntryIssues } from "./placement";

/**
 * V.d-UX · catálogo de construcción visual (spec §7.3). Tarjetas con miniatura del asset real,
 * coste y función; el detalle explica materiales, capacidad/producción y el motivo exacto de
 * bloqueo. La elegibilidad la fija el motor (`permittedBuildingTypes`, inventario, caja y
 * cuadrillas proyectadas); aquí sólo se explica.
 */
type CategoryId = "housing" | "mixed" | "industry" | "production";

const CATEGORIES: ReadonlyArray<{ id: CategoryId; label: string }> = [
  { id: "housing", label: "Vivienda" },
  { id: "mixed", label: "Comercio y mixto" },
  { id: "industry", label: "Industria y logística" },
  { id: "production", label: "Producción" },
];

export const CATEGORY_BY_TYPE: Record<string, CategoryId> = {
  headquarters: "mixed",
  courtyard_home: "housing",
  row_house: "housing",
  apartment_block: "housing",
  workshop: "mixed",
  mixed_tenement: "mixed",
  warehouse: "industry",
  cement_plant: "production",
  brickworks: "production",
  steelworks: "production",
};

/** Texto que confirma que el solar abierto ya forma parte del proyecto. */
export function constructionActionLabel(requiredParcels: number): string {
  if (requiredParcels <= 1) return "Elegir ubicación";
  const remaining = requiredParcels - 1;
  return `Añadir ${remaining} solar${remaining === 1 ? "" : "es"}`;
}

/** Aviso visible antes de iniciar una colocación que requiere varios solares. */
export function multiParcelSelectionNotice(requiredParcels: number): string {
  const remaining = Math.max(0, requiredParcels - 1);
  return `Solar seleccionado incluido. Añade ${remaining} solar${remaining === 1 ? "" : "es"} contiguo${remaining === 1 ? "" : "s"} para completar el proyecto.`;
}

/** Agrupa las opciones por categoría real del catálogo; ninguna tarjeta queda fuera. */
export function groupConstructionOptions(
  options: Economy["constructionOptions"],
): Array<{ id: CategoryId; label: string; options: Economy["constructionOptions"] }> {
  return CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    options: options.filter((option) => CATEGORY_BY_TYPE[option.type] === category.id),
  })).filter((group) => group.options.length > 0);
}

export function BuildCatalog({
  economy,
  parcel,
  calendar,
  onBeginPlacement,
  onBeginSite,
  checkAvailability,
  availabilityKey,
}: {
  economy: Economy;
  parcel: ProjectedParcel;
  calendar: GameCalendar;
  checkAvailability: DevelopmentAvailabilityChecker;
  availabilityKey: string;
  /** V.d-7C · una parcela entra directo en colocación; el catálogo ya no construye a ciegas. */
  onBeginPlacement: (
    buildingType: BuildingType,
    parcelIds: readonly string[],
    variant?: HeadquartersVariantId,
  ) => void;
  onBeginSite: (site: PendingDevelopmentSite) => void;
}) {
  const [selected, setSelected] = useState<BuildingType | null>(null);
  const eligible = economy.constructionOptions
    .filter((option) => {
      if (option.municipal) return false;
      if (option.type !== "headquarters")
        return parcel.permittedBuildingTypes.includes(option.type);
      return (
        !economy.buildings.some(
          (building) =>
            building.ownerOrganizationId === "org_00000001" &&
            building.type === "headquarters" &&
            building.state !== "ruin",
        ) &&
        !economy.constructionSites.some(
          (site) =>
            site.ownerOrganizationId === "org_00000001" && site.buildingType === "headquarters",
        )
      );
    })
    .sort((left, right) => left.cost - right.cost);
  if (eligible.length === 0)
    return (
      <p className="empty-state">Este solar no admite ningún proyecto con el código actual.</p>
    );
  const selectedOption = eligible.find((option) => option.type === selected) ?? null;

  return (
    <section aria-label="Catálogo de construcción" className="build-catalog">
      <header className="section-heading">
        <h3>
          <UiIcon name="construction" /> Qué construir
        </h3>
        <HelpPopover topic="construction" />
      </header>
      {CATEGORIES.map((category) => {
        const options = eligible.filter((option) => CATEGORY_BY_TYPE[option.type] === category.id);
        if (options.length === 0) return null;
        return (
          <div className="build-category" key={category.id}>
            <p className="eyebrow">{category.label}</p>
            <div className="build-grid" role="list">
              {options.map((option) => {
                const reasons = constructionBlockedReasons({
                  option,
                  economy,
                  parcelOwned: true,
                  hasBuilding: parcel.buildingIds.length > 0,
                  permitted: parcel.permittedBuildingTypes.includes(option.type),
                });
                const disabled = reasons.length > 0;
                return (
                  <button
                    aria-pressed={selected === option.type}
                    className="construction-option build-card"
                    key={option.type}
                    onClick={() => setSelected(option.type)}
                    role="listitem"
                    type="button"
                  >
                    <BuildingThumbnail size={56} type={option.type} />
                    <span className="build-card-body">
                      <strong>{buildingTypeLabel(option.type)}</strong>
                      <span className="build-card-cost">
                        <UiIcon name="money" size={14} /> {option.cost} u.
                      </span>
                      <span className="build-card-function">
                        {option.production
                          ? `Produce ${resourceLabel(option.production.output)}`
                          : option.capacity > 0
                            ? `${option.capacity} plazas · renta ${option.baseRent} u.`
                            : "Almacenamiento sin plazas de alquiler"}
                      </span>
                      {disabled ? (
                        <span className="build-card-blocked">
                          <UiIcon name="warning" size={13} /> {reasonSummary(reasons)}
                        </span>
                      ) : (
                        <span className="build-card-ready">
                          <UiIcon name="success" size={13} /> Comprobar solar
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {selectedOption ? (
        <BuildDetail
          calendar={calendar}
          economy={economy}
          onClose={() => setSelected(null)}
          onBeginPlacement={onBeginPlacement}
          option={selectedOption}
          onBeginSite={onBeginSite}
          parcel={parcel}
          checkAvailability={checkAvailability}
          availabilityKey={availabilityKey}
        />
      ) : null}
    </section>
  );
}

function BuildDetail({
  option,
  economy,
  parcel,
  calendar,
  onBeginPlacement,
  onBeginSite,
  onClose,
  checkAvailability,
  availabilityKey,
}: {
  option: Economy["constructionOptions"][number];
  economy: Economy;
  parcel: ProjectedParcel;
  calendar: GameCalendar;
  checkAvailability: DevelopmentAvailabilityChecker;
  availabilityKey: string;
  onBeginPlacement: (
    buildingType: BuildingType,
    parcelIds: readonly string[],
    variant?: HeadquartersVariantId,
  ) => void;
  onBeginSite: (site: PendingDevelopmentSite) => void;
  onClose: () => void;
}) {
  const [headquartersVariant, setHeadquartersVariant] = useState<HeadquartersVariantId>("cupola");
  const requestKey = `${economy.district.id}|${parcel.id}|${option.type}|${availabilityKey}`;
  const [availabilityAnswer, setAvailabilityAnswer] = useState<{
    key: string;
    value: DevelopmentAvailability | null;
  } | null>(null);
  const availability =
    availabilityAnswer?.key === requestKey ? availabilityAnswer.value : undefined;
  useEffect(() => {
    let discarded = false;
    setAvailabilityAnswer(null);
    void checkAvailability({
      districtId: economy.district.id,
      anchorParcelId: parcel.id,
      buildingType: option.type,
    })
      .then((value) => {
        if (!discarded) setAvailabilityAnswer({ key: requestKey, value });
      })
      .catch(() => {
        if (!discarded) setAvailabilityAnswer({ key: requestKey, value: null });
      });
    return () => {
      discarded = true;
    };
  }, [availabilityKey, checkAvailability, economy.district.id, option.type, parcel.id, requestKey]);
  const blockedReasons = constructionBlockedReasons({
    option,
    economy,
    parcelOwned: true,
    hasBuilding: parcel.buildingIds.length > 0,
    permitted: parcel.permittedBuildingTypes.includes(option.type),
  });
  const availabilityIssue =
    availability?.rejection !== null && availability?.rejection !== undefined
      ? developmentAvailabilityReason(availability.rejection)
      : null;
  const requestIssue =
    availability === null
      ? {
          code: "availability_check_failed",
          message: "No se pudo comprobar la legalidad del solar. Inténtalo de nuevo.",
        }
      : null;
  const acquisitionCost = availability?.available ? availability.acquisitionCost : 0;
  const requiredCash = option.cost + acquisitionCost;
  const reasons = blockedReasons.filter(
    (reason) => !(availability?.available && reason.code === "not_enough_cash"),
  );
  if (availability?.available && economy.cash < requiredCash)
    reasons.push({
      code: "not_enough_cash",
      message: `Te faltan ${requiredCash - economy.cash} u. entre la compra de solares y el inicio de la obra.`,
    });
  if (availabilityIssue) reasons.push(availabilityIssue);
  if (requestIssue) reasons.push(requestIssue);
  const isPlanningMultiParcel = option.siteRequirements.requiredParcels > 1;
  /** Entrar a ver el mapa sólo lo impide lo que invalida el solar, no la tesorería (§33). */
  const entryIssues = [
    ...placementEntryIssues(blockedReasons),
    ...(availabilityIssue ? [availabilityIssue.message] : []),
    ...(requestIssue ? [requestIssue.message] : []),
  ];
  return (
    <div
      aria-label={`Detalle de ${buildingTypeLabel(option.type)}`}
      className="build-detail"
      role="group"
    >
      <header className="section-heading">
        <h4>
          <BuildingThumbnail size={44} type={option.type} /> {buildingTypeLabel(option.type)}
        </h4>
        <button aria-label="Cerrar detalle" className="icon-button" onClick={onClose} type="button">
          <UiIcon name="close" size={14} />
        </button>
      </header>
      <p className="muted">
        {option.production
          ? `Produce ${resourceLabel(option.production.output)} para tus obras y para el mercado.`
          : `${option.capacity} plazas de alquiler; renta base ${option.baseRent} u. por plaza y mes.`}
      </p>
      <dl className="detail-grid">
        <div>
          <dt>Caja</dt>
          <dd>
            {option.cost} u.{option.cost !== option.baseCost ? ` (base ${option.baseCost})` : ""}
          </dd>
        </div>
        <div>
          <dt>Trabajo</dt>
          <dd>
            {formatGameDuration(
              (constructionHoursFor(option.workRequired * 2, 1) * calendar.ticksPerDay) / 24,
              calendar,
            )}{" "}
            de obra con 1 cuadrilla ·{" "}
            {formatGameDuration(
              (constructionHoursFor(option.workRequired * 2, 2) * calendar.ticksPerDay) / 24,
              calendar,
            )}{" "}
            con 2
          </dd>
        </div>
        <div>
          <dt>Materiales</dt>
          <dd className="resource-list">
            {(["cement", "brick", "steel"] as const).map((resource) => (
              <span
                className={
                  option.resources[resource] > economy.inventory[resource] ? "resource-missing" : ""
                }
                key={resource}
              >
                <ResourceIcon resource={resource} size={14} />
                {option.resources[resource]}
              </span>
            ))}
          </dd>
        </div>
        {option.production ? (
          <div>
            <dt>Producción</dt>
            <dd>
              +{option.production.outputAmount} cada {option.production.cycleLength} h · coste{" "}
              {option.production.operatingCost} u.
            </dd>
          </div>
        ) : (
          <div>
            <dt>Renta</dt>
            <dd>{option.baseRent} u. por plaza y mes</dd>
          </div>
        )}
        <div>
          <dt>Usos</dt>
          <dd>{option.allowedUses.length} uso(s) compatibles con el código</dd>
        </div>
        <div>
          <dt>Solar</dt>
          <dd>
            {option.siteRequirements.requiredParcels} parcela(s) · mínimo{" "}
            {option.siteRequirements.minCombinedAreaCells} celdas
            {option.siteRequirements.requireEdgeContiguous ? " · contiguas por borde" : ""}
          </dd>
        </div>
        <div>
          <dt>Mejora</dt>
          <dd>
            {option.upgradeCost} u. ·{" "}
            {option.production ? "producción +25 %" : `renta +${option.upgradeRentBonusPercent} %`}
          </dd>
        </div>
      </dl>
      {availability?.available ? (
        <p className="positive-note">
          <UiIcon name="success" size={14} /> Solar legal confirmado por el motor.
        </p>
      ) : null}
      {availability === undefined ? (
        <p aria-live="polite" className="muted" role="status">
          Comprobando si este solar puede formar un proyecto legal…
        </p>
      ) : null}
      {reasons.length > 0 ? (
        <ul className="blocked-reasons" role="list">
          {reasons.map((reason) => (
            <li key={reason.code}>
              <UiIcon name="warning" size={14} /> {reason.message}
            </li>
          ))}
        </ul>
      ) : null}
      {option.type === "headquarters" ? (
        <fieldset className="detail-grid">
          <legend>Arquitectura de la sede</legend>
          <label>
            <input
              checked={headquartersVariant === "cupola"}
              name="headquarters-variant"
              onChange={() => setHeadquartersVariant("cupola")}
              type="radio"
            />{" "}
            Mansión urbana con mirador
          </label>
          <label>
            <input
              checked={headquartersVariant === "courtyard"}
              name="headquarters-variant"
              onChange={() => setHeadquartersVariant("courtyard")}
              type="radio"
            />{" "}
            Residencia con patio de servicio
          </label>
        </fieldset>
      ) : null}
      <button
        className="primary-action"
        disabled={entryIssues.length > 0 || !availability?.available}
        onClick={() =>
          option.siteRequirements.requiredParcels === 1
            ? onBeginPlacement(
                option.type,
                [parcel.id],
                option.type === "headquarters" ? headquartersVariant : undefined,
              )
            : onBeginSite({
                buildingType: option.type,
                anchorParcelId: parcel.id,
                parcelIds: [parcel.id],
                targetParcelIds: availability?.parcelIds ?? [parcel.id],
                purchaseParcelIds: availability?.purchaseParcelIds ?? [],
                ...(option.type === "headquarters"
                  ? { headquartersVariantId: headquartersVariant }
                  : {}),
              })
        }
        type="button"
      >
        <UiIcon name="construction" />{" "}
        {availability === undefined
          ? "Comprobando solar…"
          : constructionActionLabel(option.siteRequirements.requiredParcels)}
      </button>
      {isPlanningMultiParcel ? (
        <p aria-live="polite" className="multi-parcel-notice" role="status">
          <UiIcon name="success" size={14} />{" "}
          {availability?.available && availability.purchaseParcelIds.length > 0
            ? `Solar seleccionado incluido. Compra ${availability.purchaseParcelIds.length} solar${availability.purchaseParcelIds.length === 1 ? "" : "es"} contiguo${availability.purchaseParcelIds.length === 1 ? "" : "s"} para completar el proyecto.`
            : multiParcelSelectionNotice(option.siteRequirements.requiredParcels)}
        </p>
      ) : null}
      <p className="muted">
        <HelpTooltip topic="crew" /> Una cuadrilla libre debe quedar asignada para que la obra
        avance.
      </p>
    </div>
  );
}
