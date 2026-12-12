import { useCallback, useEffect, useRef, useState } from "react";

import {
  parseSnapshotV3,
  type SimulationMetrics,
  type SnapshotV3,
  type ViewProjectionV3,
  type WorkerResponse,
} from "@landlord/shared";

import { appendDiagnostic, type DiagnosticEntry } from "../diagnostics";

declare global {
  interface Window {
    /** QA-only counters injected by gameplay-stability-browser.mjs; never persisted. */
    __landlordStabilityQa?: {
      receivedAtByTick: Record<string, number>;
      appliedProjectionCount: number;
      appliedLatencyMs: number[];
      projectionValidationMs: number[];
      projectionApplyCallbackMs: number[];
      schedulerWindows: WorkerSchedulerMetrics[];
      latestSimulationMetricsTick: number | null;
      lastAppliedTick: number | null;
    };
  }
}
import { SnapshotPersistenceError, createIndexedDbPersistence } from "../persistence/indexed-db";
import {
  SimulationWorkerClient,
  type ClientDiagnostic,
  type WorkerSchedulerMetrics,
} from "../worker/client";
import { playFeedback } from "../audio/feedback";

/**
 * V.d-UX · la sesión de juego (worker, proyección, reloj, persistencia y mensajes) sale de
 * `App.tsx` para que el shell sea composición y no un segundo estado paralelo. La simulación
 * sigue siendo la única autoridad: aquí sólo se envían comandos y se guarda/carga el snapshot.
 */
export type GameSession = {
  started: boolean;
  startGame: (config: {
    seed: number;
    cityProfileId: string;
    initialCash: number;
    rivalStrategy: "conservative" | "expansionist";
  }) => Promise<void>;
  loadInitialSnapshot: (snapshot: SnapshotV3) => Promise<void>;
  downloadSnapshot: () => Promise<void>;
  client: SimulationWorkerClient | null;
  projection: ViewProjectionV3 | null;
  economy: NonNullable<ViewProjectionV3["economy"]> | undefined;
  runState: "paused" | "running";
  speed: 1 | 2 | 4 | 8 | 16;
  effectiveSpeed: number | null;
  message: string;
  diagnostics: DiagnosticEntry[];
  latestMetrics: SimulationMetrics | null;
  setMessage: (message: string) => void;
  send: (action: () => Promise<WorkerResponse>, success: string) => Promise<WorkerResponse | null>;
  toggleRunState: () => Promise<void>;
  changeSpeed: (speed: 1 | 2 | 4 | 8 | 16) => Promise<void>;
  saveSnapshot: () => Promise<void>;
  loadSnapshot: () => Promise<void>;
  selectDistrict: (districtId: string) => Promise<void>;
  placeStructure: (cell: { x: number; y: number }) => Promise<void>;
  clearDiagnostics: () => void;
};

function responseMessage(response: WorkerResponse, success: string): string {
  return response.type === "RequestFailed" ? response.payload.message : success;
}

/**
 * P1-3 (playtest 2026-12-11): con el reloj en pausa el Worker no resuelve el comando hasta el
 * siguiente tick, así que el jugador necesita saber YA que su orden quedó en cola y no perdida.
 */
export function commandFeedbackMessage(runState: "paused" | "running", success: string): string {
  if (runState === "running") return `En cola: ${success}. Se resolverá en el siguiente tick.`;
  return `En cola: ${success}. Se aplicará al reanudar la simulación.`;
}

export function commandResultMessage(
  outcome:
    | { type: "RequestFailed"; message: string }
    | { type: "RequestSucceeded"; acceptedAtTick: number }
    | { type: "RequestUnconfirmed" },
  success: string,
): string {
  if (outcome.type === "RequestFailed") return `Rechazado: ${outcome.message}`;
  if (outcome.type === "RequestSucceeded")
    return `Aceptado en el tick ${outcome.acceptedAtTick}: ${success}`;
  return "Sin confirmar: el motor no devolvió un resultado de ejecución.";
}

function commandOutcome(response: WorkerResponse) {
  if (response.type === "RequestFailed")
    return { type: response.type, message: response.payload.message } as const;
  if (response.type === "RequestSucceeded")
    return { type: response.type, acceptedAtTick: response.payload.acceptedAtTick } as const;
  return { type: "RequestUnconfirmed" } as const;
}

