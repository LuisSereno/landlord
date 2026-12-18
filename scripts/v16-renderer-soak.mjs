/* global document, HTMLCanvasElement, PerformanceObserver, performance, requestAnimationFrame, window, navigator */
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4183;
const baseUrl = process.env.V16_RENDER_SOAK_BASE_URL ?? `http://127.0.0.1:${port}`;
const evidenceRoot = resolve(
  process.env.V16_RENDER_SOAK_EVIDENCE_ROOT ?? "artifacts/qa-playtest/wp4-15-v16/04-render/soak",
);
const referenceDurationMs = Number(process.env.V16_RENDER_REFERENCE_MS ?? 1_800_000);
const alternatingDurationMs = Number(process.env.V16_RENDER_ALTERNATING_MS ?? 3_600_000);
const world3dDurationMs = Number(process.env.V17_RENDER_WORLD3D_MS ?? 0);
const toggleIntervalMs = Number(process.env.V16_RENDER_TOGGLE_INTERVAL_MS ?? 30_000);
const sampleIntervalMs = Number(process.env.V16_RENDER_SAMPLE_INTERVAL_MS ?? 60_000);
const lifecycleDiagnostics = process.env.V18_LIFECYCLE_DIAGNOSTICS === "1";
const cpuProfiling = process.env.V18_CPU_PROFILE === "1";
const targetSpeed = process.env.V18_RENDER_TARGET_SPEED === "4" ? 4 : 1;
const startedAt = new Date().toISOString();
mkdirSync(evidenceRoot, { recursive: true });

const server = process.env.V16_RENDER_SOAK_BASE_URL
  ? null
  : spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore", detached: true },
    );

function browserTreeMemoryKb(pid) {
  if (!pid || process.platform !== "linux") return null;
  try {
    const processes = execFileSync("ps", ["-e", "-o", "pid=", "-o", "ppid=", "-o", "rss="], {
      encoding: "utf8",
    })
      .trim()
      .split("\n")
      .map((line) => line.trim().split(/\s+/).map(Number))
      .filter((entry) => entry.length === 3 && entry.every(Number.isFinite))
      .map(([processId, parentId, rss]) => ({ processId, parentId, rss }));
    const descendants = new Set([pid]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const entry of processes)
        if (descendants.has(entry.parentId) && !descendants.has(entry.processId)) {
          descendants.add(entry.processId);
          changed = true;
        }
    }
    const tree = processes.filter((entry) => descendants.has(entry.processId));
    const processDetails = tree.map((entry) => {
      try {
        const summary = readFileSync(`/proc/${entry.processId}/smaps_rollup`, "utf8");
        const command = readFileSync(`/proc/${entry.processId}/cmdline`, "utf8");
        const type = command.match(/--type=([^\s\0]+)/)?.[1] ?? "browser";
        return {
          pid: entry.processId,
          type,
          rssKb: entry.rss,
          pssKb: Number(summary.match(/^Pss:\s+(\d+) kB$/m)?.[1] ?? 0),
        };
      } catch {
        return { pid: entry.processId, type: "unknown", rssKb: entry.rss, pssKb: 0 };
      }
    });
    return {
      rssKb: tree.reduce((total, entry) => total + entry.rss, 0),
      pssKb: processDetails.reduce((total, entry) => total + entry.pssKb, 0),
      ...(process.env.V17_PROCESS_DETAIL === "1" ? { processes: processDetails } : {}),
    };
  } catch {
    return null;
  }
}

async function waitForServer(page) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      const cacheParam = process.env.V18_GROUND_CACHE === "0" ? "&groundCache=0" : "";
      await page.goto(`${baseUrl}/?cameraTest=1${cacheParam}`, {
        waitUntil: "domcontentloaded",
        timeout: 1_000,
      });
      return;
    } catch {
      await page.waitForTimeout(100);
    }
  }
  throw new Error("El preview del juego no arrancó");
}

