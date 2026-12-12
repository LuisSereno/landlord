import { useEffect, useId, useState } from "react";

import type { GameSession } from "../session/use-game-session";
import { HelpTooltip, helpCatalog, type HelpTopicKey } from "./help";
import { ResourceIcon, UiIcon, type UiIconName } from "./icons";
import { alertSeverityLabel, formatGameDate, formatMoney } from "./labels";
import {
  OVERLAY_GROUPS,
  OVERLAY_OPTIONS,
  overlayOption,
  type MapOverlay,
  type OverlayGroupId,
} from "./overlay-catalog";
import type { OnboardingAction, OnboardingStep } from "./onboarding";
import {
  groupNotifications,
  notificationCategoryTitle,
  unreadCount,
  type GameNotification,
} from "./notifications";
import type { HubKind } from "./types";
import type { VisualMood } from "../visual-mood";
import type { VisualDirection } from "../visual-direction";
import { SectionIcon, type SectionIconId } from "./section-icons";

export const SIMULATION_SPEEDS = [1, 2, 4, 8, 16] as const;
type SimulationSpeed = (typeof SIMULATION_SPEEDS)[number];

/** El avance rápido recorre las velocidades soportadas sin añadir una fila de controles al HUD. */
export function nextSimulationSpeed(speed: SimulationSpeed): SimulationSpeed {
  return SIMULATION_SPEEDS[(SIMULATION_SPEEDS.indexOf(speed) + 1) % SIMULATION_SPEEDS.length]!;
}

export function effectiveSpeedFeedback(requestedSpeed: SimulationSpeed, effectiveSpeed: number | null) {
  if (
    effectiveSpeed === null ||
    !Number.isFinite(effectiveSpeed) ||
    Math.abs(effectiveSpeed - requestedSpeed) / requestedSpeed < 0.15
  )
    return null;
  return `Solicitada ${requestedSpeed}× · efectiva ${effectiveSpeed.toFixed(1)}×`;
}

export function SimulationSpeedControl({
  speed,
  effectiveSpeed,
  onChange,
  disabled,
}: {
  speed: SimulationSpeed;
  effectiveSpeed: number | null;
  onChange: (speed: SimulationSpeed) => void;
  disabled?: boolean;
}) {
  const nextSpeed = nextSimulationSpeed(speed);
  const feedback = effectiveSpeedFeedback(speed, effectiveSpeed);
  return (
    <>
      <button
        aria-label={`Velocidad solicitada ${speed}×. Pulsar para cambiar a ${nextSpeed}×`}
        className="speed-button"
        disabled={disabled}
        onClick={() => onChange(nextSpeed)}
        title="Cambiar velocidad de simulación"
        type="button"
      >
        » {speed}×
      </button>
      {feedback ? (
        <span aria-live="polite" className="speed-effective-status" role="status">
          {feedback}
        </span>
      ) : null}
    </>
  );
}

/**
 * V.d-UX · HUD superior compacto (spec §5.2). Sólo estado de consulta frecuente y accesos
 * globales; el detalle vive en el panel contextual o en los hubs. El mapa ocupa el resto.
 */