export function useGameSession(): GameSession {
  const [started, setStarted] = useState(false);
  const [projection, setProjection] = useState<ViewProjectionV3 | null>(null);
  const [client, setClient] = useState<SimulationWorkerClient | null>(null);
  const [runState, setRunState] = useState<"paused" | "running">("paused");
  const [speed, setSpeed] = useState<1 | 2 | 4 | 8 | 16>(1);
  const [effectiveSpeed, setEffectiveSpeed] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [diagnostics, setDiagnostics] = useState<DiagnosticEntry[]>([]);
  const [latestMetrics, setLatestMetrics] = useState<SimulationMetrics | null>(null);
  const effectiveSpeedSamples = useRef<{ tick: number; at: number }[]>([]);
  const effectiveSpeedUpdatedAt = useRef(0);
  const clientRef = useRef<SimulationWorkerClient | null>(null);
  const diagnosticId = useRef(1);
  const autosavedMonth = useRef<number | null>(null);
  const runStateRef = useRef<"paused" | "running">("paused");

  useEffect(() => {
    runStateRef.current = runState;
  }, [runState]);

  useEffect(() => {
    if (runState !== "running" || !latestMetrics) {
      effectiveSpeedSamples.current = [];
      effectiveSpeedUpdatedAt.current = 0;
      setEffectiveSpeed(null);
      return;
    }
    const now = performance.now();
    const samples = effectiveSpeedSamples.current;
    const previous = samples.at(-1);
    if (previous && latestMetrics.tick <= previous.tick) samples.length = 0;
    samples.push({ tick: latestMetrics.tick, at: now });
    while (samples.length > 2 && now - samples[0]!.at > 5000) samples.shift();
    const first = samples[0];
    if (first && now - first.at >= 2500) {
      const observedTicksPerSecond = (latestMetrics.tick - first.tick) / ((now - first.at) / 1000);
      if (now - effectiveSpeedUpdatedAt.current >= 1000) {
        effectiveSpeedUpdatedAt.current = now;
        setEffectiveSpeed(observedTicksPerSecond / 20);
      }
    } else {
      setEffectiveSpeed(null);
    }
  }, [latestMetrics, runState, speed]);

  const recordDiagnostic = useCallback((diagnostic: ClientDiagnostic) => {
    if (diagnostic.kind === "commandAccepted") void playFeedback("accepted");
    if (diagnostic.kind === "commandRejected") void playFeedback("rejected");
    if (diagnostic.kind === "metrics") {
      setLatestMetrics(diagnostic.metrics);
      return;
    }
    const entry: DiagnosticEntry = {
      id: diagnosticId.current++,
      at: Date.now(),
      level:
        diagnostic.kind === "transportError"
          ? "error"
          : diagnostic.kind === "commandRejected"
            ? "warning"
            : "info",
      category: diagnostic.kind === "transportError" ? "transport" : "command",
      code: diagnostic.kind === "commandRejected" ? diagnostic.code : diagnostic.kind,
      message:
        diagnostic.kind === "commandRejected" || diagnostic.kind === "transportError"
          ? diagnostic.message
          : `Aceptado: ${diagnostic.label}`,
    };
    setDiagnostics((entries) => appendDiagnostic(entries, entry));
  }, []);

  useEffect(() => {
    const stabilityQaEnabled =
      new URLSearchParams(window.location.search).get("stabilityQa") === "1";
    const worker = new Worker(new URL("../worker/simulation.worker.ts", import.meta.url), {
      ...(stabilityQaEnabled ? { name: "landlord-stability-qa" } : {}),
      type: "module",
    });
    const workerClient = new SimulationWorkerClient(
      worker,
      (nextProjection) => {
        const qa = window.__landlordStabilityQa;
        if (stabilityQaEnabled && qa) {
          const tick = Number(nextProjection.tick);
          const receivedAt = qa.receivedAtByTick[String(tick)];
          qa.appliedProjectionCount += 1;
          qa.lastAppliedTick = tick;
          if (receivedAt !== undefined) {
            qa.appliedLatencyMs.push(performance.now() - receivedAt);
            if (qa.appliedLatencyMs.length > 1000) qa.appliedLatencyMs.shift();
            delete qa.receivedAtByTick[String(tick)];
          }
        }
        setProjection(nextProjection);
      },
      (error) => setMessage(error),
      recordDiagnostic,
      stabilityQaEnabled
        ? (metrics) => {
            const qa = window.__landlordStabilityQa;
            if (!qa) return;
            qa.projectionValidationMs.push(metrics.validationMs);
            qa.projectionApplyCallbackMs.push(metrics.deliveryCallbackMs);
          }
        : undefined,
      stabilityQaEnabled
        ? (metrics) => {
            const qa = window.__landlordStabilityQa;
            if (qa) qa.schedulerWindows.push(metrics);
          }
        : undefined,
    );
    clientRef.current = workerClient;
    setClient(workerClient);
    return () => {
      workerClient.dispose();
      clientRef.current = null;
    };
  }, [recordDiagnostic]);

  const startGame = useCallback(
    async (config: {
      seed: number;
      cityProfileId: string;
      initialCash: number;
      rivalStrategy: "conservative" | "expansionist";
    }) => {
      if (!clientRef.current) return;
      try {
        effectiveSpeedSamples.current = [];
        setEffectiveSpeed(null);
        setLatestMetrics(null);
        const response = await clientRef.current.initialize(config.seed, {
          cityProfileId: config.cityProfileId,
          initialCash: config.initialCash,
          rivalStrategy: config.rivalStrategy,
        });
        if (response.type !== "RequestSucceeded")
          throw new Error(
            response.type === "RequestFailed"
              ? response.payload.message
              : "No se pudo crear la partida",
          );
        const run = await clientRef.current.setRunState("running", 1);
        if (run.type !== "RequestSucceeded")
          throw new Error(
            run.type === "RequestFailed" ? run.payload.message : "No se pudo iniciar el reloj",
          );
        autosavedMonth.current = null;
        runStateRef.current = "running";
        setRunState("running");
        setStarted(true);
        setMessage("");
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "No se pudo iniciar la partida");
      }
    },
    [],
  );

  const loadInitialSnapshot = useCallback(async (snapshot: SnapshotV3) => {
    if (!clientRef.current) return;
    try {
      effectiveSpeedSamples.current = [];
      setEffectiveSpeed(null);
      setLatestMetrics(null);
      const validated = parseSnapshotV3(snapshot);
      const response = await clientRef.current.loadSnapshot(validated);
      if (response.type !== "RequestSucceeded")
        throw new Error(
          response.type === "RequestFailed"
            ? response.payload.message
            : "No se pudo cargar la partida",
        );
      const run = await clientRef.current.setRunState("running", 1);
      if (run.type !== "RequestSucceeded")
        throw new Error(
          run.type === "RequestFailed" ? run.payload.message : "No se pudo iniciar el reloj",
        );
      autosavedMonth.current = null;
      runStateRef.current = "running";
      setRunState("running");
      setStarted(true);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo cargar la partida");
    }
  }, []);

  const downloadSnapshot = useCallback(async () => {
    if (!clientRef.current) return;
    try {
      const response = await clientRef.current.saveSnapshot();
      if (response.type !== "RequestSucceeded")
        throw new Error(
          response.type === "RequestFailed"
            ? response.payload.message
            : "No se pudo exportar la partida",
        );
      const value = (response.payload.result as { snapshot?: unknown } | undefined)?.snapshot;
      const snapshot = parseSnapshotV3(value);
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(snapshot)], { type: "application/json" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = `landlord-partida-${snapshot.seed}-${snapshot.tick}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Archivo de partida descargado");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo descargar la partida");
    }
  }, []);

  const economy = projection?.economy;
  const currentGameMonth = economy?.gameTime.month;
  const currentGameDay = economy?.gameTime.day;
  const currentGameHour = economy?.gameTime.hour;

  useEffect(() => {
    if (
      currentGameMonth === undefined ||
      currentGameMonth <= 1 ||
      currentGameDay !== 1 ||
      currentGameHour !== 0
    )
      return;
    if (autosavedMonth.current === currentGameMonth || !clientRef.current) return;
    autosavedMonth.current = currentGameMonth;
    void clientRef.current
      .saveSnapshot()
      .then(async (response) => {
        if (response.type !== "RequestSucceeded") return;
        const snapshot = (response.payload.result as { snapshot?: unknown } | undefined)?.snapshot;
        if (snapshot) await createIndexedDbPersistence().save("autosave", snapshot);
      })
      .catch(() => {
        setMessage("No se pudo guardar el autosave mensual; el slot manual sigue disponible.");
      });
  }, [currentGameDay, currentGameHour, currentGameMonth]);

  const send = useCallback(async (action: () => Promise<WorkerResponse>, success: string) => {
    try {
      const responsePromise = action();
      // La orden ya salió hacia el Worker; la respuesta sólo llegará al ejecutarla en un tick.
      setMessage(commandFeedbackMessage(runStateRef.current, success));
      const response = await responsePromise;
      setMessage(commandResultMessage(commandOutcome(response), success));
      return response;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo enviar la acción");
      return null;
    }
  }, []);

  const placeStructure = useCallback(
    async (cell: { x: number; y: number }) => {
      const districtId = projection?.economy?.district.id;
      if (!cell || !clientRef.current || !districtId) return;
      const responsePromise = clientRef.current.placeTestStructure(cell, districtId);
      setMessage(commandFeedbackMessage(runStateRef.current, "colocar estructura"));
      const response = await responsePromise;
      setMessage(commandResultMessage(commandOutcome(response), "estructura colocada"));
    },
    [projection?.economy?.district.id],
  );

  const selectDistrict = useCallback(async (districtId: string) => {
    if (!clientRef.current) return;
    const response = await clientRef.current.setObservedDistrict(districtId);
    setMessage(responseMessage(response, "Distrito observado cambiado."));
  }, []);

  const toggleRunState = useCallback(async () => {
    if (!clientRef.current) return;
    const next = runState === "running" ? "paused" : "running";
    const response = await clientRef.current.setRunState(next, speed);
    if (response.type === "RequestFailed") setMessage(response.payload.message);
    else {
      runStateRef.current = next;
      setRunState(next);
      setMessage(next === "running" ? "Simulación ejecutándose" : "Simulación pausada");
    }
  }, [runState, speed]);

  const changeSpeed = useCallback(
    async (nextSpeed: 1 | 2 | 4 | 8 | 16) => {
      if (!clientRef.current || runState !== "running") {
        setSpeed(nextSpeed);
        return;
      }
      const response = await clientRef.current.setRunState("running", nextSpeed);
      if (response.type === "RequestSucceeded") setSpeed(nextSpeed);
      setMessage(responseMessage(response, `Velocidad solicitada ${nextSpeed}×.`));
    },
    [runState],
  );

  const saveSnapshot = useCallback(async () => {
    if (!clientRef.current) return;
    try {
      const response = await clientRef.current.saveSnapshot();
      if (response.type === "RequestFailed") {
        setMessage(response.payload.message);
        return;
      }
      if (response.type !== "RequestSucceeded") {
        setMessage("El Worker no confirmó el guardado.");
        return;
      }
      const snapshot = (response.payload.result as { snapshot?: unknown } | undefined)?.snapshot;
      if (!snapshot) throw new SnapshotPersistenceError("El Worker no devolvió un snapshot");
      await createIndexedDbPersistence().save("default", snapshot);
      setMessage("Partida guardada en este navegador");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo guardar el snapshot");
    }
  }, []);

  const loadSnapshot = useCallback(async () => {
    if (!clientRef.current) return;
    try {
      const snapshot = await createIndexedDbPersistence().load("default");
      if (!snapshot) {
        setMessage("No hay un guardado manual en este navegador");
        return;
      }
      effectiveSpeedSamples.current = [];
      setEffectiveSpeed(null);
      setLatestMetrics(null);
      const response = await clientRef.current.loadSnapshot(snapshot);
      setMessage(responseMessage(response, "Guardado manual restaurado."));
      if (response.type === "RequestSucceeded") {
        await clientRef.current.setRunState("running", speed);
        runStateRef.current = "running";
        setRunState("running");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo cargar el snapshot");
    }
  }, [speed]);

  return {
    started,
    startGame,
    loadInitialSnapshot,
    downloadSnapshot,
    client,
    projection,
    economy,
    runState,
    speed,
    effectiveSpeed,
    message,
    diagnostics,
    latestMetrics,
    setMessage,
    send,
    toggleRunState,
    changeSpeed,
    saveSnapshot,
    loadSnapshot,
    selectDistrict,
    placeStructure,
    clearDiagnostics: () => setDiagnostics([]),
  };
}