async function installFrameMonitor(page) {
  await page.evaluate(() => {
    const monitor = {
      currentView: "2.5d",
      previousFrame: null,
      frames: { "2.5d": [], world3d: [] },
      intervals: [],
      longTasks: [],
      events: [],
      markEvent(name) {
        this.events.push({ name, at: performance.now() });
      },
      setView(view) {
        this.currentView = view;
        this.markEvent(`view-ready:${view}`);
      },
      take(atMs) {
        const summarize = (values) => {
          if (values.length === 0)
            return { frames: 0, p50Ms: null, p95Ms: null, p99Ms: null, maxMs: null };
          const sorted = [...values].sort((a, b) => a - b);
          const percentile = (fraction) =>
            sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))];
          return {
            frames: sorted.length,
            p50Ms: percentile(0.5),
            p95Ms: percentile(0.95),
            p99Ms: percentile(0.99),
            maxMs: sorted.at(-1),
          };
        };
        const byView = Object.fromEntries(
          Object.entries(this.frames).map(([view, values]) => [view, summarize(values)]),
        );
        this.frames = { "2.5d": [], world3d: [] };
        const result = {
          atMs,
          byView,
          heapUsedBytes: performance.memory?.usedJSHeapSize ?? null,
          heapTotalBytes: performance.memory?.totalJSHeapSize ?? null,
          tick: window.__landlordUiTest?.tick() ?? null,
          world3dMetrics:
            document.querySelector("[data-testid='world3d-district-metrics']")?.innerText ?? null,
          pendingLongTasks: this.longTasks.splice(0),
          events: this.events.splice(0),
        };
        this.intervals.push(result);
        return result;
      },
    };
    const frame = (now) => {
      if (monitor.previousFrame !== null)
        monitor.frames[monitor.currentView].push(now - monitor.previousFrame);
      monitor.previousFrame = now;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    try {
      new PerformanceObserver((entries) => {
        for (const entry of entries.getEntries())
          monitor.longTasks.push(
            window.__v17LongTaskDetail
              ? { startTime: entry.startTime, duration: entry.duration, name: entry.name }
              : entry.duration,
          );
      }).observe({ type: "longtask", buffered: true });
    } catch {
      // Long Tasks API is not supported in every browser build.
    }
    window.__v16RenderSoak = monitor;
  });
  if (process.env.V17_LONG_TASK_DETAIL === "1")
    await page.evaluate(() => {
      window.__v17LongTaskDetail = true;
    });
}

async function startGame(page) {
  await waitForServer(page);
  const nineDistrictOption = page.locator(".start-option").filter({ hasText: "9 barrios" });
  if (await nineDistrictOption.count()) {
    await nineDistrictOption.click();
    await nineDistrictOption.waitFor({ state: "visible" });
    await page.waitForFunction(
      () =>
        [...document.querySelectorAll(".start-option")].some(
          (option) =>
            option.textContent?.includes("9 barrios") &&
            option.getAttribute("aria-pressed") === "true",
        ),
      null,
      { timeout: 10_000 },
    );
    const startConfigured = page.getByRole("button", { name: "Iniciar partida", exact: true });
    await startConfigured.waitFor({ state: "visible" });
    await startConfigured.click();
  } else {
    const quickStart = page.getByRole("button", { name: /Inicio rápido/ });
    if (await quickStart.count()) {
      await page.waitForFunction(
        () => !document.querySelector(".start-quick")?.hasAttribute("disabled"),
        null,
        { timeout: 30_000 },
      );
      await quickStart.click();
    }
  }
  await page.waitForFunction(() => window.__landlordCameraTest && window.__landlordUiTest, null, {
    timeout: 30_000,
  });
  await page.locator(".game-shell").waitFor({ timeout: 30_000 });
  await page.locator(".map-canvas canvas").waitFor({ timeout: 30_000 });
  await installFrameMonitor(page);
}

async function setSpeed(page, target) {
  const button = page.locator(".speed-button");
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const label = await button.getAttribute("aria-label");
    if (label?.startsWith(`Velocidad solicitada ${target}×.`)) return;
    await button.click();
    await page.waitForTimeout(100);
  }
  throw new Error(`No se pudo solicitar la velocidad ${target}×`);
}

async function switchView(page, target) {
  const label = target === "world3d" ? "3D experimental" : "2.5D";
  const button = page.getByRole("button", { name: label, exact: true });
  await page.evaluate((view) => window.__v16RenderSoak?.markEvent(`view-request:${view}`), target);
  const started = Date.now();
  await button.click();
  if (target === "world3d")
    await page
      .locator("[data-testid='world3d-district-canvas'] canvas")
      .waitFor({ timeout: 20_000 });
  else await page.locator(".map-canvas canvas").waitFor({ timeout: 20_000 });
  await page.evaluate((view) => window.__v16RenderSoak?.setView(view), target);
  return Date.now() - started;
}

