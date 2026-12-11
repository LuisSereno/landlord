import { useState } from "react";

import type { PublicDistrictSummary } from "@landlord/shared";

const ROLE_LABELS: Record<string, string> = {
  civic_core: "Núcleo cívico",
  mixed_core: "Mixto",
  commercial_corridor: "Corredor comercial",
  urban_residential: "Residencial urbano",
  low_density_residential: "Residencial baja densidad",
  industrial_logistics: "Industria y logística",
  institutional: "Institucional",
  green_open_space: "Verde",
};

const MINIMAP_ROLE_LABELS: Record<string, string> = {
  civic_core: "Núcleo cívico",
  mixed_core: "Mixto",
  commercial_corridor: "Comercial",
  urban_residential: "Residencial",
  low_density_residential: "Baja densidad",
  industrial_logistics: "Industrial",
  institutional: "Institucional",
  green_open_space: "Zona verde",
};

/**
 * Vista estratégica de ciudad: la cuadrícula 3×3 con un resumen comparable por distrito (D-088).
 * Seleccionar un distrito cambia sólo lo que dibuja el mapa; no es una acción de juego.
 */
export function CityView({
  districts,
  observedDistrictId,
  onSelect,
}: {
  districts: PublicDistrictSummary[];
  observedDistrictId: string;
  onSelect: (districtId: string) => void;
}) {
  const ordered = [...districts].sort(
    (left, right) => left.slotY - right.slotY || left.slotX - right.slotX,
  );
  const observed = ordered.find((district) => district.id === observedDistrictId);
  return (
    <section className="side-panel" aria-label="Ciudad">
      <div className="panel-heading">
        <h3>Ciudad</h3>
        <span className="panel-hint">
          {ordered.length} {ordered.length === 1 ? "distrito" : "distritos"} · selecciona uno para
          verlo en el mapa
        </span>
      </div>
      <div className="city-grid" role="grid" aria-label="Distritos">
        {ordered.map((district) => {
          const selected = district.id === observedDistrictId;
          return (
            <button
              key={district.id}
              type="button"
              role="gridcell"
              className={selected ? "city-tile city-tile-selected" : "city-tile"}
              aria-pressed={selected}
              onClick={() => onSelect(district.id)}
            >
              <strong>{district.name}</strong>
              <span className="city-role">{ROLE_LABELS[district.role] ?? district.role}</span>
              <span>
                {district.vacantUnits} vacantes · {district.marketableParcels} solares libres
              </span>
              <span>Suelo medio {district.averageLandValue} u.</span>
            </button>
          );
        })}
      </div>
      {observed ? (
        <section aria-label={`Detalle de ${observed.name}`} className="city-detail">
          <strong>{observed.name}</strong>
          <span>
            {observed.ownBuildings} propias · {observed.rivalBuildings} rival · renta{" "}
            {observed.rentIndexPercent}%
          </span>
          <span>
            {observed.facilities} equipamientos · {observed.publicSpaces} espacios públicos
            {observed.alerts > 0 ? ` · ${observed.alerts} alerta(s)` : ""}
          </span>
        </section>
      ) : null}
    </section>
  );
}

/**
 * Acceso rápido a los nueve distritos desde la escena. Es una vista esquemática: la proyección
 * pública aporta posición y resumen, y cambiar de zona sólo cambia el distrito que observa Phaser.
 */
export function CityMinimap({
  districts,
  observedDistrictId,
  onSelect,
}: {
  districts: PublicDistrictSummary[];
  observedDistrictId: string;
  onSelect: (districtId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const ordered = [...districts].sort(
    (left, right) => left.slotY - right.slotY || left.slotX - right.slotX,
  );
  const observed = ordered.find((district) => district.id === observedDistrictId);

  return (
    <aside className={expanded ? "city-minimap city-minimap-open" : "city-minimap"}>
      <button
        aria-controls={expanded ? "city-minimap-grid" : undefined}
        aria-expanded={expanded}
        className="city-minimap-toggle"
        onClick={() => setExpanded((current) => !current)}
        type="button"
      >
        <span aria-hidden="true" className="city-minimap-stamp">
          <UiMapGlyph />
        </span>
        <span className="city-minimap-current">
          <strong>Ciudad</strong>
          <span>{observed?.name ?? "Distrito"}</span>
        </span>
        <span className="city-minimap-count">
          {ordered.length} {ordered.length === 1 ? "barrio" : "barrios"}
        </span>
        <span aria-hidden="true" className="city-minimap-chevron">
          {expanded ? "−" : "+"}
        </span>
      </button>
      {expanded ? (
        <div className="city-minimap-content" id="city-minimap-grid">
          <div
            aria-label={`Mapa global de ${ordered.length} ${ordered.length === 1 ? "barrio" : "barrios"}`}
            className="city-minimap-grid"
            role="group"
          >
            {ordered.map((district) => {
              const selected = district.id === observedDistrictId;
              const alerts = district.alerts > 0 ? `${district.alerts} alertas` : "sin alertas";
              return (
                <button
                  aria-label={`${district.name}, ${ROLE_LABELS[district.role] ?? district.role}, ${district.ownBuildings} propios, ${district.rivalBuildings} rivales, ${alerts}`}
                  aria-pressed={selected}
                  className={
                    selected
                      ? "city-minimap-district city-minimap-district-selected"
                      : "city-minimap-district"
                  }
                  key={district.id}
                  onClick={() => onSelect(district.id)}
                  type="button"
                >
                  <strong>{district.name}</strong>
                  <span className="city-minimap-role">
                    {MINIMAP_ROLE_LABELS[district.role] ??
                      ROLE_LABELS[district.role] ??
                      district.role}
                  </span>
                  <span>
                    {district.ownBuildings} propios · {district.rivalBuildings} rivales
                  </span>
                  {district.alerts > 0 ? (
                    <span className="city-minimap-alert">{alerts}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <p className="city-minimap-hint">Elige un distrito para verlo en el mapa</p>
        </div>
      ) : null}
    </aside>
  );
}

function UiMapGlyph() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
      <path d="M9 3v15m6-12v15" />
      <path d="m5 9 2-1m10 8 2-1" />
    </svg>
  );
}
