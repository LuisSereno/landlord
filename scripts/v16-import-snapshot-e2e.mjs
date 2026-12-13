/* global setTimeout, window */

/** WP4.15-V16.2D · importación pública y continuidad de SnapshotV3. */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn, execSync } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4240;
const externalServerUrl = process.env.V16_IMPORT_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}/`;
const evidenceRoot = resolve("artifacts/qa-playtest/wp4-15-v16/02d-export-import");
const sourceReportPath = resolve("artifacts/qa-playtest/wp4-15-v16/02c-production/production-e2e.json");
const sourceSnapshotPath = resolve("artifacts/qa-playtest/wp4-15-v16/02c-production/production-snapshot-v3.json");
const reportPath = resolve(evidenceRoot, "export-import-e2e.json");
mkdirSync(evidenceRoot, { recursive: true });
const report = {
  head: execSync("git rev-parse HEAD").toString().trim(),
  startedAt: new Date().toISOString(),
  sourceSnapshot: sourceSnapshotPath,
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
  console.log(`V16.2D ${String(report.steps.length).padStart(2, "0")} · ${name}`);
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

async function pause() {
  const button = page.getByRole("button", { name: "Pausar simulación" });
  if (await button.count()) await button.click();
  await page.getByRole("button", { name: "Continuar simulación" }).waitFor({ timeout: 10000 });
  await page.waitForTimeout(500);
}

async function resume() {
  const button = page.getByRole("button", { name: "Continuar simulación" });
  if (await button.count()) await button.click();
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

try {
  if (!existsSync(sourceReportPath) || !existsSync(sourceSnapshotPath))
    fail("preparación", "falta el reporte PASS o el SnapshotV3 exportado en 2C");
  const sourceReport = JSON.parse(readFileSync(sourceReportPath, "utf8"));
  if (sourceReport.status !== "PASS" || !sourceReport.export?.file)
    fail("preparación", "la fase 2C no tiene evidencia de exportación PASS");
  const snapshot = JSON.parse(readFileSync(sourceSnapshotPath, "utf8"));
  if (snapshot.schemaVersion !== 3 || snapshot.seed !== 7)
    fail("archivo", `schema/seed inesperados: ${snapshot.schemaVersion}/${snapshot.seed}`);
  const fileHash = createHash("sha256").update(readFileSync(sourceSnapshotPath)).digest("hex");
  const facility = snapshot.phase2.facilities.find((entry) => entry.buildingId === "building_00000001");
  const plant = snapshot.phase2.buildings.find((entry) => entry.id === facility?.buildingId);
  const playerInventory = snapshot.phase2.inventories.find((entry) => entry.organizationId === "org_00000001")?.inventory;
  const playerCash = snapshot.phase2.balances.find((entry) => entry.organizationId === "org_00000001")?.balance;
  if (!facility || !plant || !playerInventory || playerCash === undefined)
    fail("archivo", "el SnapshotV3 no contiene la planta, inventario o caja del jugador");
  report.file = { schemaVersion: snapshot.schemaVersion, seed: snapshot.seed, tick: snapshot.tick, bytes: statSync(sourceSnapshotPath).size, sha256: fileHash, facility: { ...facility }, plantId: plant.id, parcels: [...plant.parcelIds], playerCash, inventory: playerInventory };

  if (!externalServerUrl) {
    server = spawn("pnpm", ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)], { stdio: "ignore" });
  }
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  page = await context.newPage();
  page.on("pageerror", (error) => {
    report.pageErrors.push(error.message);
    persist();
  });
  await waitForServer();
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
  const fileInput = page.locator("#start-file-input");
  await fileInput.setInputFiles(sourceSnapshotPath);
  await page.getByText("production-snapshot-v3.json").waitFor({ timeout: 15000 });
  const importRow = page.locator(".start-save-row").filter({ hasText: "production-snapshot-v3.json" });
  await importRow.getByRole("button", { name: "Continuar" }).click();
  await page.locator(".game-shell").waitFor({ timeout: 30000 });
  await page.waitForFunction(() => window.__landlordUiTest?.projectionJson?.() != null, null, { timeout: 30000 });
  let projection = await state();
  await pause();
  projection = await state();
  const production = projection.economy.production.find((entry) => entry.buildingId === plant.id);
  const restoredPlant = projection.economy.buildings.find((entry) => entry.id === plant.id);
  const restoredParcelIds = projection.economy.parcels.filter((entry) => entry.ownerOrganizationId === "org_00000001").map((entry) => entry.id).sort();
  const expectedParcelIds = [...plant.parcelIds].sort();
  const restoredCrewIds = projection.economy.crews.filter((entry) => entry.organizationId === "org_00000001").map((entry) => entry.id).sort();
  const expectedCrewIds = snapshot.phase2.crews.filter((entry) => entry.organizationId === "org_00000001").map((entry) => entry.id).sort();
  const productionPaused = production?.paused;
  if (!restoredPlant || restoredPlant.type !== "cement_plant" || restoredPlant.state !== "operational")
    fail("importación", `no se restauró la instalación: ${JSON.stringify(restoredPlant)}`);
  if (!production || !production.operational || production.paused || production.cycleProgress < facility.cycleProgress || production.cycleProgress >= production.cycleLength)
    fail("importación", `ciclo no restaurado como activo: ${JSON.stringify(production)}`);
  if (projection.economy.cash !== playerCash || JSON.stringify(projection.economy.inventory) !== JSON.stringify(playerInventory))
    fail("economía", `caja/inventario difieren: ${JSON.stringify({ expected: { playerCash, playerInventory }, actual: { cash: projection.economy.cash, inventory: projection.economy.inventory } })}`);
  if (JSON.stringify(restoredParcelIds) !== JSON.stringify(expectedParcelIds))
    fail("parcelas", `difieren: ${JSON.stringify({ expectedParcelIds, restoredParcelIds })}`);
  if (JSON.stringify(restoredCrewIds) !== JSON.stringify(expectedCrewIds))
    fail("cuadrillas", `difieren: ${JSON.stringify({ expectedCrewIds, restoredCrewIds })}`);
  report.import = { tick: projection.tick, sourceTick: snapshot.tick, buildingId: restoredPlant.id, buildingType: restoredPlant.type, production: { ...production }, expectedCycleProgress: facility.cycleProgress, cash: projection.economy.cash, inventory: projection.economy.inventory, parcelIds: restoredParcelIds, crewIds: restoredCrewIds, productionPausedBeforeContinue: productionPaused };
  await step("SnapshotV3 importado desde el input público: activos, parcelas, cuadrillas, ciclo, inventario y caja coinciden");

  const cashBeforeCycle = projection.economy.cash;
  const cementBeforeCycle = projection.economy.inventory.cement;
  await setSpeed(16);
  await resume();
  await page.waitForFunction(
    ({ minimumCement }) => JSON.parse(window.__landlordUiTest.projectionJson()).economy.inventory.cement >= minimumCement,
    { minimumCement: cementBeforeCycle + facility.outputAmount },
    { timeout: 60000 },
  );
  projection = await state();
  const importedCycleCashCost = cashBeforeCycle - projection.economy.cash;
  const importedCycleOutput = projection.economy.inventory.cement - cementBeforeCycle;
  if (importedCycleCashCost !== facility.operatingCost || importedCycleOutput !== facility.outputAmount)
    fail("continuidad", `el ciclo importado no coincide: ${JSON.stringify({ importedCycleCashCost, importedCycleOutput, facility })}`);
  report.continuation = { tick: projection.tick, cycleOutput: importedCycleOutput, expectedOutput: facility.outputAmount, operatingCost: importedCycleCashCost, expectedOperatingCost: facility.operatingCost, cash: projection.economy.cash, inventory: projection.economy.inventory };
  await step(`continuación determinista de la planta importada: +${importedCycleOutput} cemento por ${importedCycleCashCost} u.`);
  await pause();
  if (report.pageErrors.length > 0) fail("consola", report.pageErrors.join("; "));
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
