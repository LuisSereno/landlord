/* global PerformanceObserver, TextEncoder, document, performance, requestAnimationFrame, setTimeout, window */

/**
 * Mide la partida jugable real (React + SimulationWorker + Phaser), no el worker sintético de Gate 1.
 * Cada velocidad usa un contexto nuevo con la misma configuración visible del menú.
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execSync, spawn } from "node:child_process";
import os from "node:os";
import { dirname, resolve } from "node:path";
import { chromium } from "@playwright/test";

const port = 4182;
const baseUrl = process.env.STABILITY_BASE_URL ?? `http://127.0.0.1:${port}/`;
const externalServer = Boolean(process.env.STABILITY_BASE_URL);
const runMs = Number(process.env.STABILITY_RUN_MS ?? 600_000);
const warmupMs = Number(process.env.STABILITY_WARMUP_MS ?? 30_000);
const sampleMs = Number(process.env.STABILITY_SAMPLE_MS ?? 10_000);
const seed = Number(process.env.STABILITY_SEED ?? 1);
const city = process.env.STABILITY_CITY ?? "ciudad_del_umbral_barrio_v1";
const initialCash = Number(process.env.STABILITY_CASH ?? 12_000);
const rival = process.env.STABILITY_RIVAL ?? "conservative";
const speeds = (process.env.STABILITY_SPEEDS ?? "1,4,8")
  .split(",")
  .map(Number)
  .filter((speed) => [1, 4, 8, 16].includes(speed));
if (speeds.length === 0 || !Number.isInteger(runMs) || runMs <= 0 || sampleMs <= 0)
  throw new Error("Configuración inválida: comprueba velocidades y duraciones STABILITY_*.");

const root = resolve("artifacts/browser/gameplay-stability");
const stamp = new Date().toISOString().replaceAll(":", "-");
const artifactPath = resolve(root, `${stamp}.jsonl`);
const summaryPath = resolve(root, `${stamp}-summary.json`);
mkdirSync(dirname(artifactPath), { recursive: true });
const startedAt = new Date().toISOString();
const head = execSync("git rev-parse HEAD").toString().trim();
const server = externalServer
  ? null
  : spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore", detached: true },
    );
const summary = {
  status: "RUNNING",
  head,
  startedAt,
  environment: {
    node: process.version,
    platform: `${os.platform()} ${os.release()}`,
    arch: os.arch(),
    cpuModel: os.cpus()[0]?.model ?? null,
    logicalCpus: os.cpus().length,
    totalMemoryBytes: os.totalmem(),
  },
  scenario: {
    seed,
    cityProfileId: city,
    initialCash,
    rivalStrategy: rival,
    actions: ["comprar la primera parcela marketable del distrito observado"],
  },
  runMs,
  warmupMs,
  sampleMs,
  speeds,
  backgroundTabRequested: process.env.STABILITY_BACKGROUND === "1",
  metricsUnavailable: [
    "projection construction duration inside SimulationWorkerRuntime (not exported by protocol)",
    "exact structured-clone transfer time (browser does not expose it)",
  ],
  feedbackChecks: [],
  runs: [],
  pageErrors: [],
  failure: null,
};
const saveSummary = () => writeFileSync(summaryPath, `${JSON.stringify(summary, null, 2)}\n`);
const percentile = (values, fraction) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))] ?? null;
};

async function waitForServer(page) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await page.goto(`${baseUrl}?cameraTest=1&stabilityQa=1`, {
        waitUntil: "domcontentloaded",
        timeout: 1000,
      });
      return;
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 100));
    }
  }
  throw new Error("No arrancó el servidor del gameplay stability QA.");
}

async function startConfiguredGame(page) {
  await page.evaluate(
    () =>
      new Promise((resolveDone) => {
        const request = indexedDB.deleteDatabase("landlord-gate1");
        request.onsuccess = () => resolveDone();
        request.onerror = () => resolveDone();
        request.onblocked = () => resolveDone();
      }),
  );
  await page.reload({ waitUntil: "domcontentloaded" });
  const sizeButton = page.getByRole("button", { name: /Exprés.*1 barrio/ });
  await sizeButton.click();
  await page.locator("#start-seed").fill(String(seed));
  await page.locator("#start-cash").fill(String(initialCash));
  if (rival === "expansionist") await page.getByRole("button", { name: /Expansiva/ }).click();
  await page.getByRole("button", { name: "Iniciar partida" }).click();
  await page
    .waitForFunction(() => window.__landlordUiTest !== undefined, null, {
      timeout: 30_000,
    })
    .catch(async () => {
      throw new Error(
        `La partida no publicó proyección tras iniciar: ${(await page.locator("body").innerText()).slice(0, 800)}`,
      );
    });
  await page.waitForFunction(() => window.__landlordCameraTest !== undefined, null, {
    timeout: 30_000,
  });
  await page.evaluate((camera) => window.__landlordCameraTest.configure(camera), {
    zoom: 0.5,
    scrollX: 1000,
    scrollY: 1000,
  });
  const parcel = await page.evaluate(() => window.__landlordUiTest.marketableParcelCell());
  if (!parcel) throw new Error("El escenario no encontró parcela comprable con la seed indicada.");
  await selectParcel(page, parcel);
  await page.getByRole("button", { name: "Comprar parcela" }).click();
  await page.getByRole("button", { name: /Velocidad solicitada 1×/ }).waitFor();
  await page
    .locator(".status-strip")
    .getByText(/Aceptado en el tick \d+: Parcela comprada/)
    .waitFor({ timeout: 15_000 })
    .catch(async () => {
      throw new Error(`Compra sin confirmación esperada: ${(await page.locator(".status-strip").innerText().catch(() => "sin status")).slice(0, 400)}`);
    });
}

async function selectParcel(page, parcel) {
  await page.evaluate((cell) => window.__landlordCameraTest.centerOnCell(cell), parcel);
  const point = await page.evaluate(
    (cell) => window.__landlordCameraTest.getCellScreenPoint(cell),
    parcel,
  );
  const canvas = page.locator(".map-canvas canvas").first();
  const bounds = await canvas.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.x,
      y: rect.y,
      scaleX: rect.width / element.width,
      scaleY: rect.height / element.height,
      width: element.width,
      height: element.height,
    };
  });
  if (point.x < 0 || point.y < 0 || point.x > bounds.width || point.y > bounds.height)
    throw new Error("La parcela comprable quedó fuera del viewport de gameplay.");
  await page.mouse.click(bounds.x + point.x * bounds.scaleX, bounds.y + point.y * bounds.scaleY);
}

async function runFeedbackChecks(page) {
  const checks = [];
  await page.getByRole("button", { name: "Guardar local" }).click();
  await page.locator(".status-strip").getByText("Partida guardada en este navegador").waitFor();
  checks.push("manual-save-confirmed");

  await page.getByRole("button", { name: "Pausar simulación" }).click();
  await page.getByRole("button", { name: "Continuar simulación" }).waitFor();
  const parcel = await page.evaluate(() => window.__landlordUiTest.marketableParcelCell());
  if (!parcel) throw new Error("No hay una segunda parcela comprable para probar la cola pausada.");
  await selectParcel(page, parcel);
  await page.getByRole("button", { name: "Comprar parcela" }).click();
  const queuedStatus = page.locator(".status-strip");
  await queuedStatus.getByText(/En cola:.*reanudar/).waitFor();
  if ((await queuedStatus.innerText()).includes("Aceptado en el tick"))
    throw new Error("La orden pausada se anunció como aceptada antes de ejecutarse.");
  checks.push("paused-command-shown-in-queue");
  const buyAgain = page.getByRole("button", { name: "Comprar parcela" });
  if (await buyAgain.isVisible()) await buyAgain.click();
  await page.getByRole("button", { name: "Continuar simulación" }).click();
  await page.locator(".status-strip").getByText(/Rechazado:/).waitFor({ timeout: 15_000 });
  checks.push("resume-resolves-duplicate-as-rejected");

  await page.getByRole("button", { name: "Restaurar" }).click();
  await page.locator(".status-strip").getByText("Guardado manual restaurado.").waitFor();
  checks.push("manual-load-confirmed");

  await page.reload({ waitUntil: "domcontentloaded" });
  await startConfiguredGame(page);
  checks.push("fresh-session-reinitialized");
  return checks;
}

async function setSpeed(page, speed) {
  const button = page.locator(".speed-button");
  const supportedSpeeds = [1, 2, 4, 8, 16];
  const readCurrentSpeed = async () => {
    const label = await button.getAttribute("aria-label");
    return Number(label?.match(/Velocidad solicitada (\d+)×/)?.[1]);
  };
  let current = await readCurrentSpeed();
  for (let steps = 0; current !== speed && steps < supportedSpeeds.length; steps += 1) {
    const next = supportedSpeeds[(supportedSpeeds.indexOf(current) + 1) % supportedSpeeds.length];
    await button.click();
    await page.getByRole("button", { name: new RegExp(`Velocidad solicitada ${next}×`) }).waitFor();
    current = await readCurrentSpeed();
  }
  if (current !== speed) throw new Error(`No se pudo seleccionar la velocidad ${speed}×.`);
}

function installInstrumentation(context) {
  return context.addInitScript(() => {
    const qa = {
      projectionReceived: 0,
      metricsReceived: 0,
      appliedProjectionCount: 0,
      lastAppliedTick: null,
      receivedAtByTick: Object.create(null),
      handlerMs: [],
      projectionBytesEvery10th: [],
      appliedLatencyMs: [],
      projectionValidationMs: [],
      projectionApplyCallbackMs: [],
      latestSimulationMetricsTick: null,
      schedulerWindows: [],
      longTasksMs: [],
      frameIntervalsMs: [],
      projectionAppliedSamples: [],
    };
    window.__landlordStabilityQa = qa;
    const WorkerConstructor = window.Worker;
    window.Worker = new Proxy(WorkerConstructor, {
      construct(Target, args) {
        const worker = new Target(...args);
        const addListener = worker.addEventListener.bind(worker);
        worker.addEventListener = (type, listener, options) => {
          if (type !== "message" || typeof listener !== "function") {
            addListener(type, listener, options);
            return;
          }
          const wrappedListener = function (event) {
            const data = event.data;
            const isProjection = data?.type === "ProjectionPublished";
            const started = performance.now();
            if (isProjection) {
              qa.projectionReceived += 1;
              const tick = Number(data.payload?.tick);
              if (Number.isFinite(tick)) {
                qa.receivedAtByTick[String(tick)] = started;
                const ticks = Object.keys(qa.receivedAtByTick);
                if (ticks.length > 200) delete qa.receivedAtByTick[ticks[0]];
              }
              if (qa.projectionReceived % 10 === 0) {
                try {
                  qa.projectionBytesEvery10th.push(
                    new TextEncoder().encode(JSON.stringify(data.payload)).byteLength,
                  );
                } catch {
                  qa.projectionBytesEvery10th.push(null);
                }
              }
            } else if (data?.type === "SimulationMetricsPublished") {
              qa.metricsReceived += 1;
              qa.latestSimulationMetricsTick = Number(data.payload?.tick);
            }
            try {
              return listener.call(this, event);
            } finally {
              if (isProjection) {
                qa.handlerMs.push(performance.now() - started);
                if (qa.handlerMs.length > 2000) qa.handlerMs.shift();
              }
            }
          };
          addListener(type, wrappedListener, options);
        };
        return worker;
      },
    });
    try {
      new PerformanceObserver((entries) => {
        for (const entry of entries.getEntries()) qa.longTasksMs.push(entry.duration);
      }).observe({ type: "longtask", buffered: true });
    } catch {
      // Firefox/no API: the result explicitly reports unavailable for this run.
    }
    let previousFrame = performance.now();
    const sampleFrame = (now) => {
      qa.frameIntervalsMs.push(now - previousFrame);
      if (qa.frameIntervalsMs.length > 5000) qa.frameIntervalsMs.shift();
      previousFrame = now;
      requestAnimationFrame(sampleFrame);
    };
    requestAnimationFrame(sampleFrame);
  });
}

async function rendererProcessRss(session) {
  try {
    const result = await session.send("SystemInfo.getProcessInfo");
    const renderers = (result.processInfo ?? []).filter((entry) => entry.type === "renderer");
    if (renderers.length === 0) return null;
    const measurements = renderers.flatMap((entry) => {
      try {
        const status = readFileSync(`/proc/${entry.id}/status`, "utf8");
        const residentKb = Number(status.match(/^VmRSS:\s+(\d+)\s+kB$/m)?.[1]);
        return Number.isFinite(residentKb) ? [{ pid: entry.id, rssBytes: residentKb * 1024 }] : [];
      } catch {
        return [];
      }
    });
    return measurements.sort((left, right) => right.rssBytes - left.rssBytes)[0] ?? null;
  } catch {
    return null;
  }
}

async function runSpeed(browser, browserCdp, speed) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  await installInstrumentation(context);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await waitForServer(page);
    await startConfiguredGame(page);
    if (process.env.STABILITY_FEEDBACK_QA === "1") {
      const feedbackChecks = await runFeedbackChecks(page);
      summary.feedbackChecks = feedbackChecks;
    }
    await setSpeed(page, speed);
    await page.waitForTimeout(warmupMs);
    let backgroundPage = null;
    if (process.env.STABILITY_BACKGROUND === "1") {
      backgroundPage = await context.newPage();
      await backgroundPage.goto("about:blank");
      await backgroundPage.bringToFront();
      await page.waitForTimeout(500);
    }
    await page.evaluate(() => {
      const qa = window.__landlordStabilityQa;
      qa.projectionReceived = 0;
      qa.metricsReceived = 0;
      qa.appliedProjectionCount = 0;
      qa.receivedAtByTick = Object.create(null);
      qa.handlerMs.length = 0;
      qa.projectionBytesEvery10th.length = 0;
      qa.appliedLatencyMs.length = 0;
      qa.projectionValidationMs.length = 0;
      qa.projectionApplyCallbackMs.length = 0;
      qa.schedulerWindows.length = 0;
      qa.longTasksMs.length = 0;
      qa.frameIntervalsMs.length = 0;
    });
    const started = await page.evaluate(() => performance.now());
    const run = {
      speed,
      backgroundTabRequested: backgroundPage !== null,
      startedAt: new Date().toISOString(),
      intervals: [],
      startTick: await page.evaluate(() =>
        Number(
          window.__landlordStabilityQa.latestSimulationMetricsTick ??
            window.__landlordStabilityQa.lastAppliedTick ??
            0,
        ),
      ),
      tickSource: "SimulationMetricsPublished",
      endTick: null,
      pageErrors: errors,
    };
    let previousTick = run.startTick;
    let previousSampleTime = started;
    const endAt = Date.now() + runMs;
    while (Date.now() < endAt) {
      await page.waitForTimeout(Math.min(sampleMs, Math.max(50, endAt - Date.now())));
      const sample = await page.evaluate(() => {
        const qa = window.__landlordStabilityQa;
        const take = (key) => {
          const values = qa[key].splice(0);
          return values;
        };
        return {
          at: performance.now(),
          tick: qa.latestSimulationMetricsTick ?? qa.lastAppliedTick,
          tickSource:
            qa.latestSimulationMetricsTick === null ? "projection-fallback" : "worker-metrics",
          appliedProjectionCount: qa.appliedProjectionCount,
          projectionReceived: qa.projectionReceived,
          metricsReceived: qa.metricsReceived,
          handlerMs: take("handlerMs"),
          projectionBytes: take("projectionBytesEvery10th"),
          appliedLatencyMs: take("appliedLatencyMs"),
          projectionValidationMs: take("projectionValidationMs"),
          projectionApplyCallbackMs: take("projectionApplyCallbackMs"),
          schedulerWindows: take("schedulerWindows"),
          longTasksMs: take("longTasksMs"),
          frameIntervalsMs: take("frameIntervalsMs"),
          jsHeapUsedBytes: performance.memory?.usedJSHeapSize ?? null,
        };
      });
      const tick = Number(sample.tick ?? previousTick);
      const elapsedSeconds = Math.max(0.001, (sample.at - started) / 1000);
      const intervalMs = Math.max(1, sample.at - previousSampleTime);
      run.intervals.push({
        recordedAt: new Date().toISOString(),
        visible: await page.evaluate(() => document.visibilityState === "visible"),
        elapsedSeconds: Number(elapsedSeconds.toFixed(3)),
        tick,
        tickSource: sample.tickSource,
        ticksPerSecond: Number((((tick - previousTick) / intervalMs) * 1000).toFixed(2)),
        projectionReceivedTotal: sample.projectionReceived,
        projectionAppliedTotal: sample.appliedProjectionCount,
        metricsReceivedTotal: sample.metricsReceived,
        projectionHandlerMsP95: percentile(sample.handlerMs, 0.95),
        projectionValidationMsP95: percentile(sample.projectionValidationMs, 0.95),
        projectionApplyCallbackMsP95: percentile(sample.projectionApplyCallbackMs, 0.95),
        schedulerWindows: sample.schedulerWindows,
        receivedToAppliedMsP95: percentile(sample.appliedLatencyMs, 0.95),
        sampledProjectionJsonBytes: sample.projectionBytes,
        jsHeapUsedBytes: sample.jsHeapUsedBytes,
        rendererProcess: await rendererProcessRss(browserCdp),
        longTasks: sample.longTasksMs,
        frameIntervalMsP95: percentile(sample.frameIntervalsMs, 0.95),
        maxFrameIntervalMs: sample.frameIntervalsMs.length
          ? Math.max(...sample.frameIntervalsMs)
          : null,
      });
      appendFileSync(artifactPath, `${JSON.stringify({ speed, sample: run.intervals.at(-1) })}\n`);
      previousTick = tick;
      previousSampleTime = sample.at;
    }
    await page.getByRole("button", { name: "Pausar simulación" }).click();
    await page.waitForTimeout(500);
    const drained = await page.evaluate(() => {
      const qa = window.__landlordStabilityQa;
      return {
        at: new Date().toISOString(),
        projectionReceivedTotal: qa.projectionReceived,
        projectionAppliedTotal: qa.appliedProjectionCount,
        unappliedProjectionCount: qa.projectionReceived - qa.appliedProjectionCount,
        unmatchedProjectionTicks: Object.keys(qa.receivedAtByTick).length,
        lastAppliedTick: qa.lastAppliedTick,
      };
    });
    appendFileSync(artifactPath, `${JSON.stringify({ speed, drained })}\n`);
    run.endTick = previousTick;
    run.totalTicks = run.endTick - run.startTick;
    run.measuredDurationMs = Math.round((run.intervals.at(-1)?.elapsedSeconds ?? 0) * 1000);
    run.actualTicksPerSecond = Number(
      (run.totalTicks / Math.max(0.001, run.measuredDurationMs / 1000)).toFixed(2),
    );
    run.nominalTicksPerSecond = (speed * 1000) / 50;
    run.effectivePercentOfNominal = Number(
      ((run.actualTicksPerSecond / run.nominalTicksPerSecond) * 100).toFixed(2),
    );
    run.projectionsReceived = drained.projectionReceivedTotal;
    run.projectionsApplied = drained.projectionAppliedTotal;
    run.unappliedProjectionCount = drained.unappliedProjectionCount;
    run.unmatchedProjectionTicks = drained.unmatchedProjectionTicks;
    run.longTaskCount = run.intervals.reduce((sum, item) => sum + item.longTasks.length, 0);
    const schedulerWindows = run.intervals.flatMap((item) => item.schedulerWindows);
    run.schedulerSampleCount = schedulerWindows.reduce((sum, item) => sum + item.sampleCount, 0);
    run.schedulerDelayP95Ms = percentile(
      schedulerWindows.map((item) => item.schedulerDelayMs.p95),
      0.95,
    );
    run.schedulerDelayMaxMs = schedulerWindows.length
      ? Math.max(...schedulerWindows.map((item) => item.schedulerDelayMs.max))
      : null;
    run.workerCallbackWorkP95Ms = percentile(
      schedulerWindows.map((item) => item.callbackWorkMs.p95),
      0.95,
    );
    run.callbacksLateOver1Ms = schedulerWindows.reduce((sum, item) => sum + item.lateIntervals, 0);
    run.pageErrors = errors;
    summary.runs.push(run);
    summary.pageErrors.push(...errors.map((message) => ({ speed, message })));
    saveSummary();
    return run;
  } finally {
    await context.close();
  }
}

let pendingError = null;
saveSummary();
try {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {}),
  });
  summary.environment.browser = browser.version();
  const browserCdp = await browser.newBrowserCDPSession();
  try {
    for (const speed of speeds) {
      console.log(`GAMEPLAY-STABILITY speed=${speed}x durationMs=${runMs}`);
      const run = await runSpeed(browser, browserCdp, speed);
      console.log(
        JSON.stringify({
          speed,
          ticksPerSecond: run.actualTicksPerSecond,
          nominalTicksPerSecond: run.nominalTicksPerSecond,
          schedulerDelayP95Ms: run.schedulerDelayP95Ms,
          workerCallbackWorkP95Ms: run.workerCallbackWorkP95Ms,
          projectionsReceived: run.projectionsReceived,
          projectionsApplied: run.projectionsApplied,
          pageErrors: run.pageErrors.length,
        }),
      );
    }
  } finally {
    await browserCdp.detach().catch(() => undefined);
    await browser.close();
  }
  summary.status = summary.pageErrors.length === 0 ? "PASS" : "FAIL";
} catch (error) {
  summary.status = "FAIL";
  summary.failure = String(error);
  pendingError = error;
} finally {
  if (server) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill("SIGTERM");
    }
  }
  summary.finishedAt = new Date().toISOString();
  summary.artifactPath = artifactPath;
  summary.summaryPath = summaryPath;
  saveSummary();
}
if (pendingError) throw pendingError;
console.log(`Gameplay stability artifacts: ${artifactPath} · ${summaryPath}`);
