/* global document, window, setTimeout, HTMLCanvasElement, requestAnimationFrame, performance */
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4177;
const externalServerUrl = process.env.WORLD3D_PILOT_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}`;
const evidenceRoot = resolve(
  process.env.WORLD3D_PILOT_EVIDENCE_ROOT ?? "artifacts/qa-playtest/wp4-15-v15/06-pilot",
);
const startedAt = new Date().toISOString();
const headful = process.env.WORLD3D_PILOT_HEADFUL === "1";
mkdirSync(evidenceRoot, { recursive: true });
const server = externalServerUrl
  ? null
  : spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore", detached: true },
    );
const browser = await chromium.launch({ headless: !headful, args: ["--js-flags=--expose-gc"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const pageErrors = [];
const failedRequests = [];
const switchTimesMs = [];
const memoryCycleSamples = [];
const transitionSamples = [];
const lifecycleCycles = Math.max(0, Number(process.env.WORLD3D_PILOT_CYCLES ?? 10));
let startupConnectionFailures = 0;
let selectionDiagnostics = null;

async function recordTransition(targetPage, phase, cycle) {
  transitionSamples.push({
    phase,
    cycle,
    at: new Date().toISOString(),
    ...(await targetPage.evaluate(() => ({
      view25dPressed: document
        .querySelector("button[aria-label='2.5D']")
        ?.getAttribute("aria-pressed"),
      view3dPressed: document
        .querySelector("button[aria-label='3D experimental']")
        ?.getAttribute("aria-pressed"),
      canvas25dPresent: Boolean(document.querySelector(".map-canvas canvas")),
      canvas3dPresent: Boolean(
        document.querySelector("[data-testid='world3d-district-canvas'] canvas"),
      ),
      world3dReady: window.__landlordWorld3DTest?.ready() ?? false,
      world3dMetrics:
        document.querySelector("[data-testid='world3d-district-metrics']")?.textContent ?? null,
      districtLabel: document.querySelector(".city-minimap-current")?.textContent ?? null,
      projectedId: document
        .querySelector(".world3d-district-pilot")
        ?.getAttribute("data-selected-entity-id"),
      selectedTarget: window.__landlordUiTest?.selectedTarget() ?? null,
      tick: window.__landlordUiTest?.tick() ?? null,
    }))),
  });
}

async function openGame(targetPage) {
  let started = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await targetPage.goto(`${baseUrl}/?cameraTest=1`, {
        waitUntil: "domcontentloaded",
        timeout: 1000,
      });
      started = true;
      break;
    } catch {
      await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
    }
  }
  if (!started) throw new Error("El preview del juego no arrancó");
  const quickStart = targetPage.getByRole("button", { name: /Inicio rápido/ });
  if (await quickStart.count()) {
    await targetPage.waitForFunction(
      () => !document.querySelector(".start-quick")?.hasAttribute("disabled"),
      null,
      { timeout: 30_000 },
    );
    await quickStart.click();
  }
  await targetPage.waitForFunction(
    () => window.__landlordCameraTest && window.__landlordUiTest,
    null,
    { timeout: 30_000 },
  );
  await targetPage.locator(".game-shell").waitFor({ timeout: 30_000 });
}

async function click2dCell(targetPage, cell) {
  await targetPage.evaluate((value) => window.__landlordCameraTest.centerOnCell(value), cell);
  const point = await targetPage.evaluate(
    (value) => window.__landlordCameraTest.getCellScreenPoint(value),
    cell,
  );
  const canvas = targetPage.locator(".map-canvas canvas").first();
  const bounds = await canvas.boundingBox();
  const size = await canvas.evaluate((element) => ({
    width: element.width,
    height: element.height,
  }));
  if (!bounds) throw new Error("No se encontró el canvas 2.5D");
  await targetPage.mouse.click(
    bounds.x + point.x * (bounds.width / size.width),
    bounds.y + point.y * (bounds.height / size.height),
  );
}

async function click3dCell(targetPage, cell) {
  const point = await targetPage.evaluate(
    (value) => window.__landlordWorld3DTest?.projectCell(value) ?? null,
    cell,
  );
  if (!point) throw new Error(`World3D no proyectó la celda ${cell.x},${cell.y}`);
  const canvas = targetPage.locator("[data-testid='world3d-district-canvas'] canvas");
  const bounds = await canvas.boundingBox();
  const size = await canvas.evaluate((element) => ({
    width: element.width,
    height: element.height,
  }));
  if (!bounds) throw new Error("No se encontró el canvas World3D");
  await targetPage.mouse.click(
    bounds.x + point.x * (bounds.width / size.width),
    bounds.y + point.y * (bounds.height / size.height),
  );
}

async function sampleFrameTimes(targetPage, durationMs) {
  return targetPage.evaluate(
    (duration) =>
      new Promise((resolvePromise) => {
        const samples = [];
        let startedAt;
        let previous;
        const step = (now) => {
          startedAt ??= now;
          if (previous !== undefined) samples.push(now - previous);
          previous = now;
          if (now - startedAt >= duration) {
            samples.sort((left, right) => left - right);
            const percentile = (fraction) =>
              samples[Math.min(samples.length - 1, Math.floor(samples.length * fraction))] ?? null;
            resolvePromise({
              frames: samples.length,
              p50Ms: percentile(0.5),
              p95Ms: percentile(0.95),
              p99Ms: percentile(0.99),
              maxMs: samples.at(-1) ?? null,
            });
            return;
          }
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }),
    durationMs,
  );
}

try {
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("requestfailed", (request) => failedRequests.push(request.url()));
  await openGame(page);
  startupConnectionFailures += failedRequests.length;
  failedRequests.length = 0;

  const cell = await page.evaluate(() => window.__landlordUiTest.marketableParcelCell());
  if (!cell) throw new Error("No hay una parcela comprable para probar la interacción compartida");
  await click2dCell(page, cell);
  await page.waitForFunction(
    () => window.__landlordUiTest.selectedTarget()?.kind === "parcel",
    null,
    { timeout: 10_000 },
  );
  const selectedBefore = await page.evaluate(() => window.__landlordUiTest.selectedTarget());
  const parcelId = selectedBefore.parcelId;
  const initialCash = await page.evaluate(() => window.__landlordUiTest.cash());
  const memory25d = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
  const performance25d = await sampleFrameTimes(page, 4000);
  await page.screenshot({ path: resolve(evidenceRoot, "district-2-5d.png"), fullPage: false });

  const view3d = page.getByRole("button", { name: "3D experimental" });
  await view3d.waitFor({ state: "visible" });
  if (!(await view3d.isEnabled()))
    throw new Error("La vista piloto no se habilitó para el barrio observado");

  const switchTo3d = async () => {
    await recordTransition(page, "before-3d", transitionSamples.length);
    const start = Date.now();
    await view3d.click();
    await page
      .locator("[data-testid='world3d-district-canvas'] canvas")
      .waitFor({ timeout: 20_000 });
    switchTimesMs.push(Date.now() - start);
    await recordTransition(page, "after-3d-canvas", transitionSamples.length);
  };
  await switchTo3d();
  await page.waitForFunction(
    (id) =>
      document.querySelector(".world3d-district-pilot")?.getAttribute("data-selected-entity-id") ===
      id,
    parcelId,
  );
  await page.waitForFunction(
    () =>
      Number(
        document
          .querySelector("[data-testid='world3d-district-metrics']")
          ?.textContent?.match(/(\d+) mallas/)?.[1],
      ) > 0,
  );
  await page.waitForFunction(
    () =>
      Number(
        document
          .querySelector("[data-testid='world3d-district-metrics']")
          ?.textContent?.match(/(\d+) draw calls/)?.[1],
      ) > 0,
    null,
    { timeout: 10_000 },
  );
  const world3dMetrics = await page.getByTestId("world3d-district-metrics").innerText();
  const memoryWorld3d = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
  const webglRenderer = await page.evaluate(() => {
    const canvas = document.querySelector("[data-testid='world3d-district-canvas'] canvas");
    const gl = canvas?.getContext("webgl2") ?? canvas?.getContext("webgl");
    if (!gl) return { renderer: "unavailable", unmaskedRenderer: "unavailable" };
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      renderer: gl.getParameter(gl.RENDERER),
      unmaskedRenderer: debugInfo
        ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
        : "unavailable",
    };
  });
  const performanceWorld3d = await sampleFrameTimes(page, 4000);
  if ((await page.locator(".map-canvas canvas").count()) !== 0)
    throw new Error("El canvas 2.5D siguió montado mientras World3D estaba activo");
  await page.screenshot({ path: resolve(evidenceRoot, "world3d-district.png"), fullPage: false });

  await page.keyboard.press("Escape");
  await page.waitForFunction(() => window.__landlordUiTest.selectedTarget() === null);
  await click3dCell(page, cell);
  await page.waitForFunction(
    (id) => window.__landlordUiTest.selectedTarget()?.parcelId === id,
    parcelId,
    { timeout: 10_000 },
  );
  const buildingCell = await page.evaluate(() => window.__landlordUiTest.firstBuildingCell());
  if (!buildingCell)
    throw new Error("El barrio piloto no publicó ningún edificio para seleccionar");
  await page.keyboard.press("Escape");
  await click3dCell(page, buildingCell);
  await page.waitForFunction(
    () => window.__landlordUiTest.selectedTarget()?.kind === "building",
    null,
    { timeout: 10_000 },
  );
  const selectedBuilding = await page.evaluate(() => window.__landlordUiTest.selectedTarget());
  const buildingId = selectedBuilding.buildingId;
  if (
    (await page.locator(".world3d-district-pilot").getAttribute("data-selected-entity-id")) !==
    selectedBuilding.buildingId
  )
    throw new Error("World3D no conservó la identidad del edificio seleccionado");
  await page.keyboard.press("Escape");
  await click3dCell(page, cell);
  await page.waitForFunction(
    (id) => window.__landlordUiTest.selectedTarget()?.parcelId === id,
    parcelId,
    buildingId,
    { timeout: 10_000 },
  );
  const buy = page.getByRole("button", { name: "Comprar parcela" });
  if (!(await buy.count()) || !(await buy.isEnabled()))
    throw new Error("El HUD compartido no ofrece la compra de la parcela seleccionada en World3D");
  await buy.click();
  await page.waitForFunction((before) => window.__landlordUiTest.cash() < before, initialCash, {
    timeout: 15_000,
  });
  const purchasedCash = await page.evaluate(() => window.__landlordUiTest.cash());

  const button25d = page.getByRole("button", { name: "2.5D" });
  let start = Date.now();
  await button25d.click();
  await page.locator(".map-canvas canvas").waitFor({ timeout: 15_000 });
  switchTimesMs.push(Date.now() - start);
  if ((await page.locator("[data-testid='world3d-district-canvas'] canvas").count()) !== 0)
    throw new Error("El canvas World3D siguió montado al volver a 2.5D");
  await page.waitForFunction(
    (id) => window.__landlordUiTest.selectedTarget()?.parcelId === id,
    parcelId,
  );

  memoryCycleSamples.push({
    cycle: 0,
    usedJsHeapBytes: await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null),
  });
  for (let cycle = 0; cycle < lifecycleCycles; cycle += 1) {
    await switchTo3d();
    try {
      await page.waitForFunction(
        (id) =>
          document
            .querySelector(".world3d-district-pilot")
            ?.getAttribute("data-selected-entity-id") === id,
        parcelId,
        { timeout: 10_000 },
      );
    } catch (error) {
      selectionDiagnostics = await page.evaluate(
        ({ expectedId, cycleNumber }) => ({
          cycle: cycleNumber,
          expectedId,
          projectedId: document
            .querySelector(".world3d-district-pilot")
            ?.getAttribute("data-selected-entity-id"),
          selectedTarget: window.__landlordUiTest.selectedTarget(),
          view3dPressed: document
            .querySelector("button[aria-label='3D experimental']")
            ?.getAttribute("aria-pressed"),
          canvasPresent: Boolean(
            document.querySelector("[data-testid='world3d-district-canvas'] canvas"),
          ),
          world3dReady: window.__landlordWorld3DTest?.ready() ?? false,
          world3dMetrics:
            document.querySelector("[data-testid='world3d-district-metrics']")?.textContent ?? null,
        }),
        { expectedId: parcelId, cycleNumber: cycle + 1 },
      );
      await page.screenshot({
        path: resolve(evidenceRoot, `selection-timeout-cycle-${cycle + 1}.png`),
        fullPage: false,
      });
      throw new Error(
        `La selección no llegó a World3D en el ciclo ${cycle + 1}: ${JSON.stringify(selectionDiagnostics)}`,
        { cause: error },
      );
    }
    await recordTransition(page, "before-2.5d", cycle + 1);
    start = Date.now();
    await button25d.click();
    await page.locator(".map-canvas canvas").waitFor({ timeout: 15_000 });
    switchTimesMs.push(Date.now() - start);
    await recordTransition(page, "after-2.5d-canvas", cycle + 1);
    if ((cycle + 1) % 10 === 0 || cycle + 1 === lifecycleCycles)
      memoryCycleSamples.push({
        cycle: cycle + 1,
        usedJsHeapBytes: await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null),
      });
  }
  const memoryAfterCycles = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
  await page.getByRole("button", { name: "Pausar simulación" }).click();
  await page.getByRole("button", { name: "Continuar simulación" }).waitFor();
  const pausedTick = await page.evaluate(() => window.__landlordUiTest.tick());
  await page.waitForTimeout(1000);
  const stableTick = await page.evaluate(() => window.__landlordUiTest.tick());
  if (stableTick !== pausedTick)
    throw new Error(`El reloj avanzó en pausa: ${pausedTick} → ${stableTick}`);
  const memoryAfterForcedGc = await page.evaluate(() => {
    window.gc?.();
    return performance.memory?.usedJSHeapSize ?? null;
  });
  const pausedProjection = await page.evaluate(() => window.__landlordUiTest.projectionJson());
  const pausedCamera25d = await page.evaluate(() => window.__landlordCameraTest.getCamera());
  const pausedDistrict = await page.locator(".city-minimap-current").innerText();
  await page.screenshot({
    path: resolve(evidenceRoot, "paused-pair-2-5d.png"),
    fullPage: false,
  });
  await page.waitForTimeout(10_000);
  const memoryAfterIdle = await page.evaluate(() => performance.memory?.usedJSHeapSize ?? null);
  await switchTo3d();
  await page.screenshot({
    path: resolve(evidenceRoot, "paused-pair-world3d.png"),
    fullPage: false,
  });
  await page.waitForTimeout(1000);
  if ((await page.evaluate(() => window.__landlordUiTest.tick())) !== stableTick)
    throw new Error("El reloj cambió al activar World3D mientras la partida estaba pausada");
  if ((await page.evaluate(() => window.__landlordUiTest.projectionJson())) !== pausedProjection)
    throw new Error("La proyección cambió al activar World3D durante la pausa");
  await button25d.click();
  await page.locator(".map-canvas canvas").waitFor({ timeout: 15_000 });
  if ((await page.evaluate(() => window.__landlordUiTest.tick())) !== stableTick)
    throw new Error("El reloj cambió al volver a 2.5D mientras la partida estaba pausada");
  if ((await page.evaluate(() => window.__landlordUiTest.projectionJson())) !== pausedProjection)
    throw new Error("La proyección cambió al volver a 2.5D durante la pausa");
  await view3d.click();
  await page.locator("[data-testid='world3d-district-canvas'] canvas").waitFor({ timeout: 15_000 });
  await page.getByRole("button", { name: "Continuar simulación" }).click();
  await page.waitForFunction((tick) => window.__landlordUiTest.tick() > tick, pausedTick, {
    timeout: 10_000,
  });

  const cashAtSave = await page.evaluate(() => window.__landlordUiTest.cash());
  await page.getByRole("button", { name: "Guardar local" }).click();
  await page.getByText("Partida guardada en este navegador").waitFor({ timeout: 20_000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page
    .locator(".start-save-row")
    .filter({ hasText: "Guardado manual" })
    .getByRole("button", { name: "Continuar" })
    .click({ timeout: 30_000 });
  await page.locator(".game-shell").waitFor({ timeout: 30_000 });
  await page.getByRole("button", { name: "2.5D" }).waitFor();
  if ((await page.getByRole("button", { name: "2.5D" }).getAttribute("aria-pressed")) !== "true")
    throw new Error("La partida restaurada no inició en la vista 2.5D predeterminada");
  await page.waitForFunction((cash) => window.__landlordUiTest?.cash() === cash, cashAtSave, {
    timeout: 20_000,
  });
  await page.getByRole("button", { name: "3D experimental" }).click();
  await page.locator("[data-testid='world3d-district-canvas'] canvas").waitFor({ timeout: 15_000 });

  const blockedContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await blockedContext.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function getContextBlocked(kind, ...args) {
      if (kind === "webgl" || kind === "webgl2" || kind === "experimental-webgl") return null;
      return getContext.call(this, kind, ...args);
    };
  });
  const fallbackPage = await blockedContext.newPage();
  fallbackPage.on("pageerror", (error) => pageErrors.push(error.message));
  fallbackPage.on("requestfailed", (request) => failedRequests.push(request.url()));
  await openGame(fallbackPage);
  startupConnectionFailures += failedRequests.length;
  failedRequests.length = 0;
  const fallbackToggle = fallbackPage.getByRole("button", { name: "3D experimental" });
  await fallbackToggle.click();
  await fallbackPage.getByText(/World3D no está disponible/).waitFor({ timeout: 10_000 });
  await fallbackPage.locator(".map-canvas canvas").waitFor({ timeout: 10_000 });
  await blockedContext.close();

  if (pageErrors.length || failedRequests.length)
    throw new Error(
      `Errores browser=${pageErrors.length}, solicitudes fallidas=${failedRequests.length}`,
    );

  const report = {
    status: "PASS",
    startedAt,
    parcelId,
    buildingId,
    lifecycleCycles,
    initialCash,
    purchasedCash,
    cashAtSave,
    pausedTick,
    stableTick,
    pausedProjectionStableAcrossViews: true,
    pausedPair: {
      seed: 1,
      cityProfileId: "ciudad_del_umbral_barrio_v1",
      district: pausedDistrict,
      tick: stableTick,
      camera25d: pausedCamera25d,
      selectedParcelId: parcelId,
      projectionSha256: createHash("sha256").update(pausedProjection).digest("hex"),
      images: ["paused-pair-2-5d.png", "paused-pair-world3d.png"],
    },
    world3dMetrics,
    webglRenderer,
    browserMode: headful ? "headed" : "headless",
    performance25d,
    performanceWorld3d,
    memory25dBytes: memory25d,
    memoryWorld3dBytes: memoryWorld3d,
    memoryAfterCyclesBytes: memoryAfterCycles,
    memoryAfterForcedGcBytes: memoryAfterForcedGc,
    memoryAfterIdleBytes: memoryAfterIdle,
    memoryCycleSamples,
    switchTimesMs,
    pageErrors,
    failedRequests,
    startupConnectionFailures,
    selectionDiagnostics,
    transitionSamples,
    screenshot: "world3d-district.png",
  };
  const reportPath = resolve(evidenceRoot, "world3d-district-smoke.json");
  const reportText = `${JSON.stringify(report, null, 2)}\n`;
  writeFileSync(reportPath, reportText);
  console.log(
    JSON.stringify({
      ...report,
      reportPath,
      reportSha256: createHash("sha256").update(reportText).digest("hex"),
    }),
  );
} catch (error) {
  const report = {
    status: "FAIL",
    error: error instanceof Error ? (error.stack ?? error.message) : String(error),
    pageErrors,
    failedRequests,
    switchTimesMs,
    selectionDiagnostics,
    transitionSamples,
  };
  writeFileSync(
    resolve(evidenceRoot, "world3d-district-smoke-failure.json"),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  throw error;
} finally {
  await browser.close();
  if (server) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill("SIGTERM");
    }
  }
}