async function lifecycleSnapshot(page, collectGarbage = false) {
  if (collectGarbage) await page.evaluate(() => window.gc?.());
  await page.waitForTimeout(300);
  return page.evaluate(() => ({
    lifecycle: window.__landlordRendererLifecycleTest?.sample() ?? null,
    webgl: window.__v18WebGLDiagnostics?.sample() ?? null,
    groundPaint: window.__landlordGroundPaintDiagnostics?.slice(-4) ?? [],
    groundVisual: window.__gameplayVisualStats?.() ?? null,
    heapUsedBytes: performance.memory?.usedJSHeapSize ?? null,
    heapTotalBytes: performance.memory?.totalJSHeapSize ?? null,
    canvasCount: document.querySelectorAll("canvas").length,
    canvases: [...document.querySelectorAll("canvas")].map((canvas) => ({
      connected: canvas.isConnected,
      width: canvas.width,
      height: canvas.height,
    })),
  }));
}

function summarizeCpuProfile(profile) {
  const nodes = new Map(profile.nodes.map((node) => [node.id, node]));
  const parents = new Map();
  for (const node of profile.nodes)
    for (const childId of node.children ?? []) parents.set(childId, node.id);
  const functionTotals = new Map();
  const nodeTotals = new Map();
  for (let index = 0; index < (profile.samples?.length ?? 0); index += 1) {
    const node = nodes.get(profile.samples[index]);
    if (!node) continue;
    const frame = node.callFrame;
    const key = `${frame.url}:${frame.lineNumber}:${frame.columnNumber}:${frame.functionName}`;
    const total = functionTotals.get(key) ?? {
      functionName: frame.functionName,
      url: frame.url,
      line: frame.lineNumber + 1,
      column: frame.columnNumber + 1,
      selfSamples: 0,
      selfTimeUs: 0,
    };
    total.selfSamples += 1;
    total.selfTimeUs += profile.timeDeltas?.[index] ?? 1000;
    functionTotals.set(key, total);
    const nodeTotal = nodeTotals.get(node.id) ?? { selfSamples: 0, selfTimeUs: 0 };
    nodeTotal.selfSamples += 1;
    nodeTotal.selfTimeUs += profile.timeDeltas?.[index] ?? 1000;
    nodeTotals.set(node.id, nodeTotal);
  }
  const topNodes = [...nodeTotals.entries()]
    .sort((left, right) => right[1].selfTimeUs - left[1].selfTimeUs)
    .slice(0, 20)
    .map(([nodeId, total]) => {
      const stack = [];
      let cursor = nodeId;
      while (cursor !== undefined) {
        const frame = nodes.get(cursor)?.callFrame;
        if (frame)
          stack.unshift({
            functionName: frame.functionName,
            url: frame.url,
            line: frame.lineNumber + 1,
          });
        cursor = parents.get(cursor);
      }
      return { ...total, stack };
    });
  return {
    durationUs: profile.endTime - profile.startTime,
    topNodes,
    topSelfTime: [...functionTotals.values()]
      .sort((left, right) => right.selfTimeUs - left.selfTimeUs)
      .slice(0, 30),
  };
}

async function changeDistrictAndReturn(page) {
  const minimapToggle = page.locator(".city-minimap-toggle");
  if ((await minimapToggle.getAttribute("aria-expanded")) !== "true") await minimapToggle.click();
  const selected = page.locator(".city-minimap-district[aria-pressed='true']");
  const districtName = await selected.locator("strong").innerText();
  const otherDistrict = page.locator(".city-minimap-district[aria-pressed='false']").first();
  if (!(await otherDistrict.count())) return { changed: false, districtName };
  await otherDistrict.click();
  await page.locator(".map-canvas canvas").waitFor({ timeout: 15_000 });
  await page.locator(".city-minimap-district").filter({ hasText: districtName }).click();
  await page.locator(".map-canvas canvas").waitFor({ timeout: 15_000 });
  return { changed: true, districtName };
}

