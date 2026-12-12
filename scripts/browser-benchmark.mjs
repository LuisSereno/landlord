/* global clearInterval, document, navigator, performance, requestAnimationFrame, setInterval, setTimeout, window, PerformanceObserver */

import { execFileSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium, firefox } from "@playwright/test";

const durationMs = Number(process.env.BROWSER_BENCHMARK_MS ?? 600_000);
const warmupMs = Number(process.env.BROWSER_BENCHMARK_WARMUP_MS ?? 50_000);
const world3dEnabled = process.env.BROWSER_BENCHMARK_WORLD3D === "1";
const headless = process.env.BROWSER_BENCHMARK_HEADFUL !== "1";
const closeWorld3dBeforeMeasure = process.env.BROWSER_BENCHMARK_CLOSE_WORLD3D === "1";
const port = 4173;
const externalServerUrl = process.env.BROWSER_SERVER_URL;
const server = externalServerUrl
  ? null
  : spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore", detached: true },
    );

async function waitForServer(page) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      await page.goto(
        `${externalServerUrl ?? `http://127.0.0.1:${port}`}?benchmark=gate1-reference-v1${world3dEnabled ? "&world3d=1" : ""}`,
        {
          waitUntil: "domcontentloaded",
          timeout: 500,
        },
      );
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("Web benchmark server did not start");
}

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
      for (const entry of processes) {
        if (descendants.has(entry.parentId) && !descendants.has(entry.processId)) {
          descendants.add(entry.processId);
          changed = true;
        }
      }
    }
    const tree = processes.filter((entry) => descendants.has(entry.processId));
    const pssKb = tree.reduce((total, entry) => {
      try {
        const summary = readFileSync(`/proc/${entry.processId}/smaps_rollup`, "utf8");
        const pss = Number(summary.match(/^Pss:\s+(\d+) kB$/m)?.[1] ?? 0);
        return total + pss;
      } catch {
        return total;
      }
    }, 0);
    return { rssKb: tree.reduce((total, entry) => total + entry.rss, 0), pssKb };
  } catch {
    return null;
  }
}