export function GameHud({
  session,
  districtName,
  unread,
  onOpenHub,
  onOpenCity,
  onToggleNotifications,
  onToggleHelp,
  debug,
  onToggleDebug,
  notificationsOpen,
  helpOpen,
  visualMood,
  onVisualMoodChange,
  artQa,
  visualDirection,
  onVisualDirectionChange,
}: {
  session: GameSession;
  districtName: string;
  unread: number;
  onOpenHub: (hub: HubKind) => void;
  onOpenCity: () => void;
  onToggleNotifications: () => void;
  onToggleHelp: () => void;
  debug: boolean;
  onToggleDebug: () => void;
  notificationsOpen: boolean;
  helpOpen: boolean;
  visualMood: VisualMood;
  onVisualMoodChange: (mood: VisualMood) => void;
  artQa: boolean;
  visualDirection: VisualDirection;
  onVisualDirectionChange: (direction: VisualDirection) => void;
}) {
  const { economy, projection, runState, speed, message } = session;
  const calendar = economy?.gameTime;
  return (
    <>
      <header className="hud">
        <div className="hud-left">
          <span className="hud-brand">
            <UiIcon name="city" size={20} /> Landlord
          </span>
          <button
            aria-label={`Abrir Ciudad. Distrito actual: ${districtName}`}
            className="hud-district"
            onClick={onOpenCity}
            title={`Ciudad · ${districtName}`}
            type="button"
          >
            <SectionIcon className="hud-section-icon" name="city" />
            <span className="hud-district-copy">
              <small>Distrito actual</small>
              <strong>{districtName}</strong>
            </span>
          </button>
        </div>
        <div className="hud-metrics" aria-label="Estado de la empresa">
          <button
            aria-label="Abrir Finanzas"
            className="metric-chip metric-chip-button"
            onClick={() => onOpenHub("finance")}
            type="button"
          >
            <UiIcon name="money" size={15} />
            <span className="metric-label">Caja</span>
            <span className="metric-value">{economy ? formatMoney(economy.cash) : "—"}</span>
          </button>
          <span className="metric-chip">
            <UiIcon name="calendar" size={15} />
            <span className="metric-label">Fecha</span>
            <span className="metric-value">
              {calendar && projection
                ? `${formatGameDate(projection.tick, calendar)} · ${String(calendar.hour).padStart(2, "0")}:00`
                : "—"}
            </span>
          </span>
          <button
            aria-label="Abrir mercado de materiales en Finanzas"
            className="metric-chip metric-chip-button resource-chip"
            onClick={() => onOpenHub("finance")}
            title="Abrir mercado de materiales"
            type="button"
          >
            {(["cement", "brick", "steel"] as const).map((resource) => (
              <span className="resource-inline" key={resource}>
                <ResourceIcon resource={resource} size={14} />
                <span className="metric-value">{economy ? economy.inventory[resource] : "—"}</span>
              </span>
            ))}
          </button>
          <span className="metric-chip">
            <UiIcon name="crew" size={15} />
            <span className="metric-label">Cuadrilla</span>
            <span className="metric-value">
              {economy ? `${economy.crew.used}/${economy.crew.capacity}` : "—"}
            </span>
          </span>
        </div>
        <div className="hud-controls">
          <div aria-label="Visualización" className="visual-mood-switch" role="group">
            <button
              aria-pressed={visualMood === "day"}
              className="visual-mood-button"
              onClick={() => onVisualMoodChange("day")}
              type="button"
            >
              Día
            </button>
            <button
              aria-pressed={visualMood === "night"}
              className="visual-mood-button"
              onClick={() => onVisualMoodChange("night")}
              type="button"
            >
              Noche
            </button>
          </div>
          {artQa && (
            <div
              aria-label="Comparación de dirección visual"
              className="visual-mood-switch"
              role="group"
            >
              <button
                aria-pressed={visualDirection === "graphic_civic"}
                className="visual-mood-button"
                onClick={() => onVisualDirectionChange("graphic_civic")}
                type="button"
              >
                Control
              </button>
              <button
                aria-pressed={visualDirection === "material_maquette_candidate"}
                className="visual-mood-button"
                onClick={() => onVisualDirectionChange("material_maquette_candidate")}
                type="button"
              >
                Maqueta
              </button>
            </div>
          )}
          <button
            aria-label="Abrir Gobierno"
            className="hud-text-button hud-nav-button"
            onClick={() => onOpenHub("government")}
            title="Gobierno"
            type="button"
          >
            <SectionIcon className="hud-section-icon" name="government" />
            <span className="hud-nav-label">Gobierno</span>
          </button>
          <button
            aria-label="Abrir Finanzas"
            className="hud-text-button hud-nav-button"
            onClick={() => onOpenHub("finance")}
            title="Finanzas"
            type="button"
          >
            <SectionIcon className="hud-section-icon" name="finance" />
            <span className="hud-nav-label">Finanzas</span>
          </button>
          <button
            aria-label="Abrir Cartera"
            className="hud-text-button hud-nav-button"
            onClick={() => onOpenHub("portfolio")}
            title="Cartera"
            type="button"
          >
            <SectionIcon className="hud-section-icon" name="portfolio" />
            <span className="hud-nav-label">Cartera</span>
          </button>
          <button
            aria-label={runState === "running" ? "Pausar simulación" : "Continuar simulación"}
            aria-pressed={runState === "running"}
            className="icon-button"
            disabled={!session.client}
            onClick={() => void session.toggleRunState()}
            type="button"
          >
            <UiIcon name={runState === "running" ? "pause" : "play"} size={16} />
          </button>
          <SimulationSpeedControl
            effectiveSpeed={session.effectiveSpeed}
            onChange={(nextSpeed) => void session.changeSpeed(nextSpeed)}
            speed={speed}
            disabled={!session.client}
          />
          <button
            aria-expanded={notificationsOpen}
            aria-label={`Notificaciones${unread > 0 ? `: ${unread} sin leer` : ""}`}
            className="icon-button bell-button"
            onClick={onToggleNotifications}
            type="button"
          >
            <UiIcon name="notifications" size={17} />
            {unread > 0 ? <span className="bell-count">{unread}</span> : null}
          </button>
          <button
            aria-expanded={helpOpen}
            aria-label="Abrir ayuda"
            className="icon-button"
            onClick={onToggleHelp}
            type="button"
          >
            <UiIcon name="help" size={17} />
          </button>
          <div className="hud-save-actions" role="group" aria-label="Guardados de partida">
            <button
              className="hud-text-button"
              disabled={!session.client}
              onClick={() => void session.saveSnapshot()}
              title="Guarda la partida en este navegador"
              type="button"
            >
              <UiIcon name="save" size={15} /> Guardar local
            </button>
            <button
              className="hud-text-button"
              disabled={!session.client}
              onClick={() => void session.downloadSnapshot()}
              title="Descarga un archivo JSON para conservar o compartir"
              type="button"
            >
              Exportar JSON
            </button>
            <button
              className="hud-text-button"
              disabled={!session.client}
              onClick={() => void session.loadSnapshot()}
              title="Vuelve al último guardado manual de este navegador"
              type="button"
            >
              <UiIcon name="load" size={15} /> Restaurar
            </button>
            <HelpTooltip topic="save_actions" />
          </div>
          {debug ? (
            <>
              <a className="hud-text-button" href="/art-lab">
                Art Lab
              </a>
              <button
                aria-pressed={helpOpen}
                className="hud-text-button"
                onClick={onToggleDebug}
                type="button"
              >
                <UiIcon name="info" size={15} /> Debug
              </button>
            </>
          ) : null}
        </div>
      </header>
      {message ? (
        <p aria-live="polite" className="status-strip" role="status">
          {message}
        </p>
      ) : null}
    </>
  );
}

