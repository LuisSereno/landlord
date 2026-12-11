import { useEffect, useState, type ChangeEvent } from "react";
import { parseSnapshotV3, type SnapshotV3 } from "@landlord/shared";
import { createIndexedDbPersistence, type SnapshotSlot } from "../persistence/indexed-db";
import type { GameSession } from "../session/use-game-session";
import { IllustratedIcon, type IllustratedIconName } from "./illustrated-assets";
import { HelpTooltip } from "./help";

type Setup = {
  seed: number;
  cityProfileId: string;
  initialCash: number;
  rivalStrategy: "conservative" | "expansionist";
};
const DEFAULT: Setup = {
  seed: 1,
  cityProfileId: "ciudad_del_umbral_barrio_v1",
  initialCash: 12000,
  rivalStrategy: "conservative",
};
const CITY_SIZES = [
  {
    id: "ciudad_del_umbral_barrio_v1",
    name: "Exprés",
    districts: 1,
    detail: "Partida exprés",
    icon: "distrito",
  },
  {
    id: "ciudad_del_umbral_tres_barrios_v1",
    name: "Pueblo",
    districts: 3,
    detail: "Ciudad pequeña",
    icon: "ciudad",
  },
  {
    id: "ciudad_del_umbral_compacta_v1",
    name: "Villa",
    districts: 6,
    detail: "Para partidas ágiles",
    icon: "distrito",
  },
  {
    id: "ciudad_del_umbral_v1",
    name: "Ciudad",
    districts: 9,
    detail: "Equilibrio clásico",
    icon: "ciudad",
  },
  {
    id: "ciudad_del_umbral_extensa_v1",
    name: "Metrópolis",
    districts: 12,
    detail: "Más barrios y expansión",
    icon: "mapa",
  },
] as const;

