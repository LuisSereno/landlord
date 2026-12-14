/* global setTimeout, window */

/**
 * V16.1D · ejercicio de traslado multidistrito sobre el juego real, React, Worker y persistencia.
 * Las sondas cameraTest se usan sólo para localizar celdas y leer proyecciones; toda compra,
 * traslado, construcción, asignación, guardado y carga se hace desde controles de la UI.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4236;
const externalServerUrl = process.env.V16_TRANSFER_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}/`;
const evidenceRoot = resolve("artifacts/qa-playtest/wp4-15-v16/01d-transfer-e2e");
const reportPath = resolve(evidenceRoot, "playtest.json");
mkdirSync(evidenceRoot, { recursive: true });
const report = {
  head: "",
  startedAt: new Date().toISOString(),
  scenario: { seed: 7, city: "ciudad_del_umbral_v1", initialCash: 100_000 },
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

async function step(name) {
  report.steps.push({ name, tick: await readTick().catch(() => null), at: new Date().toISOString() });
  await page.screenshot({
    path: resolve(evidenceRoot, `${String(report.steps.length).padStart(2, "0")}.jpg`),
    type: "jpeg",
    quality: 76,
    fullPage: false,
  });
  persist();
  console.log(`V16.1D ${String(report.steps.length).padStart(2, "0")} · ${name}`);
}

async function projection() {
  const raw = await page.evaluate(() => window.__landlordUiTest?.projectionJson() ?? null);
  if (!raw) fail("proyección", "no hay proyección vigente en el juego");
  return JSON.parse(raw);
}

async function readTick() {
  const value = await page.evaluate(() => window.__landlordUiTest?.tick() ?? null);
  if (value === null) fail("tick", "la sonda de proyección no está disponible");
  return value;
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
  fail("servidor", "no se pudo abrir la aplicación construida");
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
  await page.getByRole("button", { name: /^Ciudad.*9 barrios/ }).click();
  await page.locator("#start-seed").fill("7");
  await page.locator("#start-cash").fill("100000");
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
  await page
    .waitForFunction(
      (target) => {
        const selected = window.__landlordCameraTest.getSelectedCell();
        return selected?.x === target.x && selected?.y === target.y;
      },
      cell,
      { timeout: 3000 },
    )
    .catch(() => {});
}

async function selectDistrict(districtName) {
  await page.locator(".hud-district").click();
  const tile = page
    .locator('[aria-label="Distritos"] [role="gridcell"]')
    .filter({ hasText: districtName })
    .first();
  await tile.waitFor({ timeout: 15000 });
  await tile.click();
  await page.locator(".hud-district").filter({ hasText: districtName }).first().waitFor({
    timeout: 15000,
  });
  await page.getByRole("button", { name: "Cerrar panel" }).click();
}

async function setSpeed(target) {
  const button = page.locator(".speed-button");
  const order = [1, 2, 4, 8, 16];
  for (let i = 0; i < order.length && Number((await button.getAttribute("aria-label"))?.match(/(\d+)×/)?.[1]) !== target; i += 1) {
    await button.click();
  }
  await page.getByRole("button", { name: new RegExp(`Velocidad solicitada ${target}×`) }).waitFor();
}

async function pause() {
  const stop = page.getByRole("button", { name: "Pausar simulación" });
  if (await stop.count()) await stop.click();
  await page.getByRole("button", { name: "Continuar simulación" }).waitFor({ timeout: 10000 });
  let tick = await readTick();
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await page.waitForTimeout(300);
    const next = await readTick();
    if (next === tick) return tick;
    tick = next;
  }
  return tick;
}

async function resume() {
  const start = page.getByRole("button", { name: "Continuar simulación" });
  if (await start.count()) await start.click();
  await page.getByRole("button", { name: "Pausar simulación" }).waitFor({ timeout: 10000 });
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
}

try {
  report.head = (await (await import("node:child_process")).execSync("git rev-parse HEAD")).toString().trim();
  if (!externalServerUrl) {
    server = spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore" },
    );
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

  let state = await projection();
  if (state.city.districts.length !== 9) fail("inicio", `se proyectan ${state.city.districts.length} distritos`);
  const crew = state.economy.crews.find((entry) => entry.organizationId === "org_00000001");
  if (!crew) fail("plantilla", "la proyección no contiene cuadrilla propia");
  if (!crew.availableForTransfer || crew.transferDestinationIds.length === 0)
    fail("disponibilidad", "no hay destino conectado habilitado al iniciar");
  const origin = state.city.districts.find((entry) => entry.id === crew.districtId);
  const destinationId = crew.transferDestinationIds[0];
  const destination = state.city.districts.find((entry) => entry.id === destinationId);
  if (!origin || !destination) fail("ruta", "la proyección no resuelve origen/destino");
  await step(`ciudad de nueve distritos; cuadrilla visible en ${origin.name}`);

  await page.locator('.hud-nav-button[aria-label="Abrir Cartera"]').click();
  await page.getByRole("complementary", { name: "Cartera" }).waitFor();
  const transferSelect = page.locator('select[aria-label="Distrito de destino para Cuadrilla 1"]');
  await transferSelect.waitFor();
  await transferSelect.selectOption(destinationId);
  await transferSelect.locator("xpath=ancestor::li[1]").getByRole("button", { name: "Trasladar" }).click();
  // The pending/accepted labels may disappear between Playwright polls when the Worker is fast.
  // The projected travel record below is the stable authoritative outcome of this action.
  await page.waitForFunction(
    (target) => {
      const projection = JSON.parse(window.__landlordUiTest.projectionJson());
      return projection.economy.crews.some((entry) => entry.travel?.toDistrictId === target);
    },
    destinationId,
    { timeout: 20000 },
  );
  state = await projection();
  const travelingCrew = state.economy.crews.find((entry) => entry.id === crew.id);
  const travelArrivalTick = travelingCrew?.travel?.arriveAtTick;
  if (!travelArrivalTick) fail("traslado", "el motor no publicó la llegada del viaje");
  await step(`el Worker aceptó traslado hacia ${destination.name}; ETA=${travelArrivalTick}`);

  await saveAndReload();
  state = await projection();
  let restoredCrew = state.economy.crews.find((entry) => entry.id === crew.id);
  if (restoredCrew?.travel?.toDistrictId !== destinationId || restoredCrew.travel.arriveAtTick !== travelArrivalTick)
    fail("snapshot en tránsito", "el destino o la llegada cambiaron tras restaurar");
  await step("save/load conserva la cuadrilla todavía en tránsito y su ETA");

  await setSpeed(16);
  await page.waitForFunction(
    ({ id, destinationId }) => {
      const projection = JSON.parse(window.__landlordUiTest.projectionJson());
      const crew = projection.economy.crews.find((entry) => entry.id === id);
      return crew?.districtId === destinationId && crew.travel === null;
    },
    { id: crew.id, destinationId },
    { timeout: 90000 },
  );
  await pause();
  await step(`llegada al distrito ${destination.name}; agentes siguen siendo una cuadrilla`);

  await page.getByRole("button", { name: "Abrir Cartera" }).click().catch(async () => {
    const button = page.locator('.hud-nav-button[aria-label="Abrir Cartera"]');
    if (await button.count()) await button.click();
  });
  await page.getByRole("complementary", { name: "Cartera" }).waitFor();
  const roster = await page
    .getByRole("list", { name: "Gestión de cuadrillas" })
    .innerText();
  if (!roster.includes(destination.name) || !roster.includes("Disponible para trabajar"))
    fail("gestión en destino", `la ficha no indica disponibilidad local: ${roster}`);
  await page.getByRole("button", { name: "Cerrar panel" }).click();
  await resume();
  await selectDistrict(destination.name);
  state = await projection();
  if (state.observedDistrictId !== destinationId) fail("observar destino", "la vista no cambió de distrito");

  const cell = await page.evaluate(
    () => window.__landlordUiTest?.marketableParcelCellForType("courtyard_home") ?? null,
  );
  if (!cell) fail("parcela destino", `no hay solar residencial marketable en ${destination.name}`);
  const targetParcel = state.economy.parcels.find(
    (parcel) => parcel.cells.some((entry) => entry.x === cell.x && entry.y === cell.y),
  );
  if (!targetParcel) fail("parcela destino", "la celda no se pudo asociar a un solar proyectado");
  await clickCell(cell);
  const buy = page.getByRole("button", { name: "Comprar parcela" });
  await buy.waitFor({ timeout: 15000 });
  await buy.click();
  await page.waitForFunction(
    (parcelId) => {
      const projection = JSON.parse(window.__landlordUiTest.projectionJson());
      return projection.economy.parcels.some(
        (parcel) => parcel.id === parcelId && parcel.ownerOrganizationId === "org_00000001",
      );
    },
    targetParcel.id,
    { timeout: 30000 },
  );
  await step(`compra de parcela residencial con UI en ${destination.name}`);

  const option = page.locator(".construction-option", { hasText: "Patio residencial" }).first();
  await option.waitFor({ timeout: 20000 });
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (await page.getByRole("button", { name: "Elegir ubicación" }).count()) break;
    await option.click();
  }
  const chooseLocation = page.getByRole("button", { name: "Elegir ubicación" });
  await chooseLocation.waitFor({ timeout: 10000 });
  await chooseLocation.click();
  await page.waitForFunction(() => (window.__landlordPlacementTest?.().candidates ?? 0) > 0, null, {
    timeout: 20000,
  });
  await page.getByRole("button", { name: "Confirmar proyecto" }).click();
  await page.waitForFunction(() => (window.__landlordUiTest?.constructionSiteCount() ?? 0) > 0, null, {
    timeout: 20000,
  });
  await page.getByRole("button", { name: /Asignar Cuadrilla \d+/ }).first().click();
  await page.getByText(/Cuadrilla asignada/).first().waitFor({ timeout: 20000 });
  await step("obra legal iniciada y cuadrilla trasladada asignada desde la UI");

  await setSpeed(1);
  await page.waitForFunction(
    () => {
      const site = window.__landlordUiTest?.constructionStatus()?.[0];
      return site != null && site.progress > 0 && site.progress < site.workRequired;
    },
    null,
    { timeout: 30000 },
  );
  const beforeSave = await page.evaluate(() => window.__landlordUiTest.constructionStatus());
  await saveAndReload();
  await pause();
  await selectDistrict(destination.name);
  const afterLoad = await page.evaluate(() => window.__landlordUiTest.constructionStatus());
  report.constructionSaveLoad = { beforeSave, afterLoad };
  persist();
  if (afterLoad.length !== beforeSave.length || afterLoad[0]?.id !== beforeSave[0]?.id)
    fail("snapshot de obra", `cambió la identidad de la obra: ${JSON.stringify({ beforeSave, afterLoad })}`);
  if (
    afterLoad[0]?.workRequired !== beforeSave[0]?.workRequired ||
    afterLoad[0]?.progress < beforeSave[0]?.progress ||
    afterLoad[0]?.progress >= afterLoad[0]?.workRequired ||
    afterLoad[0]?.assignedCrewCount !== 1
  )
    fail("snapshot de obra", `la continuidad de progreso o cuadrilla no cuadra: ${JSON.stringify({ beforeSave, afterLoad })}`);
  state = await projection();
  restoredCrew = state.economy.crews.find((entry) => entry.id === crew.id);
  if (restoredCrew?.districtId !== destinationId || restoredCrew.assignedWorkOrderId !== afterLoad[0]?.id)
    fail("snapshot de cuadrilla", "el distrito o la asignación cambiaron tras restaurar");
  if (report.pageErrors.length > 0) fail("consola", report.pageErrors.join("; "));
  await step(`save/load conserva distrito ${destination.name}, asignación y progreso ${afterLoad[0]?.progress}`);
  report.status = "PASS";
  report.finishedAt = new Date().toISOString();
  persist();
} catch (error) {
  report.status = "FAIL";
  report.failure = error instanceof Error ? error.message : String(error);
  report.finishedAt = new Date().toISOString();
  persist();
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  if (server) server.kill();
}