async function saveRestore(page) {
  const button25d = page.getByRole("button", { name: "2.5D", exact: true });
  if ((await button25d.getAttribute("aria-pressed")) !== "true") await switchView(page, "2.5d");
  const cashAtSave = await page.evaluate(() => window.__landlordUiTest.cash());
  const tickAtSave = await page.evaluate(() => window.__landlordUiTest.tick());
  await page.getByRole("button", { name: "Guardar local" }).click();
  await page.getByText("Partida guardada en este navegador").waitFor({ timeout: 20_000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page
    .locator(".start-save-row")
    .filter({ hasText: "Guardado manual" })
    .getByRole("button", { name: "Continuar" })
    .click({ timeout: 30_000 });
  await page.locator(".game-shell").waitFor({ timeout: 30_000 });
  await page.waitForFunction((cash) => window.__landlordUiTest?.cash() === cash, cashAtSave, {
    timeout: 20_000,
  });
  await installFrameMonitor(page);
  return {
    cashAtSave,
    tickAtSave,
    cashRestored: await page.evaluate(() => window.__landlordUiTest.cash()),
    tickRestored: await page.evaluate(() => window.__landlordUiTest.tick()),
    viewRestored2d:
      (await page
        .getByRole("button", { name: "2.5D", exact: true })
        .getAttribute("aria-pressed")) === "true",
  };
}

async function runSession({ name, durationMs, alternating, continuousWorld3d = false }) {
  const browserServer = await chromium.launchServer({
    headless: false,
    args: ["--js-flags=--expose-gc"],
  });
  const browser = await chromium.connect(browserServer.wsEndpoint());
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  });
  const browserPid = browserServer.process()?.pid;
  const pageErrors = [];
  const failedRequests = [];
  const switchTimesMs = [];
  const intervals = [];
  const lifecycleTransitions = [];
  const memory = [{ atMs: 0, process: browserTreeMemoryKb(browserPid) }];
  const districtChanges = [];
  let profilerSession = null;
  let saveLoad = null;
  try {
    if (cpuProfiling) {
      profilerSession = await page.context().newCDPSession(page);
      await profilerSession.send("Profiler.enable");
      await profilerSession.send("Profiler.setSamplingInterval", { interval: 1000 });
    }
    if (lifecycleDiagnostics) {
      await page.addInitScript(() => {
        const records = [];
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          const context = Reflect.apply(original, this, [type, ...args]);
          if (context && typeof type === "string" && /webgl/i.test(type))
            records.push({
              type,
              context: new WeakRef(context),
              canvas: new WeakRef(this),
            });
          return context;
        };
        window.__v18WebGLDiagnostics = {
          sample: () => {
            const contexts = records.map((record) => {
              const context = record.context.deref();
              const canvas = record.canvas.deref();
              const contextLost = context ? context.isContextLost() : null;
              return {
                type: record.type,
                contextAlive: context !== undefined,
                canvasAlive: canvas !== undefined,
                canvasConnected: canvas?.isConnected ?? false,
                contextLost,
              };
            });
            return {
              createdCount: records.length,
              liveContextCount: contexts.filter((entry) => entry.contextAlive).length,
              liveNonLostContextCount: contexts.filter(
                (entry) => entry.contextAlive && entry.contextLost === false,
              ).length,
              contexts,
            };
          },
        };
      });
    }
    await startGame(page);
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("requestfailed", (request) => failedRequests.push(request.url()));
    await page.getByRole("button", { name: "Pausar simulación" }).waitFor({ timeout: 10_000 });
    await setSpeed(page, targetSpeed);
    await page.evaluate(() => window.__v16RenderSoak?.setView("2.5d"));
    if (continuousWorld3d) await switchView(page, "world3d");
    await page.screenshot({
      path: resolve(evidenceRoot, `${name}-start-${continuousWorld3d ? "world3d" : "2-5d"}.png`),
    });
    const cityScale = await page.locator(".city-minimap-count").innerText();
    const pilotDistrictName = await page.locator(".city-minimap-current span").innerText();
    const initialGroundSha256 = continuousWorld3d
      ? null
      : await page.evaluate(() => window.__landlordCameraTest.groundPixelSha256());
    let webgl = continuousWorld3d
      ? await page.evaluate(() => {
          const canvas = document.querySelector("[data-testid='world3d-district-canvas'] canvas");
          const gl = canvas?.getContext("webgl2") ?? canvas?.getContext("webgl");
          if (!gl) return null;
          const extension = gl.getExtension("WEBGL_debug_renderer_info");
          return {
            renderer: gl.getParameter(gl.RENDERER),
            unmaskedRenderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : null,
          };
        })
      : null;

    const started = Date.now();
    let nextSample = sampleIntervalMs;
    let nextSwitch = alternating ? toggleIntervalMs : Number.POSITIVE_INFINITY;
    const isolateAlternation = process.env.V17_RENDER_ISOLATE_ALTERNATION === "1";
    let nextDistrictChange =
      continuousWorld3d || isolateAlternation ? Number.POSITIVE_INFINITY : sampleIntervalMs * 10;
    let saveAt =
      continuousWorld3d || isolateAlternation
        ? Number.POSITIVE_INFINITY
        : Math.floor(durationMs / 2);
    let nextSpeedChange =
      alternating && !isolateAlternation && targetSpeed === 1
        ? Math.floor(durationMs / 2)
        : Number.POSITIVE_INFINITY;
    let currentView = continuousWorld3d ? "world3d" : "2.5d";
    let currentSpeed = targetSpeed;
    const speedsObserved = new Set([currentSpeed]);
    while (Date.now() - started < durationMs) {
      const elapsed = Date.now() - started;
      if (elapsed >= saveAt && saveLoad === null) {
        saveLoad = await saveRestore(page);
        currentView = "2.5d";
        await page.evaluate(() => window.__v16RenderSoak?.setView("2.5d"));
        await setSpeed(page, currentSpeed);
      }
      if (elapsed >= nextSpeedChange) {
        currentSpeed = 4;
        await setSpeed(page, currentSpeed);
        speedsObserved.add(currentSpeed);
        nextSpeedChange = Number.POSITIVE_INFINITY;
      }
      if (elapsed >= nextDistrictChange) {
        const result = await changeDistrictAndReturn(page);
        districtChanges.push({ elapsedMs: elapsed, ...result });
        currentView = "2.5d";
        await page.evaluate(() => window.__v16RenderSoak?.setView("2.5d"));
        nextDistrictChange += sampleIntervalMs * 10;
      }
      if (elapsed >= nextSwitch) {
        currentView = currentView === "2.5d" ? "world3d" : "2.5d";
        if (cpuProfiling && currentView === "2.5d") await profilerSession.send("Profiler.start");
        const switchDurationMs = await switchView(page, currentView);
        const groundSha256 =
          currentView === "2.5d"
            ? await page.evaluate(() => window.__landlordCameraTest.groundPixelSha256())
            : null;
        let cpuProfile = null;
        if (cpuProfiling && currentView === "2.5d") {
          const result = await profilerSession.send("Profiler.stop");
          cpuProfile = summarizeCpuProfile(result.profile);
        }
        switchTimesMs.push(switchDurationMs);
        if (lifecycleDiagnostics) {
          const afterSwitch = await lifecycleSnapshot(page);
          const afterGc = currentView === "2.5d" ? await lifecycleSnapshot(page, true) : null;
          lifecycleTransitions.push({
            elapsedMs: elapsed,
            target: currentView,
            switchDurationMs,
            groundSha256,
            cpuProfile,
            afterSwitch,
            afterGc,
            process: browserTreeMemoryKb(browserPid),
          });
        }
        if (currentView === "world3d" && webgl === null) {
          webgl = await page.evaluate(() => {
            const canvas = document.querySelector("[data-testid='world3d-district-canvas'] canvas");
            const gl = canvas?.getContext("webgl2") ?? canvas?.getContext("webgl");
            if (!gl) return null;
            const extension = gl.getExtension("WEBGL_debug_renderer_info");
            return {
              renderer: gl.getParameter(gl.RENDERER),
              unmaskedRenderer: extension
                ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
                : null,
            };
          });
          await page.screenshot({ path: resolve(evidenceRoot, `${name}-world3d.png`) });
        }
        nextSwitch += toggleIntervalMs;
      }
      if (elapsed >= nextSample) {
        const sample = await page.evaluate((atMs) => window.__v16RenderSoak?.take(atMs), elapsed);
        if (sample) {
          sample.currentSpeed = currentSpeed;
          sample.speedButtonLabel = await page.locator(".speed-button").getAttribute("aria-label");
          intervals.push(sample);
        }
        memory.push({ atMs: elapsed, process: browserTreeMemoryKb(browserPid) });
        console.log(
          JSON.stringify({
            event: "progress",
            session: name,
            elapsedMs: elapsed,
            transitions: switchTimesMs.length,
            tick: sample?.tick,
            speed: currentSpeed,
          }),
        );
        nextSample += sampleIntervalMs;
      }
      await page.waitForTimeout(
        Math.min(500, Math.max(50, Math.min(nextSample, nextSwitch) - elapsed)),
      );
    }
    if (currentView !== "2.5d") switchTimesMs.push(await switchView(page, "2.5d"));
    await page.evaluate(() => window.gc?.());
    await page.waitForTimeout(10_000);
    const finalSample = await page.evaluate(
      (atMs) => window.__v16RenderSoak?.take(atMs),
      Date.now() - started,
    );
    if (finalSample) {
      finalSample.currentSpeed = currentSpeed;
      finalSample.speedButtonLabel = await page.locator(".speed-button").getAttribute("aria-label");
      intervals.push(finalSample);
    }
    memory.push({ atMs: Date.now() - started, process: browserTreeMemoryKb(browserPid) });
    await page.screenshot({ path: resolve(evidenceRoot, `${name}-end-2-5d.png`) });
    const finalGroundSha256 = await page.evaluate(() =>
      window.__landlordCameraTest.groundPixelSha256(),
    );
    const report = {
      schema: "landlord.v16.renderer-soak.v1",
      session: name,
      startedAt: new Date(startedAt).toISOString(),
      durationRequestedMs: durationMs,
      durationObservedMs: Date.now() - started,
      viewport: { width: 1280, height: 900, deviceScaleFactor: 1 },
      browser: await page.evaluate(() => navigator.userAgent),
      webgl,
      mode: continuousWorld3d
        ? "World3D pilot continuous"
        : alternating
          ? "alternating 2.5D / World3D pilot"
          : "2.5D reference",
      cityScale,
      pilotDistrictName,
      toggleIntervalMs: alternating ? toggleIntervalMs : null,
      switches: switchTimesMs.length,
      switchTimesMs,
      districtChanges,
      speedsObserved: [...speedsObserved],
      initialGroundSha256,
      finalGroundSha256,
      saveLoad,
      intervals,
      finalSample,
      memory,
      ...(lifecycleDiagnostics ? { lifecycleTransitions } : {}),
      pageErrors,
      failedRequests,
    };
    const reportPath = resolve(evidenceRoot, `${name}-soak.json`);
    writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(
      JSON.stringify({
        event: "complete",
        reportPath,
        session: name,
        switches: report.switches,
        pageErrors: pageErrors.length,
        failedRequests: failedRequests.length,
      }),
    );
    if (pageErrors.length || failedRequests.length)
      throw new Error(
        `Errores de navegador: ${pageErrors.length}, solicitudes fallidas: ${failedRequests.length}`,
      );
    return report;
  } finally {
    await profilerSession?.detach();
    await browser.close();
    await browserServer.close();
  }
}