export function StartMenu({ session }: { session: GameSession }) {
  const [setup, setSetup] = useState<Setup>(DEFAULT);
  const [slots, setSlots] = useState<SnapshotSlot[]>([]);
  const [imported, setImported] = useState<SnapshotV3 | null>(null);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    createIndexedDbPersistence()
      .list()
      .then(setSlots)
      .catch(() => setSlots([]));
  }, []);

  const copySetup = (snapshot: SnapshotV3) => {
    setSetup({
      seed: snapshot.seed,
      cityProfileId: snapshot.world.city.generation.profileId,
      initialCash: snapshot.initialCash ?? 12000,
      rivalStrategy: snapshot.initialRivalStrategy ?? "conservative",
    });
    setError("");
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 25_000_000) throw new Error("El archivo de partida es demasiado grande.");
      const snapshot = parseSnapshotV3(JSON.parse(await file.text()));
      setImported(snapshot);
      setFileName(file.name);
      copySetup(snapshot);
    } catch (reason) {
      setImported(null);
      setFileName("");
      setError(
        reason instanceof Error
          ? `Archivo incompatible: ${reason.message}`
          : "No se pudo leer el archivo.",
      );
    }
    event.target.value = "";
  };

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo abrir la partida.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="start-shell">
      <div className="start-backdrop" aria-hidden="true" />
      <section className="start-card" aria-label="Configurar partida">
        <header className="start-heading">
          <div className="start-heading-copy">
            <span className="start-kicker">LANDLORD · NUEVA PARTIDA</span>
            <h1>Tu ciudad empieza aquí</h1>
            <p>Elige la escala y tus recursos. La partida comienza cuando pulses iniciar.</p>
          </div>
          <div className="start-heading-logo" aria-label="Landlord">
            <IllustratedIcon name="ciudad" size={96} decorative />
            <span>LANDLORD</span>
          </div>
        </header>
        <div className="start-content">
          <section aria-labelledby="start-city-title">
            <h2 id="start-city-title" className="start-section-title">
              <IllustratedIcon name="ciudad" size={28} /> Tamaño de ciudad{" "}
              <HelpTooltip topic="setup_city_size" />
            </h2>
            <div className="start-size-grid">
              {CITY_SIZES.map((size) => (
                <div className="start-choice" key={size.id}>
                  <button
                    type="button"
                    className={`start-option ${setup.cityProfileId === size.id ? "start-option-selected" : ""}`}
                    aria-pressed={setup.cityProfileId === size.id}
                    onClick={() => setSetup({ ...setup, cityProfileId: size.id })}
                  >
                    <IllustratedIcon name={size.icon as IllustratedIconName} size={38} />
                    <strong>{size.name}</strong>
                    <span>
                      {size.districts} {size.districts === 1 ? "barrio" : "barrios"}
                    </span>
                    <small>{size.detail}</small>
                  </button>
                </div>
              ))}
            </div>
          </section>
          <section aria-labelledby="start-resources-title">
            <h2 id="start-resources-title" className="start-section-title">
              <IllustratedIcon name="dinero" size={28} /> Recursos y mapa
              <HelpTooltip topic="setup_resources" />
            </h2>
            <div className="start-fields">
              <div className="start-field">
                <div className="start-field-heading">
                  <label htmlFor="start-cash">
                    <IllustratedIcon name="dinero" size={24} /> Dinero inicial <span>u.</span>
                  </label>
                </div>
                <input
                  id="start-cash"
                  type="number"
                  min="1000"
                  max="100000"
                  step="1000"
                  value={setup.initialCash}
                  onChange={(event) =>
                    setSetup({ ...setup, initialCash: Number(event.target.value) })
                  }
                />
              </div>
              <div className="start-field">
                <div className="start-field-heading">
                  <label htmlFor="start-seed">
                    <IllustratedIcon name="mapa" size={24} /> Semilla de ciudad{" "}
                    <span>repite el mismo mapa</span>
                  </label>
                </div>
                <input
                  id="start-seed"
                  type="number"
                  min="0"
                  max="4294967295"
                  step="1"
                  value={setup.seed}
                  onChange={(event) => setSetup({ ...setup, seed: Number(event.target.value) })}
                />
              </div>
            </div>
          </section>
          <section className="start-rival" aria-labelledby="start-rival-title">
            <h2 id="start-rival-title" className="start-section-title">
              <IllustratedIcon name="propiedades" size={28} /> Competencia{" "}
              <HelpTooltip topic="setup_competition" />
            </h2>
            <div className="start-rival-options">
              <div className="start-choice">
                <button
                  type="button"
                  className={
                    setup.rivalStrategy === "conservative"
                      ? "start-option start-option-selected"
                      : "start-option"
                  }
                  aria-pressed={setup.rivalStrategy === "conservative"}
                  onClick={() => setSetup({ ...setup, rivalStrategy: "conservative" })}
                >
                  <IllustratedIcon name="cartera" size={28} /> Prudente{" "}
                  <small>El rival crece con cautela</small>
                </button>
              </div>
              <div className="start-choice">
                <button
                  type="button"
                  className={
                    setup.rivalStrategy === "expansionist"
                      ? "start-option start-option-selected"
                      : "start-option"
                  }
                  aria-pressed={setup.rivalStrategy === "expansionist"}
                  onClick={() => setSetup({ ...setup, rivalStrategy: "expansionist" })}
                >
                  <IllustratedIcon name="comprar" size={28} /> Expansiva{" "}
                  <small>Más presión por el suelo</small>
                </button>
              </div>
            </div>
          </section>
          <section className="start-saves" aria-labelledby="start-saves-title">
            <h2 id="start-saves-title" className="start-section-title">
              <IllustratedIcon name="guardar" size={28} /> Continuar o reutilizar una partida{" "}
              <HelpTooltip topic="setup_continue" />
            </h2>
            <div className="start-file">
              <div className="start-file-title">
                <label htmlFor="start-file-input">
                  <IllustratedIcon name="cargar" size={24} /> Importar partida descargada
                </label>
              </div>
              <input
                id="start-file-input"
                type="file"
                accept=".json,application/json"
                onChange={(event) => void importFile(event)}
              />
            </div>
            {imported ? (
              <div className="start-save-row">
                <span>
                  {fileName}
                  <small>
                    Selecciona continuar para jugarla o copia su configuración para una ciudad
                    nueva.
                  </small>
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void run(() => session.loadInitialSnapshot(imported))}
                >
                  Continuar
                </button>
                <button type="button" onClick={() => copySetup(imported)}>
                  Copiar ajustes
                </button>
              </div>
            ) : null}
            {slots
              .filter((slot) => slot.compatible)
              .map((slot) => (
                <div className="start-save-row" key={slot.slotId}>
                  <span>
                    {slot.slotId === "default" ? "Guardado manual" : "Guardado automático"}
                    <small>{new Date(slot.savedAt).toLocaleString("es-ES")}</small>
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        const snapshot = await createIndexedDbPersistence().load(slot.slotId);
                        if (snapshot) await session.loadInitialSnapshot(snapshot);
                      })
                    }
                  >
                    Continuar
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void run(async () => {
                        const snapshot = await createIndexedDbPersistence().load(slot.slotId);
                        if (snapshot) copySetup(snapshot);
                      })
                    }
                  >
                    Copiar ajustes
                  </button>
                </div>
              ))}
          </section>
        </div>
        {error || session.message ? (
          <p className="start-error" role="status">
            {error || session.message}
          </p>
        ) : null}
        <footer className="start-actions">
          <div className="start-action-wrap">
            <button
              type="button"
              className="start-quick"
              disabled={busy || !session.client}
              onClick={() => void run(() => session.startGame(DEFAULT))}
            >
              <IllustratedIcon name="play" size={20} />
              Inicio rápido
            </button>
          </div>
          <div className="start-action-wrap">
            <button
              type="button"
              className="start-primary"
              disabled={
                busy ||
                !session.client ||
                !Number.isInteger(setup.seed) ||
                setup.seed < 0 ||
                setup.seed > 4294967295 ||
                !Number.isInteger(setup.initialCash) ||
                setup.initialCash < 1000 ||
                setup.initialCash > 100000 ||
                !CITY_SIZES.some((size) => size.id === setup.cityProfileId)
              }
              onClick={() => void run(() => session.startGame(setup))}
            >
              <IllustratedIcon name="ciudad" size={20} />
              Iniciar partida
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}