async function measure(browserName, launcher) {
  const browserServer = await launcher.launchServer({
    headless,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE && browserName === "chromium"
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {}),
  });
  const browser = await launcher.connect(browserServer.wsEndpoint());
  const page = await browser.newPage();
  const browserProcess = browserServer.process();
  const processMemoryKb = { afterLaunch: browserTreeMemoryKb(browserProcess?.pid) };
  const pageErrors = [];
  const world3dLifecycle = [];
  page.on("pageerror", (error) => pageErrors.push(String(error)));
  await waitForServer(page);
  await page.waitForFunction(() => window.__landlordBenchmark !== undefined);
  await page.evaluate(() => window.__landlordBenchmark?.ready);
  if (world3dEnabled) {
    const cycles = Math.max(0, Number(process.env.BROWSER_BENCHMARK_WORLD3D_CYCLES ?? 0));
    const toggle = page.getByTestId("world3d-toggle");
    const canvas = page.locator('[data-testid="world3d-canvas"] canvas');
    const waitForWorld = () =>
      page.waitForFunction(
        () => Number(document.querySelector('[data-testid="world3d-metrics"]')?.textContent?.match(/Draw calls\s*(\d+)/)?.[1]) > 0,
        null,
        { timeout: 15_000 },
      );
    for (let cycle = 0; cycle < cycles; cycle += 1) {
      await toggle.click();
      await canvas.waitFor({ timeout: 15_000 });
      await waitForWorld();
      world3dLifecycle.push({
        cycle: cycle + 1,
        state: "open",
        metrics: await page.getByTestId("world3d-metrics").innerText(),
        heap: await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null),
      });
      await toggle.click();
      await canvas.waitFor({ state: "detached", timeout: 15_000 });
      world3dLifecycle.push({
        cycle: cycle + 1,
        state: "closed",
        heap: await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null),
      });
    }
    await toggle.click();
    await canvas.waitFor({ timeout: 15_000 });
    await waitForWorld();
    if (closeWorld3dBeforeMeasure) {
      await toggle.click();
      await canvas.waitFor({ state: "detached", timeout: 15_000 });
      world3dLifecycle.push({ state: "closed-before-measure" });
    }
  }
  const rendererProbe = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    const extension = gl?.getExtension("WEBGL_debug_renderer_info");
    return {
      webgl: gl !== null,
      vendor: extension ? gl.getParameter(extension.UNMASKED_VENDOR_WEBGL) : null,
      renderer: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : null,
      version: gl?.getParameter(gl.VERSION) ?? null,
    };
  });
  processMemoryKb.afterLifecycle = browserTreeMemoryKb(browserProcess?.pid);
  const result = await page.evaluate(
    async ({ duration, warmup }) => {
      const benchmark = window.__landlordBenchmark;
      if (!benchmark) throw new Error("Benchmark API is unavailable");
      const longTasks = [];
      const memorySamples = [];
      const operationErrors = [];
      const operations = [];
      let commandNumber = 0;
      let saveBusy = false;
      const submitCommands = () => {
        const commands = Array.from({ length: 5 }, (_, index) => {
          const cell =
            commandNumber++ % 10 === 9
              ? { x: 64, y: index }
              : { x: index, y: (commandNumber + index) % 64 };
          return benchmark.submitCommand(cell);
        });
        operations.push(Promise.all(commands));
      };
      const saveAndLoad = async () => {
        if (saveBusy) return;
        saveBusy = true;
        try {
          const saved = await benchmark.saveSnapshot();
          await benchmark.loadSnapshot(saved.snapshot);
        } catch (error) {
          operationErrors.push(String(error));
        } finally {
          saveBusy = false;
        }
      };
      const commandTimer = setInterval(submitCommands, 5_000);
      const saveInterval = duration >= 7_200_000 ? 1_800_000 : Math.max(30_000, duration / 3);
      const saveTimer = setInterval(() => void saveAndLoad(), saveInterval);
      const memoryTimer = setInterval(() => {
        if (performance.memory) {
          memorySamples.push({
            at: performance.now(),
            usedJsHeapSize: performance.memory.usedJSHeapSize,
            totalJsHeapSize: performance.memory.totalJSHeapSize,
          });
        }
      }, 60_000);
      const observer = new PerformanceObserver((entries) => {
        for (const entry of entries.getEntries()) longTasks.push(entry.duration);
      });
      try {
        observer.observe({ type: "longtask", buffered: true });
      } catch {
        // Firefox does not expose the Long Tasks API.
      }
      const warmupEnd = performance.now() + warmup;
      while (performance.now() < warmupEnd)
        await new Promise((resolve) => requestAnimationFrame(resolve));
      await saveAndLoad();
      const frames = [];
      let previous = performance.now();
      const end = previous + duration;
      while (previous < end) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const now = performance.now();
        frames.push(now - previous);
        previous = now;
      }
      observer.disconnect();
      clearInterval(commandTimer);
      clearInterval(saveTimer);
      clearInterval(memoryTimer);
      await Promise.all(operations);
      if (performance.memory) {
        memorySamples.push({
          at: performance.now(),
          usedJsHeapSize: performance.memory.usedJSHeapSize,
          totalJsHeapSize: performance.memory.totalJSHeapSize,
        });
      }
      frames.sort((left, right) => left - right);
      const percentile = (values, fraction) => {
        const sorted = [...values].sort((left, right) => left - right);
        return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))] ?? 0;
      };
      const metrics = window.__landlordBenchmark?.getMetrics() ?? null;
      return {
        browser: navigator.userAgent,
        durationMs: duration,
        frames: frames.length,
        p50: percentile(frames, 0.5),
        p95: percentile(frames, 0.95),
        p99: percentile(frames, 0.99),
        max: frames.at(-1) ?? 0,
        worker: metrics,
        world3dMetrics: document.querySelector('[data-testid="world3d-metrics"]')?.innerText ?? null,
        projectionLatencyP95: benchmark.getProjectionLatencyP95(),
        longTasks: longTasks.length,
        longTaskP95: percentile(longTasks, 0.95),
        memorySamples,
        operationErrors,
        memory: performance.memory
          ? {
              usedJsHeapSize: performance.memory.usedJSHeapSize,
              totalJsHeapSize: performance.memory.totalJSHeapSize,
            }
          : null,
      };
    },
    { duration: durationMs, warmup: warmupMs },
  );
  processMemoryKb.afterMeasure = browserTreeMemoryKb(browserProcess?.pid);
  await browser.close();
  await browserServer.close();
  console.log(
    JSON.stringify({
      browserName,
      headless,
      rendererProbe,
      processMemoryKb,
      world3dEnabled,
      world3dLifecycle,
      pageErrors,
      ...result,
    }),
  );
}

try {
  const requested = process.env.BROWSER_ONLY;
  if (!requested || requested === "chromium") await measure("chromium", chromium);
  if (!requested || requested === "firefox") await measure("firefox", firefox);
} finally {
  if (server) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill("SIGTERM");
    }
  }
}
