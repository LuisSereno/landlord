/* global setTimeout, window */

/** WP4.15-V16.2C · producción, pausa de ciclo y persistencia desde la UI real. */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn, execSync } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4239;
const externalServerUrl = process.env.V16_PRODUCTION_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}/`;
const evidenceRoot = resolve("artifacts/qa-playtest/wp4-15-v16/02c-production");
const reportPath = resolve(evidenceRoot, "production-e2e.json");
mkdirSync(evidenceRoot, { recursive: true });
const report = {
  head: execSync("git rev-parse HEAD").toString().trim(),
  startedAt: new Date().toISOString(),
  scenario: { seed: 7, city: "ciudad_del_umbral_barrio_v1", initialCash: 30_000 },
  status: "RUNNING",
  steps: [],
  pageErrors: [],
  failure: null,
};
let server = null;
let browser = null;
let page = null;

function persist() {
  report.updatedAt = new Date().toISOString();
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}

function fail(step, detail) {
  throw new Error(`${step}: ${detail}`);
}

async function state() {
  const raw = await page.evaluate(() => window.__landlordUiTest?.projectionJson() ?? null);
  if (!raw) fail("proyección", "no hay proyección vigente");
  return JSON.parse(raw);
}

async function step(name) {
  const current = await state();
  report.steps.push({ name, tick: current.tick, at: new Date().toISOString() });
  await page.screenshot({
    path: resolve(evidenceRoot, `${String(report.steps.length).padStart(2, "0")}.jpg`),
    type: "jpeg",
    quality: 76,
  });
  persist();
  console.log(`V16.2C ${String(report.steps.length).padStart(2, "0")} · ${name}`);
}

async function waitForServer() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 1000 });
      return;
    } catch {
      await new Promise((resolveWait) => setTimeout(resolveWait, 100));
    }
  }
  fail("servidor", "la aplicación no arrancó");
}

async function startFreshCity() {
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    () =>
      new Promise((resolveDelete) => {
        const request = indexedDB.deleteDatabase("landlord-gate1");
        request.onsuccess = () => resolveDelete();
        request.onerror = () => resolveDelete();
        request.onblocked = () => resolveDelete();
      }),
  );
  await page.goto(`${baseUrl}?cameraTest=1`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /Exprés.*1 barrio/ }).click();
  await page.locator("#start-seed").fill("7");
  await page.locator("#start-cash").fill("30000");
  await page.getByRole("button", { name: "Iniciar partida" }).click();
  await page.locator(".game-shell").waitFor({ timeout: 30000 });
  await page.locator(".map-canvas canvas").first().waitFor({ timeout: 30000 });
  await page.waitForFunction(() => window.__landlordUiTest?.projectionJson?.() != null, null, {
    timeout: 30000,
  });
}

async function clickCell(cell) {
  await page.evaluate((target) => window.__landlordCameraTest.centerOnCell(target), cell);
  const point = await page.evaluate(
    (target) => window.__landlordCameraTest.getCellScreenPoint(target),
    cell,
  );
  const metrics = await page.locator(".map-canvas canvas").first().evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    return {
      x: bounds.x,
      y: bounds.y,
      scaleX: bounds.width / element.width,
      scaleY: bounds.height / element.height,
    };
  });
  await page.mouse.click(metrics.x + point.x * metrics.scaleX, metrics.y + point.y * metrics.scaleY);
  await page.waitForFunction(
    (target) => {
      const selected = window.__landlordCameraTest.getSelectedCell();
      return selected?.x === target.x && selected?.y === target.y;
    },
    cell,
    { timeout: 3000 },
  );
}

async function clickBuilding(buildingId) {
  const building = (await state()).economy.buildings.find((entry) => entry.id === buildingId);
  if (!building) fail("selección", `no se proyecta ${buildingId}`);
  await page.evaluate((cell) => window.__landlordCameraTest.centerOnCell(cell), building.footprintCells[0]);
  const beforeRenderTick = (await state()).tick;
  await resume();
  await page.waitForFunction(
    ({ id, tick }) =>
      JSON.parse(window.__landlordUiTest.projectionJson()).tick > tick &&
      window.__landlordCameraTest.getEntityScreenPoint(id) != null,
    { id: buildingId, tick: beforeRenderTick },
    { timeout: 20000 },
  );
  await pause();
  const point = await page.evaluate((id) => window.__landlordCameraTest.getEntityScreenPoint(id), buildingId);
  if (!point) fail("selección", `no existe punto de picking para ${buildingId}`);
  const canvas = await page.locator(".map-canvas canvas").first().boundingBox();
  if (!canvas) fail("selección", "no se encontró el canvas");
  await page.mouse.click(canvas.x + point.x, canvas.y + point.y);
  await page.locator('nav[aria-label="Secciones del edificio"]').waitFor({ timeout: 15000 });
}

async function pause() {
  const pauseButton = page.getByRole("button", { name: "Pausar simulación" });
  if (await pauseButton.count()) await pauseButton.click();
  await page.getByRole("button", { name: "Continuar simulación" }).waitFor({ timeout: 10000 });
  await page.waitForTimeout(500);
}

async function resume() {
  const resumeButton = page.getByRole("button", { name: "Continuar simulación" });
  if (await resumeButton.count()) await resumeButton.click();
  await page.getByRole("button", { name: "Pausar simulación" }).waitFor({ timeout: 10000 });
}

async function setSpeed(target) {
  const button = page.locator(".speed-button");
  for (let count = 0; count < 5; count += 1) {
    const current = Number((await button.getAttribute("aria-label"))?.match(/(\d+)×/)?.[1]);
    if (current === target) return;
    await button.click();
  }
  await page.getByRole("button", { name: new RegExp(`Velocidad solicitada ${target}×`) }).waitFor();
}

async function saveAndReload() {
  await pause();
  await page.getByRole("button", { name: "Guardar local" }).click();
  await page.getByText("Partida guardada en este navegador").waitFor({ timeout: 15000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page
    .locator(".start-save-row")
    .filter({ hasText: "Guardado manual" })
    .getByRole("button", { name: "Continuar" })
    .click({ timeout: 30000 });
  await page.locator(".game-shell").waitFor({ timeout: 30000 });
  await page.waitForFunction(() => window.__landlordUiTest?.projectionJson?.() != null, null, {
    timeout: 30000,
  });
  await pause();
}

async function buildCementPlant() {
  const siteIds = await page.evaluate(
    () => window.__landlordUiTest?.purchasableSiteForType("cement_plant") ?? null,
  );
  if (!siteIds || siteIds.length !== 2) fail("solar", "no hay par industrial legal para la planta");
  const bought = [];
  for (const id of siteIds) {
    const cell = await page.evaluate((parcelId) => window.__landlordUiTest.parcelCellById(parcelId), id);
    await clickCell(cell);
    const buy = page.getByRole("button", { name: /Comprar parcela|Comprar para ampliar/ }).first();
    await buy.waitFor({ timeout: 10000 });
    if (!(await buy.isEnabled())) fail("solar", `no se puede comprar ${id}`);
    await buy.click();
    await page.waitForFunction(
      (parcelId) =>
        JSON.parse(window.__landlordUiTest.projectionJson()).economy.parcels.some(
          (parcel) => parcel.id === parcelId && parcel.ownerOrganizationId === "org_00000001",
        ),
      id,
      { timeout: 20000 },
    );
    bought.push(id);
  }
  const anchor = await page.evaluate(
    (parcelId) => window.__landlordUiTest.parcelCellById(parcelId),
    bought[0],
  );

  await page.getByRole("button", { name: "Abrir Finanzas" }).last().click();
  const finance = page.getByRole("complementary", { name: "Finanzas" });
  await finance.waitFor({ timeout: 20000 });
  const market = finance.locator(".collapsible-section").filter({ hasText: "Mercado de materiales" }).first();
  const marketToggle = market.locator(".collapsible-section-toggle");
  if ((await marketToggle.getAttribute("aria-expanded")) !== "true") await marketToggle.click();
  for (const [resource, label] of [["cement", "cemento"], ["brick", "ladrillo"]]) {
    const before = await page.evaluate((kind) => window.__landlordUiTest.inventory()[kind], resource);
    const purchase = finance
      .locator(".material-market li")
      .filter({ hasText: label })
      .getByRole("button", { name: new RegExp(`Comprar 5 de ${label}`) })
      .first();
    await purchase.waitFor({ timeout: 10000 });
    if (!(await purchase.isEnabled())) fail("materiales", `compra deshabilitada para ${label}`);
    await purchase.click();
    await page.waitForFunction(
      ({ kind, previous }) => window.__landlordUiTest.inventory()[kind] >= previous + 5,
      { kind: resource, previous: before },
      { timeout: 20000 },
    );
  }
  const inventoryAfterPurchase = await page.evaluate(() => window.__landlordUiTest.inventory());
  await page.getByRole("button", { name: "Cerrar panel" }).click();

  await clickCell(anchor);
  const card = page.locator(".build-card", { hasText: "Planta de cemento" }).first();
  await card.waitFor({ timeout: 15000 });
  await card.click();
  await page.getByRole("button", { name: /Añadir 1 solar/ }).click();
  await page.getByText("Proyecto en preparación").waitFor({ timeout: 10000 });
  for (const id of bought.slice(1)) {
    const cell = await page.evaluate((parcelId) => window.__landlordUiTest.parcelCellById(parcelId), id);
    await clickCell(cell);
    await page.getByRole("button", { name: "Añadir este solar" }).click();
  }
  await page.getByText("2/2 parcelas").first().waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Elegir ubicación para 2/ }).click();
  await page.waitForFunction(
    () => (window.__landlordPlacementTest?.() ?? { candidates: 0 }).candidates > 0,
    null,
    { timeout: 30000 },
  );
  const sitesBefore = await page.evaluate(() => window.__landlordUiTest.constructionSiteCount());
  await page.getByRole("button", { name: "Confirmar proyecto" }).click();
  await page.waitForFunction(
    (previous) => window.__landlordUiTest.constructionSiteCount() > previous,
    sitesBefore,
    { timeout: 20000 },
  );
  await page.getByRole("button", { name: /Asignar Cuadrilla \d+/ }).first().click();
  await page.getByText(/Cuadrilla asignada/).first().waitFor({ timeout: 20000 });
  return { parcelIds: bought, inventoryAfterPurchase };
}

try {
  if (!externalServerUrl) {
    server = spawn("pnpm", ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)], { stdio: "ignore" });
  }
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  page = await context.newPage();
  page.on("pageerror", (error) => {
    report.pageErrors.push(error.message);
    persist();
  });
  await waitForServer();
  await startFreshCity();
  const construction = await buildCementPlant();
  await step(`planta de cemento iniciada desde catálogo, parcelas ${construction.parcelIds.join(", ")} y materiales comprados por UI`);
  await setSpeed(16);
  await resume();
  await page.waitForFunction(
    () => JSON.parse(window.__landlordUiTest.projectionJson()).economy.production.some((entry) => entry.output === "cement" && entry.operational),
    null,
    { timeout: 180000 },
  );
  let projection = await state();
  const building = projection.economy.buildings.find((entry) => entry.type === "cement_plant" && entry.ownerOrganizationId === "org_00000001");
  let production = projection.economy.production.find((entry) => entry.buildingId === building?.id);
  if (!building || !production) fail("obra", "planta terminada sin instalación proyectada");
  await clickBuilding(building.id);
  await setSpeed(16);
  await resume();
  report.operationalStart = { buildingId: building.id, tick: projection.tick, production: { ...production }, inventory: projection.economy.inventory };
  await step(`planta operativa; ciclo ${production.cycleProgress}/${production.cycleLength}`);

  const inventoryBeforeCycle = projection.economy.inventory.cement;
  const cashBeforeCycle = projection.economy.cash;
  await page.waitForFunction(
    ({ minimumCement }) =>
      JSON.parse(window.__landlordUiTest.projectionJson()).economy.inventory.cement >= minimumCement,
    { minimumCement: inventoryBeforeCycle + production.nextCycleOutputAmount },
    { timeout: 30000 },
  );
  projection = await state();
  production = projection.economy.production.find((entry) => entry.buildingId === building.id);
  const producedCement = projection.economy.inventory.cement - inventoryBeforeCycle;
  const cycleOperatingCost = cashBeforeCycle - projection.economy.cash;
  if (producedCement !== production?.nextCycleOutputAmount || cycleOperatingCost !== production?.operatingCost)
    fail("primer ciclo", `producción/coste no coincide: ${JSON.stringify({ producedCement, cycleOperatingCost, production })}`);
  report.firstProductionCycle = { tick: projection.tick, producedCement, operatingCost: cycleOperatingCost, operatingCostPerCycle: production.operatingCost, cashBefore: cashBeforeCycle, cashAfter: projection.economy.cash, inventoryBefore: inventoryBeforeCycle, inventoryAfter: projection.economy.inventory.cement };
  await step(`primer ciclo: +${producedCement} cemento y coste ${cycleOperatingCost} u.`);

  await page.waitForFunction(
    (id) => JSON.parse(window.__landlordUiTest.projectionJson()).economy.production.find((entry) => entry.buildingId === id)?.cycleProgress > 0,
    building.id,
    { timeout: 30000 },
  );
  await pause();
  projection = await state();
  production = projection.economy.production.find((entry) => entry.buildingId === building.id);
  const summaryTab = page.locator('nav[aria-label="Secciones del edificio"]').getByRole("button", { name: "Resumen" });
  await summaryTab.click();
  await page.getByRole("button", { name: "Detener producción" }).click();
  await resume();
  await page.waitForFunction(
    (id) => JSON.parse(window.__landlordUiTest.projectionJson()).economy.production.find((entry) => entry.buildingId === id)?.paused === true,
    building.id,
    { timeout: 15000 },
  );
  await pause();
  projection = await state();
  production = projection.economy.production.find((entry) => entry.buildingId === building.id);
  const pausedState = { tick: projection.tick, cash: projection.economy.cash, inventory: projection.economy.inventory, production: { ...production } };
  await setSpeed(16);
  await resume();
  await page.waitForFunction((tick) => JSON.parse(window.__landlordUiTest.projectionJson()).tick >= tick + 120, pausedState.tick, { timeout: 20000 });
  await pause();
  projection = await state();
  production = projection.economy.production.find((entry) => entry.buildingId === building.id);
  if (!production?.paused || production.cycleProgress !== pausedState.production.cycleProgress || projection.economy.inventory.cement !== pausedState.inventory.cement || projection.economy.cash !== pausedState.cash)
    fail("pausa productiva", `cambió el ciclo, inventario o caja: ${JSON.stringify({ pausedState, after: { tick: projection.tick, cash: projection.economy.cash, inventory: projection.economy.inventory, production } })}`);
  report.productionPause = { before: pausedState, after: { tick: projection.tick, cash: projection.economy.cash, inventory: projection.economy.inventory, production: { ...production } } };
  await step(`producción detenida durante 120 ticks: ciclo, inventario y caja estables`);
  await saveAndReload();
  projection = await state();
  production = projection.economy.production.find((entry) => entry.buildingId === building.id);
  if (!production?.paused || production.cycleProgress !== pausedState.production.cycleProgress || projection.economy.inventory.cement !== pausedState.inventory.cement)
    fail("snapshot producción pausada", "no se conservó el estado detenido y el inventario");
  await step("save/load conserva producción pausada, ciclo e inventario");

  await clickBuilding(building.id);
  await page.locator('nav[aria-label="Secciones del edificio"]').getByRole("button", { name: "Resumen" }).click();
  await page.getByRole("button", { name: "Reanudar producción" }).click();
  await resume();
  await page.waitForFunction(
    (id) => JSON.parse(window.__landlordUiTest.projectionJson()).economy.production.find((entry) => entry.buildingId === id)?.paused === false,
    building.id,
    { timeout: 15000 },
  );
  await page.waitForFunction(
    ({ id, progress }) => JSON.parse(window.__landlordUiTest.projectionJson()).economy.production.find((entry) => entry.buildingId === id)?.cycleProgress > progress,
    { id: building.id, progress: pausedState.production.cycleProgress },
    { timeout: 30000 },
  );
  await pause();
  projection = await state();
  production = projection.economy.production.find((entry) => entry.buildingId === building.id);
  report.productionResume = { tick: projection.tick, beforeProgress: pausedState.production.cycleProgress, after: { ...production }, inventory: projection.economy.inventory, cash: projection.economy.cash };
  await step(`producción reanudada; ciclo continúa ${pausedState.production.cycleProgress}→${production.cycleProgress}`);
  await saveAndReload();
  projection = await state();
  production = projection.economy.production.find((entry) => entry.buildingId === building.id);
  if (
    !production ||
    production.paused ||
    production.cycleProgress < report.productionResume.after.cycleProgress ||
    production.cycleProgress >= production.cycleLength
  )
    fail("snapshot producción activa", `no se conservó estado activo/ciclo: ${JSON.stringify(production)}`);
  await step("save/load conserva instalación activa y progreso de ciclo");

  const downloadWait = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar JSON" }).click();
  const download = await downloadWait;
  const snapshotPath = resolve(evidenceRoot, "production-snapshot-v3.json");
  await download.saveAs(snapshotPath);
  report.export = { suggestedFilename: download.suggestedFilename(), file: snapshotPath, bytes: (await import("node:fs")).statSync(snapshotPath).size, tick: projection.tick, buildingId: building.id, production: { ...production }, inventory: projection.economy.inventory, cash: projection.economy.cash };
  if (report.pageErrors.length > 0) fail("consola", report.pageErrors.join("; "));
  await step("SnapshotV3 exportado desde la acción pública");
  report.status = "PASS";
  report.finishedAt = new Date().toISOString();
  persist();
} catch (error) {
  report.status = "FAIL";
  report.failure = error instanceof Error ? error.message : String(error);
  if (page) {
    try {
      const current = await state();
      report.failureEvidence = { tick: current.tick, cash: current.economy.cash, inventory: current.economy.inventory, production: current.economy.production, pageText: (await page.locator("body").innerText()).slice(-4000) };
      await page.screenshot({ path: resolve(evidenceRoot, "failure.jpg"), type: "jpeg", quality: 76 });
    } catch (evidenceError) {
      report.failureEvidenceError = evidenceError instanceof Error ? evidenceError.message : String(evidenceError);
    }
  }
  report.finishedAt = new Date().toISOString();
  persist();
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server) server.kill();
}
