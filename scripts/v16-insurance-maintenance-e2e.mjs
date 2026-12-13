/* global setTimeout, window */

/** V16.2B · seguro recurrente y reparación sobre edificio real desde la UI. */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn, execSync } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4238;
const externalServerUrl = process.env.V16_INSURANCE_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}/`;
const evidenceRoot = resolve("artifacts/qa-playtest/wp4-15-v16/02b-insurance-maintenance");
const reportPath = resolve(evidenceRoot, "insurance-maintenance-e2e.json");
mkdirSync(evidenceRoot, { recursive: true });
const report = {
  head: execSync("git rev-parse HEAD").toString().trim(),
  startedAt: new Date().toISOString(),
  scenario: { seed: 7, city: "ciudad_del_umbral_barrio_v1", initialCash: 12_000 },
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
  console.log(`V16.2B ${String(report.steps.length).padStart(2, "0")} · ${name}`);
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
  await page.locator("#start-cash").fill("12000");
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
  const point = await page.evaluate(
    (id) => window.__landlordCameraTest.getEntityScreenPoint(id),
    buildingId,
  );
  if (!point) fail("selección", `no existe punto de picking para ${buildingId}`);
  const canvas = await page.locator(".map-canvas canvas").first().boundingBox();
  if (!canvas) fail("selección", "no se encontró el canvas");
  await page.mouse.click(canvas.x + point.x, canvas.y + point.y);
  await page.locator('nav[aria-label="Secciones del edificio"]').waitFor({ timeout: 15000 });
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

try {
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

  let projection = await state();
  const parcelCandidates = projection.economy.parcels
    .filter(
      (parcel) =>
        parcel.disposition === "marketable" &&
        !parcel.ownerOrganizationId &&
        parcel.permittedBuildingTypes.includes("courtyard_home"),
    )
    .sort((left, right) => left.marketValue - right.marketValue);
  const parcel = parcelCandidates[0];
  if (!parcel) fail("parcela", "no hay solar residencial marketable en la ciudad inicial");
  await clickCell(parcel.cell);
  const buyParcel = page.getByRole("button", { name: "Comprar parcela" });
  await buyParcel.waitFor({ timeout: 15000 });
  if (!(await buyParcel.isEnabled())) fail("parcela", "el solar residencial no se puede comprar");
  await buyParcel.click();
  await page.waitForFunction(
    (id) =>
      JSON.parse(window.__landlordUiTest.projectionJson()).economy.parcels.some(
        (entry) => entry.id === id && entry.ownerOrganizationId === "org_00000001",
      ),
    parcel.id,
    { timeout: 20000 },
  );

  // La póliza se contrata cuando exista el activo; el mantenimiento diferido produce desgaste
  // normal en el primer cierre, sin provocar fuego ni alterar entidades desde las sondas.
  await page.locator('.hud-nav-button[aria-label="Abrir Cartera"]').click();
  const portfolio = page.getByRole("complementary", { name: "Cartera" });
  await portfolio.waitFor();
  const maintenanceHeading = page.getByRole("heading", { name: /Mantenimiento y automatización/ });
  const maintenanceSection = maintenanceHeading.locator("xpath=../..");
  const maintenanceToggle = maintenanceSection.locator(".collapsible-section-toggle");
  if ((await maintenanceToggle.getAttribute("aria-expanded")) !== "true") await maintenanceToggle.click();
  await portfolio.getByRole("button", { name: "Cambiar a diferida" }).click();
  await page.waitForFunction(
    () => JSON.parse(window.__landlordUiTest.projectionJson()).economy.maintenance.policy === "deferred",
    null,
    { timeout: 15000 },
  );
  await page.getByRole("button", { name: "Cerrar panel" }).click();
  await step(`solar residencial adquirido por ${parcel.marketValue} u.; política de mantenimiento diferida por UI`);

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
  await setSpeed(16);
  await resume();
  await page.waitForFunction(
    () =>
      JSON.parse(window.__landlordUiTest.projectionJson()).economy.buildings.some(
        (entry) => entry.ownerOrganizationId === "org_00000001" && entry.type === "courtyard_home",
      ),
    null,
    { timeout: 120000 },
  );
  projection = await state();
  const building = projection.economy.buildings.find(
    (entry) => entry.ownerOrganizationId === "org_00000001" && entry.type === "courtyard_home",
  );
  if (!building || building.state !== "operational")
    fail("obra", `la vivienda no llegó a estado operativo: ${JSON.stringify(building)}`);
  await pause();
  await clickBuilding(building.id);
  await page.locator('nav[aria-label="Secciones del edificio"]').getByRole("button", { name: "Seguro" }).click();
  const insuranceOffers = projection.economy.insurance.offers.filter(
    (offer) => offer.buildingId === building.id,
  );
  const basicOffer = insuranceOffers.find((offer) => offer.coverage === "fire_basic");
  if (!basicOffer) fail("seguro", "el motor no publicó la cobertura básica del edificio");
  const cashBeforeInsurance = projection.economy.cash;
  await page.getByRole("button", { name: /Cobertura básica/ }).click();
  await resume();
  await page.waitForFunction(
    (id) =>
      JSON.parse(window.__landlordUiTest.projectionJson()).economy.insurance.contracts.some(
        (entry) => entry.buildingId === id && entry.status === "active",
      ),
    building.id,
    { timeout: 15000 },
  );
  projection = await state();
  await pause();
  let contract = projection.economy.insurance.contracts.find((entry) => entry.buildingId === building.id);
  if (!contract || contract.premium !== basicOffer.premium || cashBeforeInsurance - projection.economy.cash !== contract.premium)
    fail("prima inicial", `el coste no coincide con la oferta: ${JSON.stringify({ basicOffer, contract, cashBeforeInsurance, cashAfter: projection.economy.cash })}`);
  report.insurancePurchase = {
    buildingId: building.id,
    coverage: contract.coverage,
    premium: contract.premium,
    coverageLimit: contract.coverageLimit,
    paidInitially: contract.totalPremiumPaid,
    nextPremiumTick: contract.nextPremiumTick,
    cashBefore: cashBeforeInsurance,
    cashAfter: projection.economy.cash,
  };
  await step(`cobertura básica activa; prima inicial ${contract.premium} u. y límite ${contract.coverageLimit} u.`);

  const wearDueAt = projection.economy.maintenance.nextSettlementTick;
  const premiumDueAt = contract.nextPremiumTick;
  if (wearDueAt !== premiumDueAt)
    fail("calendarios", `mantenimiento y prima difieren: ${wearDueAt} / ${premiumDueAt}`);
  await setSpeed(16);
  await resume();
  await page.waitForFunction(
    ({ buildingId, dueAt, initialPremium }) => {
      const current = JSON.parse(window.__landlordUiTest.projectionJson());
      const building = current.economy.buildings.find((entry) => entry.id === buildingId);
      const contract = current.economy.insurance.contracts.find((entry) => entry.buildingId === buildingId);
      return (
        current.tick >= dueAt &&
        building?.condition < 100 &&
        current.economy.maintenance.backlog > 0 &&
        contract?.status === "active" &&
        contract.totalPremiumPaid > initialPremium &&
        contract.nextPremiumTick > dueAt
      );
    },
    { buildingId: building.id, dueAt: premiumDueAt, initialPremium: basicOffer.premium },
    { timeout: 240000 },
  );
  await pause();
  projection = await state();
  const wornBuilding = projection.economy.buildings.find((entry) => entry.id === building.id);
  if (!wornBuilding) fail("desgaste", `no existe ${building.id} tras el cierre`);
  contract = projection.economy.insurance.contracts.find((entry) => entry.buildingId === building.id);
  if (
    contract?.totalPremiumPaid <= basicOffer.premium ||
    contract.nextPremiumTick <= premiumDueAt
  )
    fail("prima recurrente", `no se liquidó al cierre: ${JSON.stringify(contract)}`);
  if (wornBuilding.condition >= 100 || projection.economy.maintenance.backlog <= 0)
    fail("desgaste", `el cierre no publicó condición degradada y atraso: ${JSON.stringify({ wornBuilding, maintenance: projection.economy.maintenance })}`);
  report.monthlyClose = {
    tick: projection.tick,
    dueAt: premiumDueAt,
    conditionBeforeRepair: wornBuilding.condition,
    backlog: projection.economy.maintenance.backlog,
    premiumPaid: contract.premium,
    totalPremiumPaid: contract.totalPremiumPaid,
    nextPremiumTick: contract.nextPremiumTick,
  };
  await step(`cierre mensual ${premiumDueAt}: condición ${wornBuilding.condition} %, backlog ${projection.economy.maintenance.backlog} u. y segunda prima pagada`);

  await clickBuilding(building.id);
  await page.locator('nav[aria-label="Secciones del edificio"]').getByRole("button", { name: "Mantenimiento" }).click();
  const maintenancePanel = page.locator('.panel-section').filter({ has: page.getByRole("heading", { name: /^Mantenimiento/ }) }).last();
  const repairButton = maintenancePanel.getByRole("button", { name: /^Reparar/ });
  await repairButton.waitFor({ timeout: 10000 });
  if (!(await repairButton.isEnabled())) fail("reparación", `la acción válida no está habilitada: ${await maintenancePanel.innerText()}`);
  const cashBeforeRepair = projection.economy.cash;
  const repairCost = projection.economy.maintenance.repairCost;
  await repairButton.click();
  await resume();
  await page.waitForFunction(
    (buildingId) =>
      JSON.parse(window.__landlordUiTest.projectionJson()).economy.constructionSites.some(
        (site) => site.repairBuildingId === buildingId,
      ),
    building.id,
    { timeout: 15000 },
  );
  projection = await state();
  const cashAfterRepairStart = projection.economy.cash;
  if (cashBeforeRepair - cashAfterRepairStart !== repairCost)
    fail("coste de reparación", `delta=${cashBeforeRepair - cashAfterRepairStart}, coste publicado=${repairCost}`);
  const repairSite = projection.economy.constructionSites.find((site) => site.repairBuildingId === building.id);
  if (!repairSite) fail("reparación", `no se publicó la obra de reparación para ${building.id}`);
  await maintenancePanel.getByRole("button", { name: "Enviar técnico" }).click();
  await page.getByText("Técnico enviado.").waitFor({ timeout: 15000 });
  await setSpeed(16);
  await resume();
  await page.waitForFunction(
    (buildingId) => {
      const current = JSON.parse(window.__landlordUiTest.projectionJson());
      const building = current.economy.buildings.find((entry) => entry.id === buildingId);
      return building?.condition === 100 && !current.economy.constructionSites.some((site) => site.repairBuildingId === buildingId);
    },
    building.id,
    { timeout: 240000 },
  );
  await pause();
  projection = await state();
  const repaired = projection.economy.buildings.find((entry) => entry.id === building.id);
  if (!repaired) fail("reparación", `desapareció ${building.id} tras la obra`);
  if (repaired.condition !== 100) fail("reparación", `condición final ${repaired.condition}`);
  report.repair = {
    siteId: repairSite.id,
    cost: repairCost,
    cashBefore: cashBeforeRepair,
    cashAfterStart: cashAfterRepairStart,
    conditionBefore: wornBuilding.condition,
    conditionAfter: repaired.condition,
  };
  await step(`reparación completada por técnico; coste ${repairCost} u.; condición ${wornBuilding.condition}→${repaired.condition} %`);

  const cashAtSave = projection.economy.cash;
  await saveAndReload();
  projection = await state();
  const restoredBuilding = projection.economy.buildings.find((entry) => entry.id === building.id);
  const restoredContract = projection.economy.insurance.contracts.find((entry) => entry.buildingId === building.id);
  if (!restoredBuilding || restoredBuilding.condition !== repaired.condition)
    fail("snapshot", `cambió condición: ${JSON.stringify(restoredBuilding)}`);
  if (
    !restoredContract ||
    restoredContract.status !== "active" ||
    restoredContract.totalPremiumPaid !== contract.totalPremiumPaid ||
    restoredContract.nextPremiumTick !== contract.nextPremiumTick
  )
    fail("snapshot", `cambió la póliza: ${JSON.stringify({ restoredContract, contract })}`);
  if (projection.economy.cash !== cashAtSave)
    fail("snapshot", `cambió la caja: ${cashAtSave} → ${projection.economy.cash}`);
  if (report.pageErrors.length > 0) fail("consola", report.pageErrors.join("; "));
  report.snapshot = {
    cash: projection.economy.cash,
    condition: restoredBuilding.condition,
    contract: restoredContract,
    backlog: projection.economy.maintenance.backlog,
  };
  await step("save/load conserva caja, condición, backlog y póliza activa");
  report.status = "PASS";
  report.finishedAt = new Date().toISOString();
  persist();
} catch (error) {
  report.status = "FAIL";
  report.failure = error instanceof Error ? error.message : String(error);
  if (page) {
    try {
      report.failureEvidence = {
        tick: await page.evaluate(() => window.__landlordUiTest?.tick?.() ?? null),
        text: (await page.locator("body").innerText()).slice(-8000),
        projection: await page.evaluate(() => {
          const raw = window.__landlordUiTest?.projectionJson?.();
          if (!raw) return null;
          const current = JSON.parse(raw);
          return {
            tick: current.tick,
            cash: current.economy.cash,
            contracts: current.economy.insurance.contracts,
            offers: current.economy.insurance.offers,
            constructionSites: current.economy.constructionSites.map(({ id, kind, progress, workRequired, repairBuildingId, assignedTechnicianId }) => ({ id, kind, progress, workRequired, repairBuildingId, assignedTechnicianId })),
            buildings: current.economy.buildings.map(({ id, type, state, condition }) => ({ id, type, state, condition })),
            maintenance: current.economy.maintenance,
          };
        }),
      };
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