try {
  const results = [];
  if (
    process.env.V17_RENDER_ONLY_WORLD3D !== "1" &&
    process.env.V17_RENDER_ONLY_ALTERNATING !== "1"
  ) {
    results.push(
      await runSession({
        name: "reference-30m",
        durationMs: referenceDurationMs,
        alternating: false,
      }),
    );
  }
  if (process.env.V17_RENDER_ONLY_WORLD3D !== "1") {
    results.push(
      await runSession({
        name: "alternating-60m",
        durationMs: alternatingDurationMs,
        alternating: true,
      }),
    );
  }
  if (world3dDurationMs > 0) {
    results.push(
      await runSession({
        name: "world3d-continuous",
        durationMs: world3dDurationMs,
        alternating: false,
        continuousWorld3d: true,
      }),
    );
  }
  writeFileSync(
    resolve(evidenceRoot, "soak-summary.json"),
    `${JSON.stringify({ startedAt, results: results.map(({ session, durationRequestedMs, durationObservedMs, switches, pageErrors, failedRequests }) => ({ session, durationRequestedMs, durationObservedMs, switches, pageErrors: pageErrors.length, failedRequests: failedRequests.length })) }, null, 2)}\n`,
  );
} finally {
  if (server) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill("SIGTERM");
    }
  }
}
