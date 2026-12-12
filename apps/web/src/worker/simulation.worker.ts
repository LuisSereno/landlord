import { SimulationWorkerRuntime } from "@landlord/simulation";

type WorkerMessagePort = {
  addEventListener(type: "message", listener: (event: { data: unknown }) => void): void;
  postMessage(message: unknown): void;
};

const worker = globalThis as unknown as WorkerMessagePort;
const runtime = new SimulationWorkerRuntime();
const stabilityQaEnabled =
  (globalThis as typeof globalThis & { name: string }).name === "landlord-stability-qa";

worker.addEventListener("message", (event) => {
  for (const response of runtime.handle(event.data)) worker.postMessage(response);
});

const TICK_INTERVAL_MS = 50;
let expectedCallbackAt: number | null = null;
const schedulerDelaySamples: number[] = [];
const callbackWorkSamples: number[] = [];

function distribution(values: number[]) {
  const ordered = [...values].sort((left, right) => left - right);
  const at = (fraction: number) =>
    ordered[Math.min(ordered.length - 1, Math.floor(ordered.length * fraction))] ?? 0;
  return { p50: at(0.5), p95: at(0.95), max: ordered.at(-1) ?? 0 };
}

setInterval(() => {
  const callbackStartedAt = performance.now();
  const state = runtime.getState();
  if (!state) {
    expectedCallbackAt = callbackStartedAt + TICK_INTERVAL_MS;
    return;
  }
  const schedulerDelay = Math.max(0, callbackStartedAt - (expectedCallbackAt ?? callbackStartedAt));
  expectedCallbackAt = callbackStartedAt + TICK_INTERVAL_MS;
  if (state.clock.runState === "running")
    for (const response of runtime.advanceTicks(state.clock.speed)) worker.postMessage(response);
  if (!stabilityQaEnabled) return;

  schedulerDelaySamples.push(schedulerDelay);
  callbackWorkSamples.push(performance.now() - callbackStartedAt);
  if (schedulerDelaySamples.length < 20) return;
  worker.postMessage({
    type: "WorkerSchedulerMetrics",
    payload: {
      tick: runtime.getState()?.clock.tick ?? 0,
      requestedSpeed: state.clock.speed,
      sampleCount: schedulerDelaySamples.length,
      schedulerDelayMs: distribution(schedulerDelaySamples),
      callbackWorkMs: distribution(callbackWorkSamples),
      lateIntervals: schedulerDelaySamples.filter((delay) => delay > 1).length,
    },
  });
  schedulerDelaySamples.length = 0;
  callbackWorkSamples.length = 0;
}, TICK_INTERVAL_MS);