/**
 * V.d-UX.S · icono por grupo de capas, exportado para que el test del catálogo pueda exigir que
 * todo grupo declarado tiene icono. Un grupo nuevo sin entrada aquí era antes un fallo silencioso.
 */
export const OVERLAY_GROUP_ICONS: Record<OverlayGroupId, UiIconName> = {
  ownership: "ownership",
  value: "land-value",
  use: "zoning",
  services: "services",
  risk: "risk",
  status: "portfolio",
};

/**
 * V.d-UX · toolbar de capas (spec §14). Grupos con icono y etiqueta, opciones con estado
 * `aria-pressed` y leyenda cuando el color tiene significado; salida explícita a vista normal.
 */
export function OverlayToolbar({
  overlay,
  onChange,
}: {
  overlay: MapOverlay;
  onChange: (overlay: MapOverlay) => void;
}) {
  const [openGroup, setOpenGroup] = useState<OverlayGroupId | null>(null);
  const active = overlayOption(overlay);
  return (
    <div className="overlay-toolbar" role="toolbar" aria-label="Capas del mapa">
      <button
        aria-pressed={overlay === "none"}
        className="overlay-normal"
        onClick={() => {
          setOpenGroup(null);
          onChange("none");
        }}
        type="button"
      >
        <UiIcon name="navigate" size={15} /> Vista normal
      </button>
      <div className="overlay-groups">
        {OVERLAY_GROUPS.map((group) => {
          const groupOptions = OVERLAY_OPTIONS.filter((option) => option.group === group.id);
          const isActive = active.group === group.id && overlay !== "none";
          const expanded = openGroup === group.id;
          return (
            <div className="overlay-group" key={group.id}>
              <button
                aria-expanded={expanded}
                aria-pressed={isActive}
                className="overlay-group-button"
                onClick={() => setOpenGroup(expanded ? null : group.id)}
                type="button"
              >
                <UiIcon name={OVERLAY_GROUP_ICONS[group.id]} size={15} />
                {group.label}
              </button>
              {expanded ? (
                <div className="overlay-menu" role="group" aria-label={`Capas de ${group.label}`}>
                  {groupOptions.map((option) => (
                    <button
                      aria-pressed={overlay === option.value}
                      className="overlay-option"
                      key={option.value}
                      onClick={() => {
                        onChange(option.value);
                        setOpenGroup(null);
                      }}
                      title={option.description}
                      type="button"
                    >
                      <UiIcon name={option.icon} size={15} /> {option.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {active.legend.length > 0 ? (
        <div className="overlay-legend" aria-label={`Leyenda de ${active.label}`}>
          <span className="overlay-legend-title">{active.label}</span>
          {active.legend.map((entry) => (
            <span className="legend-entry" key={entry.label}>
              <span
                aria-hidden="true"
                className="legend-swatch"
                style={{ background: entry.color }}
              />
              {entry.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Campana: historial agrupado, no leídas y navegación al origen (spec §8). */
export function NotificationCenter({
  notifications,
  read,
  onClose,
  onNavigate,
  onMarkAllRead,
}: {
  notifications: GameNotification[];
  read: ReadonlySet<string>;
  onClose: () => void;
  onNavigate: (notification: GameNotification) => void;
  onMarkAllRead: () => void;
}) {
  const unread = unreadCount(notifications, read);
  const groups = groupNotifications(notifications);
  return (
    <aside aria-label="Centro de notificaciones" className="notification-panel">
      <header className="context-header">
        <div>
          <p className="eyebrow">Notificaciones</p>
          <h2>{unread > 0 ? `${unread} sin leer` : "Todo al día"}</h2>
        </div>
        <button
          aria-label="Cerrar notificaciones"
          className="icon-button"
          onClick={onClose}
          type="button"
        >
          <UiIcon name="close" size={16} />
        </button>
      </header>
      <div className="context-body">
        {notifications.length === 0 ? (
          <p className="muted">No hay avisos: la ciudad no tiene excepciones pendientes.</p>
        ) : (
          <>
            <button className="secondary-action" onClick={onMarkAllRead} type="button">
              <UiIcon name="success" size={14} /> Marcar todo como leído
            </button>
            {groups.map((group) => (
              <section className="notification-group" key={group.category}>
                <h3>{notificationCategoryTitle(group.category)}</h3>
                <ul role="list" className="list-plain">
                  {group.entries.map((entry) => (
                    <li
                      className={read.has(entry.id) ? "notification read" : "notification unread"}
                      key={entry.id}
                    >
                      <span className="notification-body">
                        <span className="notification-severity">
                          {alertSeverityLabel(entry.severity)}
                        </span>
                        <strong>{entry.title}</strong>
                        <span className="muted">{entry.body}</span>
                      </span>
                      {entry.actionLabel ? (
                        <button onClick={() => onNavigate(entry)} type="button">
                          <UiIcon name="navigate" size={13} /> {entry.actionLabel}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </div>
    </aside>
  );
}

const HELP_TOPICS: HelpTopicKey[] = [
  "first_steps",
  "construction",
  "crew",
  "land_value",
  "services",
  "profitability",
  "debt",
  "insurance",
  "maintenance",
  "ordinance",
  "council",
  "overlays",
  "upgrade",
  "occupancy",
];

/** Ayuda general del shell: la misma fuente que los tooltips, sin párrafos duplicados. */
export function HelpMenu({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <aside aria-label="Ayuda" className="help-panel">
      <header className="context-header">
        <div>
          <p className="eyebrow">Ayuda</p>
          <h2>Cómo funciona la ciudad</h2>
        </div>
        <button aria-label="Cerrar ayuda" className="icon-button" onClick={onClose} type="button">
          <UiIcon name="close" size={16} />
        </button>
      </header>
      <div className="context-body">
        <ul className="help-index" role="list">
          {HELP_TOPICS.map((topic) => (
            <li key={topic}>
              <strong>{helpCatalog[topic].title}</strong>
              <p className="muted">{helpCatalog[topic].summary}</p>
            </li>
          ))}
        </ul>
        <p className="muted">
          Pasa el ratón o enfoca con el teclado cualquier icono <UiIcon name="help" size={12} />{" "}
          para ver la explicación de esa métrica.
        </p>
      </div>
    </aside>
  );
}

/**
 * V.d-UX · onboarding contextual (spec §12). Una tarjeta con el siguiente paso real; se oculta
 * sin crear misiones ni estado autoritativo.
 */
export function OnboardingBanner({
  step,
  onAction,
  onDismiss,
}: {
  step: OnboardingStep;
  onAction: (action: OnboardingAction | null) => void;
  onDismiss: () => void;
}) {
  const id = useId();
  const section: SectionIconId =
    step.id === "first_project" || step.id === "crew" || step.id === "construction"
      ? "construction"
      : step.id === "resources" || step.id === "finance"
        ? "finance"
        : step.id === "government"
          ? "government"
          : "portfolio";
  return (
    <aside aria-labelledby={id} className="onboarding-card">
      <div className="onboarding-head">
        <span className="eyebrow">Siguiente paso</span>
        <button
          aria-label="Ocultar sugerencia"
          className="icon-button"
          onClick={onDismiss}
          type="button"
        >
          <UiIcon name="close" size={13} />
        </button>
      </div>
      <p className="entity-title" id={id}>
        {step.title}
      </p>
      <SectionIcon className="onboarding-section-icon" name={section} size={62} />
      <p className="muted">{step.body}</p>
      {step.missing.length > 0 ? (
        <ul className="material-needs" role="list">
          {step.missing.map((entry) => (
            <li key={entry.resource}>
              <ResourceIcon resource={entry.resource} showLabel />
              <span className="muted">
                {entry.amount === 1 ? "falta 1" : `faltan ${entry.amount}`}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="button-row">
        {step.actionLabel && step.action ? (
          <button className="primary-action" onClick={() => onAction(step.action)} type="button">
            {step.actionLabel}
          </button>
        ) : null}
        <button className="secondary-action" onClick={onDismiss} type="button">
          Ahora no
        </button>
      </div>
    </aside>
  );
}

/** Diagnóstico técnico: sólo con `?debug=1` (spec §22.6). */
export function DebugPanel({ session, onClose }: { session: GameSession; onClose: () => void }) {
  return (
    <aside aria-label="Diagnóstico" className="debug-panel">
      <header className="context-header">
        <div>
          <p className="eyebrow">Modo desarrollo</p>
          <h2>Diagnóstico</h2>
        </div>
        <button
          aria-label="Cerrar diagnóstico"
          className="icon-button"
          onClick={onClose}
          type="button"
        >
          <UiIcon name="close" size={16} />
        </button>
      </header>
      <div className="context-body">
        {session.latestMetrics ? (
          <p className="muted">
            Tick {session.latestMetrics.tick} · cola {session.latestMetrics.pendingCommands} ·
            aceptados {session.latestMetrics.acceptedCommands}
          </p>
        ) : null}
        <ol className="diagnostic-log">
          {session.diagnostics
            .slice(-12)
            .reverse()
            .map((entry) => (
              <li key={entry.id}>
                [{entry.level}] {entry.message}
              </li>
            ))}
        </ol>
        <button onClick={session.clearDiagnostics} type="button">
          Limpiar
        </button>
      </div>
    </aside>
  );
}

export { HelpTooltip };
