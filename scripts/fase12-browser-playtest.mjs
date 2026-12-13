/* global setTimeout, window, document, performance */

/**
 * FASE 12 · Playtest de una campaña real en la UI (React + SimulationWorker + Phaser).
 *
 * No sustituye tests unitarios ni gates: su trabajo es detectar roturas de integración en el camino
 * que recorre el jugador —seleccionar, comprar, permiso, construir, cuadrilla, terminar, gestionar,
 * guardar, cargar, cambiar de distrito, suelo público bloqueado, overlays y ordenanza de densidad— y
 * fallar nombrando el paso concreto.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { execSync, spawn } from "node:child_process";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const port = 4227;
const externalServerUrl = process.env.FASE12_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}/`;
const seed = Number(process.env.FASE12_SEED ?? 1);
const cityProfileId = process.env.FASE12_CITY ?? "ciudad_del_umbral_barrio_v1";
const expectedDistricts = cityProfileId === "ciudad_del_umbral_barrio_v1" ? 1 : 9;
const rivalStrategy = "expansionist";
const evidenceRoot = resolve(
  process.env.FASE12_EVIDENCE_ROOT ??
    "docs/execution/phase-4/wp-gameplay-stability/artifacts/fase12-playtest-2026-12-12",
);
mkdirSync(evidenceRoot, { recursive: true });
const reportPath = resolve(evidenceRoot, "playtest.json");
const report = {
  head: execSync("git rev-parse HEAD").toString().trim(),
  startedAt: new Date().toISOString(),
  scenario: { seed, cityProfileId, rivalStrategy, initialCash: 12000 },
  status: "RUNNING",
  steps: [],
  pageErrors: [],
  failedRequests: [],
  memorySamples: [],
  failure: null,
};
const server = externalServerUrl
  ? null
  : spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore", detached: true },
    );

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const pageErrors = report.pageErrors;
const steps = report.steps;
page.on("pageerror", (error) => {
  pageErrors.push(error.message);
  persist();
});
page.on("requestfailed", (request) => {
  report.failedRequests.push({
    url: request.url(),
    error: request.failure()?.errorText ?? "unknown",
  });
  persist();
});
function persist() {
  report.updatedAt = new Date().toISOString();
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}

async function step(name) {
  const entry = {
    name,
    tick: await page
      .evaluate(() => window.__landlordCameraTest?.getProjection?.()?.tick ?? null)
      .catch(() => null),
    at: new Date().toISOString(),
  };
  steps.push(entry);
  await page.screenshot({
    path: resolve(
      evidenceRoot,
      `${String(steps.length).padStart(2, "0")}-${name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}.jpg`,
    ),
    type: "jpeg",
    quality: 72,
    fullPage: false,
  });
  console.log(`FASE12 ${String(steps.length).padStart(2, "0")} · ${name}`);
  persist();
}

function fail(name, detail) {
  throw new Error(`Paso "${name}" falló — ${detail}`);
}

async function canvasPointForCell(cell) {
  const point = await page.evaluate(
    (target) => window.__landlordCameraTest.getCellScreenPoint(target),
    cell,
  );
  const metrics = await page
    .locator(".map-canvas canvas")
    .first()
    .evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return {
        x: bounds.x,
        y: bounds.y,
        scaleX: bounds.width / element.width,
        scaleY: bounds.height / element.height,
        width: element.width,
        height: element.height,
      };
    });
  if (point.x < 0 || point.y < 0 || point.x > metrics.width || point.y > metrics.height)
    return null;
  return {
    x: metrics.x + point.x * metrics.scaleX,
    y: metrics.y + point.y * metrics.scaleY,
  };
}

async function configureCamera(zoom, scrollX, scrollY) {
  await page.evaluate((next) => window.__landlordCameraTest.configure(next), {
    zoom,
    scrollX,
    scrollY,
  });
  await page.waitForFunction(
    (expected) => Math.abs(window.__landlordCameraTest.getCamera().zoom - expected) < 0.001,
    zoom,
  );
}

/** Clic en una celda sin exigir que el picking acierte: quien decide si sirvió es el panel. */
async function clickCell(cell) {
  const point = await canvasPointForCell(cell);
  if (!point) return false;
  await page.mouse.click(point.x, point.y);
  await page
    .waitForFunction(
      (expected) => {
        const selected = window.__landlordCameraTest.getSelectedCell();
        return selected?.x === expected.x && selected?.y === expected.y;
      },
      cell,
      { timeout: 1200 },
    )
    .catch(() => {});
  const selected = await page.evaluate(() => {
    const value = window.__landlordCameraTest.getSelectedCell();
    return value ? { x: value.x, y: value.y } : null;
  });
  return selected !== null && selected.x === cell.x && selected.y === cell.y;
}

async function inspectorText() {
  const panel = page.locator('[aria-label="Inspección de parcela"]');
  if ((await panel.count()) === 0) return "";
  return await panel.innerText();
}

function cashOf(body) {
  const match = body.match(/CAJA\n(\d+)/);
  return match ? Number(match[1]) : Number.NaN;
}

async function waitForServer() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 1000 });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("El servidor del smoke V.d no arrancó");
}

/** Ciudad nueva: se borra el slot para no heredar el guardado del smoke Alpha. */
async function startFreshCity() {
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const removal = indexedDB.deleteDatabase("landlord-gate1");
        removal.onsuccess = () => resolve();
        removal.onerror = () => resolve();
        removal.onblocked = () => resolve();
      }),
  );
  await page.goto(`${baseUrl}?cameraTest=1`, { waitUntil: "domcontentloaded" });
  const size =
    cityProfileId === "ciudad_del_umbral_v1"
      ? /Ciudad.*9 barrios/
      : cityProfileId === "ciudad_del_umbral_barrio_v1"
        ? /Exprés.*1 barrio/
        : /Pueblo.*3 barrios/;
  await page.getByRole("button", { name: size }).click();
  await page.locator("#start-seed").fill(String(seed));
  await page.getByRole("button", { name: /Expansiva/ }).click();
  if (
    (await page.getByRole("button", { name: /Expansiva/ }).getAttribute("aria-pressed")) !== "true"
  )
    fail("configuración", "no se seleccionó rival expansivo");
  await page.getByRole("button", { name: "Iniciar partida" }).click();
  await page.locator(".game-shell").waitFor({ timeout: 30000 });
  await page.locator(".map-canvas canvas").first().waitFor({ timeout: 30000 });
  await page.getByRole("button", { name: /Velocidad solicitada 1×/ }).waitFor({ timeout: 30000 });
  await page.waitForFunction(() => window.__landlordCameraTest?.getProjection?.() != null, null, {
    timeout: 30000,
  });
}

async function setSpeed(target) {
  const button = page.locator(".speed-button");
  const read = async () =>
    Number((await button.getAttribute("aria-label"))?.match(/solicitada (\d+)×/)?.[1]);
  const order = [1, 2, 4, 8, 16];
  let current = await read();
  for (let count = 0; current !== target && count < order.length; count += 1) {
    await button.click();
    const expected = order[(order.indexOf(current) + 1) % order.length];
    await page
      .getByRole("button", { name: new RegExp(`Velocidad solicitada ${expected}×`) })
      .waitFor();
    current = await read();
  }
  if (current !== target) fail("velocidad", `se solicitó ${target}×, quedó ${current}×`);
}

async function readTick() {
  return page.evaluate(() => window.__landlordCameraTest?.getProjection?.()?.tick ?? null);
}

async function pauseAndWaitStable() {
  await page.getByRole("button", { name: "Pausar simulación" }).click();
  await page.getByRole("button", { name: "Continuar simulación" }).waitFor();
  let tick = await readTick();
  let stableSamples = 0;
  for (let attempt = 0; attempt < 12 && stableSamples < 3; attempt += 1) {
    await page.waitForTimeout(500);
    const observed = await readTick();
    if (observed === tick) stableSamples += 1;
    else {
      tick = observed;
      stableSamples = 0;
    }
  }
  if (stableSamples < 3)
    fail("pausa", `el tick no se estabilizó tras 6 s detenido; último=${tick}`);
  return tick;
}

async function buyParcelIds(ids) {
  const bought = [];
  for (const id of ids) {
    const cell = await page.evaluate(
      (parcelId) => window.__landlordUiTest?.parcelCellById(parcelId) ?? null,
      id,
    );
    if (!cell) break;
    await page.evaluate((target) => window.__landlordCameraTest.centerOnCell(target), cell);
    await clickCell(cell);
    const buy = page.getByRole("button", { name: /Comprar parcela|Comprar para ampliar/ }).first();
    await buy.waitFor({ timeout: 8000 }).catch(() => {});
    if (!(await buy.count()) || !(await buy.isEnabled())) break;
    await buy.click();
    await page
      .getByText(/Parcela comprada/)
      .first()
      .waitFor({ timeout: 20000 })
      .catch(() => {});
    bought.push(id);
  }
  return bought;
}

async function constructCementPlant() {
  let districtName;
  if (expectedDistricts > 1) {
    const industry = page
      .locator('[aria-label="Distritos"] [role="gridcell"]')
      .filter({ hasText: "Industria" })
      .first();
    await page.locator(".hud-district").click();
    await industry.waitFor({ timeout: 20000 });
    districtName = (await industry.locator("strong").innerText()).trim();
    await industry.click();
    await page
      .locator(".hud-district")
      .filter({ hasText: districtName })
      .first()
      .waitFor({ timeout: 30000 });
    await page.getByRole("button", { name: "Cerrar panel" }).click();
  } else {
    districtName = await page.locator(".hud-district").innerText();
  }
  await page.waitForTimeout(500);
  const siteIds = await page.evaluate(
    () => window.__landlordUiTest?.purchasableSiteForType("cement_plant") ?? null,
  );
  if (!siteIds || siteIds.length !== 2)
    fail(
      "producción",
      `no existe solar legal de dos parcelas para planta de cemento en ${districtName}`,
    );
  const bought = await buyParcelIds(siteIds);
  if (bought.length !== 2)
    fail(
      "producción",
      `sólo se pudieron comprar ${bought.length}/2 parcelas para planta (${JSON.stringify({ siteIds })})`,
    );
  const anchor = await page.evaluate(
    (id) => window.__landlordUiTest?.parcelCellById(id) ?? null,
    bought[0],
  );
  await page.getByRole("button", { name: "Abrir Finanzas" }).last().click();
  const finance = page.getByRole("complementary", { name: "Finanzas" });
  await finance.waitFor({ timeout: 20000 });
  const market = finance
    .locator(".collapsible-section")
    .filter({ hasText: "Mercado de materiales" })
    .first();
  const marketToggle = market.locator(".collapsible-section-toggle");
  if ((await marketToggle.getAttribute("aria-expanded")) !== "true") await marketToggle.click();
  for (const [resource, label] of [
    ["cement", "cemento"],
    ["brick", "ladrillo"],
  ]) {
    const before = await page.evaluate(
      (kind) => window.__landlordUiTest?.inventory()?.[kind] ?? 0,
      resource,
    );
    const row = finance.locator(".material-market li").filter({ hasText: label }).first();
    const purchase = row.getByRole("button", { name: /Comprar 5 de/ }).first();
    if (!(await purchase.isEnabled()))
      fail("producción", `no se pudo comprar cinco unidades de ${label}`);
    await purchase.click();
    await page.waitForFunction(
      ({ kind, previous }) => (window.__landlordUiTest?.inventory()?.[kind] ?? 0) >= previous + 5,
      { kind: resource, previous: before },
      { timeout: 20000 },
    );
  }
  await page.getByRole("button", { name: "Cerrar panel" }).click();
  await clickCell(anchor);
  const card = page.locator(".build-card", { hasText: "Planta de cemento" }).first();
  await card.waitFor({ timeout: 10000 });
  await card.click();
  await page.getByRole("button", { name: /Añadir 1 solar/ }).click();
  await page.getByText("Proyecto en preparación").waitFor({ timeout: 10000 });
  for (const id of bought.slice(1)) {
    const cell = await page.evaluate(
      (parcelId) => window.__landlordUiTest?.parcelCellById(parcelId) ?? null,
      id,
    );
    await page.evaluate((target) => window.__landlordCameraTest.centerOnCell(target), cell);
    await clickCell(cell);
    await page.getByRole("button", { name: "Añadir este solar" }).click();
  }
  await page.getByText("2/2 parcelas").first().waitFor({ timeout: 10000 });
  await page.getByRole("button", { name: /Elegir ubicación para 2/ }).click();
  await page.waitForFunction(
    () => (window.__landlordPlacementTest?.() ?? { candidates: 0 }).candidates > 0,
    null,
    { timeout: 25000 },
  );
  const sitesBefore = await page.evaluate(
    () => window.__landlordUiTest?.constructionSiteCount() ?? 0,
  );
  await page.getByRole("button", { name: "Confirmar proyecto" }).click();
  await page.waitForFunction(
    (previous) => window.__landlordUiTest?.constructionSiteCount() > previous,
    sitesBefore,
    { timeout: 20000 },
  );
  const construction = page.getByRole("button", { name: /Asignar Cuadrilla \d+/ }).first();
  await construction.waitFor({ timeout: 20000 });
  await construction.click();
  await page
    .getByText(/Cuadrilla asignada/)
    .first()
    .waitFor({ timeout: 20000 });
  await step("planta de cemento iniciada desde el catálogo y cuadrilla asignada");
  await page
    .waitForFunction(
      () => document.querySelector('nav[aria-label="Secciones del edificio"]') !== null,
      null,
      { timeout: 480000 },
    )
    .catch(() => {});
  const building = await page.evaluate(
    () => window.__landlordUiTest?.finishedBuildingCell("cement_plant") ?? null,
  );
  if (!building) fail("producción", "la obra de cemento no terminó en el navegador");
  return building;
}

try {
  await waitForServer();
  report.startupConnectionFailures = report.failedRequests.length;
  report.failedRequests.length = 0;
  persist();

  // 1 · iniciar ciudad
  await startFreshCity();
  await step(
    `1 · partida seed ${seed}, ciudad ${cityProfileId}, rival expansivo iniciada en la UI`,
  );

  // 2 · nueve distritos (V.d-UX: la ciudad vive en su hub, no en un panel permanente)
  await page.locator(".hud-district").click();
  const tiles = page.locator('[aria-label="Distritos"] [role="gridcell"]');
  await tiles.first().waitFor({ timeout: 20000 });
  const tileCount = await tiles.count();
  if (tileCount !== expectedDistricts)
    fail("distritos", `la vista de ciudad lista ${tileCount}; se esperaban ${expectedDistricts}`);
  await step(`2 · vista de ciudad con ${expectedDistricts} distrito(s)`);
  await page.getByRole("button", { name: "Cerrar panel" }).click();

  // 3 · seleccionar una parcela marketable (localizada por el hook observacional de test)
  await configureCamera(0.5, 1000, 1000);
  const marketableCell = await page.evaluate(
    () => window.__landlordUiTest?.marketableParcelCell() ?? null,
  );
  if (!marketableCell)
    fail("seleccionar parcela", "la proyección no publica ninguna parcela comprable");
  await page.evaluate((cell) => window.__landlordCameraTest.centerOnCell(cell), marketableCell);
  await clickCell(marketableCell);
  const buyButton = page.getByRole("button", { name: "Comprar parcela" });
  if ((await buyButton.count()) === 0 || !(await buyButton.isEnabled()))
    fail("seleccionar parcela", "la parcela localizada no ofrece compra");
  await step(`3 · parcela marketable seleccionada en ${marketableCell.x},${marketableCell.y}`);

  // 4 · comprar
  await page.getByRole("button", { name: "Comprar parcela" }).click();
  await page
    .getByText(/Parcela comprada/)
    .first()
    .waitFor({ timeout: 20000 })
    .catch(() => {});
  let panel = await inspectorText();
  if (!/Tu solar|Tu empresa/.test(panel))
    fail("comprar parcela", `el inspector no refleja la propiedad: ${panel.slice(0, 180)}`);
  await step("4 · parcela comprada");

  // 5 y 6 · iniciar construcción desde el catálogo visual (StartConstruction emite el permiso)
  const housingOption = page
    .locator(".construction-option", { hasText: "Patio residencial" })
    .first();
  await housingOption.waitFor({ timeout: 20000 }).catch(() => {});
  if ((await housingOption.count()) === 0)
    fail("opciones de construcción", `sin oferta de vivienda: ${await inspectorText()}`);
  const optionText = await housingOption.innerText();
  if (/Necesitas|No tienes una cuadrilla|La parcela no permite/.test(optionText))
    fail("opciones de construcción", `el jugador no puede pagar su primera obra: ${optionText}`);
  /**
   * V.d-7C · la tarjeta abre el detalle y «Elegir ubicación» entra en el modo de colocación: el
   * comando ya no sale al pulsar construir, sino al confirmar una candidata legal del motor.
   */
  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (/Obra nueva/.test(await inspectorText())) break;
    await housingOption.click({ timeout: 5000 }).catch(() => {});
    const begin = page.getByRole("button", { name: "Elegir ubicación" });
    if ((await begin.count()) > 0 && (await begin.isEnabled())) {
      await begin.click({ timeout: 5000 }).catch(() => {});
      await page
        .waitForFunction(
          () => (window.__landlordPlacementTest?.() ?? { candidates: 0 }).candidates > 0,
          null,
          { timeout: 15000 },
        )
        .catch(() => {});
      const confirm = page.getByRole("button", { name: "Confirmar proyecto" });
      if ((await confirm.count()) > 0 && (await confirm.isEnabled()))
        await confirm.click({ timeout: 5000 }).catch(() => {});
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  panel = await inspectorText();
  if (!/Obra nueva/.test(panel))
    fail("iniciar construcción", `la obra no aparece en el inspector: ${panel.slice(0, 220)}`);
  if (/\b(approved|consumed)\b/.test(panel))
    fail("permiso", `el inspector filtra el enum del permiso: ${panel.slice(0, 220)}`);
  /** La obra nació en la colocación confirmada, no en una reasignación del motor. */
  const site = await page.evaluate(() => window.__landlordUiTest?.ownedSiteFootprint() ?? null);
  if (!site || !site.signature)
    fail("iniciar construcción", "la obra no publica huella autoritativa");
  await step("5-6 · permiso obtenido y construcción iniciada en la colocación confirmada");

  // 7 · asignar cuadrilla (nombre legible, sin `crew_…`)
  const crewButton = page.getByRole("button", { name: /Asignar Cuadrilla \d+/ }).first();
  await crewButton.waitFor({ timeout: 20000 }).catch(() => {});
  if ((await crewButton.count()) === 0)
    fail("asignar cuadrilla", `sin cuadrilla libre: ${await inspectorText()}`);
  await crewButton.click();
  await page
    .getByText(/Cuadrilla asignada/)
    .first()
    .waitFor({ timeout: 20000 })
    .catch(() => fail("asignar cuadrilla", "la asignación no se confirmó"));
  await step("7 · cuadrilla asignada a la obra");

  // 8 · avanzar hasta completar
  await setSpeed(16);
  await page
    .waitForFunction(
      () => document.querySelector('nav[aria-label="Secciones del edificio"]') !== null,
      null,
      { timeout: 240000 },
    )
    .catch(() => {});
  panel = await inspectorText();
  if (/en curso/.test(panel) || !/Inquilinos/.test(panel))
    fail(
      "terminar la construcción",
      JSON.stringify({
        enObra: panel.match(/.{0,50}en curso.{0,50}/s)?.[0] ?? null,
        asset: /Inquilinos/.test(panel),
        head: panel.slice(0, 260),
      }),
    );
  await step("8 · construcción terminada");

  // 9 · gestionar el edificio desde su pestaña de inquilinos
  await page.getByRole("button", { name: "Inquilinos" }).first().click();
  const occupy = page.getByRole("button", { name: /Ocupar con/ }).first();
  await occupy.waitFor({ timeout: 150000 }).catch(() => {});
  if (!(await occupy.count()) || !(await occupy.isEnabled()))
    fail(
      "gestionar edificio",
      `no apareció un tenant legal tras esperar al mercado: ${(await inspectorText()).slice(0, 360)}`,
    );
  await occupy.click();
  await page
    .getByText(/Inquilino asignado/)
    .first()
    .waitFor({ timeout: 20000 });
  await step("9 · vivienda ocupada con un tenant compatible desde la UI");

  // 9a · producción: construir la planta usando compras y colocación de la UI.
  await page.getByRole("button", { name: "Cerrar panel" }).click();
  await constructCementPlant();
  await step("9a · instalación productiva completada en la partida real");

  // 9b · finanzas y consulta rival desde los hubs visibles.
  await page.getByRole("button", { name: "Abrir Finanzas" }).last().click();
  const finance = page.getByRole("complementary", { name: "Finanzas" });
  await finance.waitFor({ timeout: 20000 });
  const financeText = await finance.innerText();
  if (!/Patrimonio|Caja|Ingresos|Gasto|Deuda/i.test(financeText))
    fail("finanzas", `el hub no mostró métricas económicas: ${financeText.slice(0, 300)}`);
  await step("9b · finanzas de la organización consultadas desde la UI");
  await page.getByRole("button", { name: "Cerrar panel" }).click();
  await page.locator(".hud-district").click();
  const rivalText = await page.getByRole("complementary", { name: "Ciudad" }).innerText();
  if (!/rival/i.test(rivalText))
    fail(
      "consulta del rival",
      `la vista de ciudad no muestra datos rivales: ${rivalText.slice(0, 300)}`,
    );
  await step("9c · cartera rival inspeccionada en la vista de ciudad");
  await page.getByRole("button", { name: "Cerrar panel" }).click();

  // 9d · pausa, reanudación y velocidades mediante controles HUD.
  await setSpeed(4);
  const pausedTick = await pauseAndWaitStable();
  await page.getByRole("button", { name: "Continuar simulación" }).click();
  await setSpeed(16);
  await page.waitForFunction(
    (previous) => window.__landlordCameraTest?.getProjection?.()?.tick > previous,
    pausedTick,
    { timeout: 10000 },
  );
  report.pauseResume = { pausedTick, resumedTick: await readTick(), resumedSpeed: 16 };
  await step("9d · pausa y reanudación verificadas; velocidad UI establecida en 16×");

  // 10 y 11 · guardar pausado, recargar y restaurar desde el menú inicial.
  const tickBeforeSave = await pauseAndWaitStable();
  const cashBeforeSave = cashOf(await page.locator("main").innerText());
  const inventoryBeforeSave = await page.evaluate(
    () => window.__landlordUiTest?.inventory() ?? null,
  );
  const buildingIdBeforeSave = await page.evaluate(
    () => window.__landlordUiTest?.ownedBuildingId() ?? null,
  );
  await page.getByRole("button", { name: "Guardar local" }).click();
  await page.getByText("Partida guardada en este navegador").waitFor({ timeout: 20000 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page
    .locator(".start-save-row")
    .filter({ hasText: "Guardado manual" })
    .getByRole("button", { name: "Continuar" })
    .click({ timeout: 30000 });
  await page.locator(".game-shell").waitFor({ timeout: 30000 });
  await pauseAndWaitStable();
  await step("10-11 · guardado y cargado desde IndexedDB");

  // 12 · persistencia
  await page.locator(".hud-district").waitFor({ timeout: 30000 });
  const afterLoad = await page.locator("main").innerText();
  if (cashOf(afterLoad) !== cashBeforeSave)
    fail("persistencia", `la caja cambió al cargar: ${cashBeforeSave} → ${cashOf(afterLoad)}`);
  const inventoryAfterLoad = await page.evaluate(
    () => window.__landlordUiTest?.inventory() ?? null,
  );
  const buildingIdAfterLoad = await page.evaluate(
    () => window.__landlordUiTest?.ownedBuildingId() ?? null,
  );
  if (JSON.stringify(inventoryAfterLoad) !== JSON.stringify(inventoryBeforeSave))
    fail(
      "persistencia",
      `el inventario cambió al cargar: ${JSON.stringify(inventoryBeforeSave)} → ${JSON.stringify(inventoryAfterLoad)}`,
    );
  if (buildingIdAfterLoad !== buildingIdBeforeSave)
    fail(
      "persistencia",
      `el inmueble autoritativo cambió al cargar: ${buildingIdBeforeSave} → ${buildingIdAfterLoad}`,
    );
  const tickAfterLoad = await readTick();
  const restoreTickDelta = tickAfterLoad - tickBeforeSave;
  if (restoreTickDelta < 0 || restoreTickDelta > 100)
    fail(
      "persistencia",
      `el reloj restaurado avanzó fuera de la breve ventana de reanudación: ${restoreTickDelta} ticks`,
    );
  report.persistence = {
    cash: cashBeforeSave,
    inventory: inventoryBeforeSave,
    buildingId: buildingIdBeforeSave,
    savedTick: tickBeforeSave,
    pausedTickAfterLoad: tickAfterLoad,
    autoResumeDeltaTicks: restoreTickDelta,
  };
  /** La selección es estado de UI: tras cargar hay que volver a señalar la parcela propia. */
  await configureCamera(0.5, 1000, 1000);
  const reopened = await page.evaluate(
    () => window.__landlordUiTest?.ownedBuildingParcelCell() ?? null,
  );
  if (!reopened)
    fail("persistencia", "el edificio terminado no aparece tras recargar la partida guardada");
  await page.evaluate((cell) => window.__landlordCameraTest.centerOnCell(cell), reopened);
  await clickCell(reopened);
  if ((await page.locator('nav[aria-label="Secciones del edificio"]').count()) === 0)
    fail("persistencia", "el panel del edificio no abre tras recargar la partida guardada");
  await step(
    `12 · persistencia verificada (caja, inventario e inmueble en ${reopened.x},${reopened.y}; reloj reanudado ${restoreTickDelta} ticks)`,
  );

  // 13 y 14 · cambiar de distrito sin mover la caja
  if (expectedDistricts > 1) {
    await page.locator(".hud-district").click();
    await tiles.first().waitFor({ timeout: 20000 });
    const districtNames = await tiles.allInnerTexts();
    const observed = await page.locator(".hud-district").innerText();
    const targetIndex = districtNames.findIndex(
      (name) => !observed.includes(name.split("\n")[0].trim()),
    );
    const cashBeforeSwitch = cashOf(afterLoad);
    await tiles.nth(targetIndex).click();
    const wanted = districtNames[targetIndex].split("\n")[0].trim();
    await page
      .locator(".hud-district")
      .filter({ hasText: wanted })
      .first()
      .waitFor({ timeout: 30000 })
      .catch(() => fail("cambiar distrito", `el observado sigue sin ser ${wanted}`));
    const cashAfterSwitch = cashOf(await page.locator("main").innerText());
    if (cashAfterSwitch !== cashBeforeSwitch)
      fail(
        "observar distrito",
        `la caja se movió al observar: ${cashBeforeSwitch} → ${cashAfterSwitch}`,
      );
    await step(`13-14 · distrito observado ${wanted} sin tocar la caja`);
  } else {
    await step("13-14 · perfil de un distrito; cambio de observación no aplica");
  }

  // 15 y 16 · suelo público inspeccionable y cerrado a la operación privada
  if (expectedDistricts > 1) {
    /** En ciudades con varios distritos, el programa municipal se concentra en Centro Cívico. */
    await page.locator(".hud-district").click();
    const civicTile = tiles.filter({ hasText: "Centro Cívico" }).first();
    await civicTile.waitFor({ timeout: 20000 });
    await civicTile.click();
    await page
      .locator(".hud-district")
      .filter({ hasText: "Centro Cívico" })
      .first()
      .waitFor({ timeout: 30000 })
      .catch(() => fail("suelo público", "no se pudo observar el Centro Cívico"));
  }
  await configureCamera(0.5, 1000, 1000);
  const publicCell = await page.evaluate(() => window.__landlordUiTest?.publicParcelCell() ?? null);
  if (!publicCell) fail("suelo público", "la proyección no publica suelo público en el distrito");
  await page.evaluate((cell) => window.__landlordCameraTest.centerOnCell(cell), publicCell);
  await clickCell(publicCell);
  panel = await inspectorText();
  if (!/suelo municipal/i.test(panel))
    fail("suelo público", `el inspector no declara la reserva: ${panel.slice(0, 260)}`);
  if (!/ayuntamiento/i.test(panel))
    fail("suelo público", `el propietario público no se nombra como tal: ${panel.slice(0, 260)}`);
  const buyOnPublic = page.getByRole("button", { name: "Comprar parcela" });
  if ((await buyOnPublic.count()) > 0 && (await buyOnPublic.isEnabled()))
    fail("suelo público", "la UI ofrece comprar suelo público");
  if ((await page.locator(".construction-option").count()) > 0)
    fail("suelo público", "la UI ofrece construir sobre suelo público");
  await step(`15-16 · suelo público en ${publicCell.x},${publicCell.y} inspeccionado y bloqueado`);

  // 17 y 18 · overlays de servicio y de valor desde la toolbar visual
  for (const [group, option, file, label] of [
    ["Servicios", "Seguridad", "overlay-security.jpg", "seguridad"],
    ["Valor", "Valor del suelo", "overlay-land-value.jpg", "valor del suelo"],
  ]) {
    await page.getByRole("button", { name: group, exact: true }).click();
    await page.getByRole("button", { name: option, exact: true }).click();
    await page
      .locator(".overlay-legend")
      .filter({ hasText: label })
      .first()
      .waitFor({ timeout: 10000 })
      .catch(() => fail("overlay", `sin leyenda para ${label}`));
    await page.screenshot({ path: `docs/art/golden/vd-h1/${file}`, type: "jpeg", quality: 82 });
    await step(`17-18 · overlay de ${label} aplicado`);
  }

  // 19 · ordenanza de densidad desde el hub de Gobierno
  await page.getByRole("button", { name: "Gobierno" }).click();
  await page.getByLabel("Gobierno municipal").waitFor({ timeout: 20000 });
  const politicsBody = await page.locator("main").innerText();
  if (!/Gobierna /i.test(politicsBody)) fail("ordenanza de densidad", "el concejo no se renderizó");
  if (!/Ensayo de densidad de corredor/.test(politicsBody))
    fail("ordenanza de densidad", "no aparece en la oferta de políticas");
  await step("19 · ordenanza de densidad de corredor inspeccionada");

  // 20 · campaña larga completa: 864 000 ticks/24 meses a 16× desde la UI.
  await page.keyboard.press("Escape");
  await setSpeed(16);
  if (process.env.FASE12_SKIP_CAMPAIGN === "1") {
    report.campaign = { status: "SKIPPED_FOR_DRY_RUN" };
    await step("20 · ensayo seco: las acciones de campaña quedan pendientes del run de aceptación");
  } else {
    const continueButton = page.getByRole("button", { name: "Continuar simulación" });
    if (await continueButton.count()) await continueButton.click();
    await page.getByRole("button", { name: "Pausar simulación" }).waitFor({ timeout: 10000 });
    const campaignStartedAt = Date.now();
    const campaignStartTick = await readTick();
    const targetTick = 24 * 36_000; // GAME_MONTH_TICKS × 24 = 864,000.
    if (targetTick !== 864000) fail("campaña", `constante de duración inesperada: ${targetTick}`);
    report.campaign = { startTick: campaignStartTick, targetTick, speed: 16, heartbeats: [] };
    persist();
    while (true) {
      await page.waitForTimeout(30000);
      const tick = await readTick();
      const previousTick = report.campaign.heartbeats.at(-1)?.tick ?? campaignStartTick;
      if (tick <= previousTick)
        fail("campaña", `la simulación no avanzó entre heartbeats: ${previousTick} → ${tick}`);
      const heapBytes = await page
        .evaluate(() => performance.memory?.usedJSHeapSize ?? null)
        .catch(() => null);
      const elapsedMs = Date.now() - campaignStartedAt;
      const heartbeat = { at: new Date().toISOString(), elapsedMs, tick, heapBytes };
      report.campaign.heartbeats.push(heartbeat);
      if (await page.getByRole("complementary", { name: "Resultado de la campaña" }).count()) break;
      const responsiveStart = Date.now();
      await page.getByRole("button", { name: "Abrir Cartera" }).click({ timeout: 15000 });
      await page.getByRole("complementary", { name: "Cartera" }).waitFor({ timeout: 15000 });
      await page.getByRole("button", { name: "Cerrar panel" }).click({ timeout: 15000 });
      heartbeat.uiInteractionMs = Date.now() - responsiveStart;
      if (heartbeat.uiInteractionMs > 15000)
        fail("estabilidad larga", `UI respondió en ${heartbeat.uiInteractionMs} ms`);
      if (pageErrors.length)
        fail("estabilidad larga", `errores JS durante campaña: ${pageErrors.join("; ")}`);
      persist();
      console.log(
        `FASE12 campaña: tick ${tick}/${targetTick}; transcurridos ${Math.round(elapsedMs / 60000)} min; memoria ${heapBytes ?? "no disponible"}`,
      );
      if (
        tick >= targetTick &&
        !(await page.getByRole("complementary", { name: "Resultado de la campaña" }).count())
      )
        await page
          .getByRole("complementary", { name: "Resultado de la campaña" })
          .waitFor({ timeout: 30000 });
      if (elapsedMs > 3_600_000)
        fail("campaña", `no cerró 24 meses en una hora; tick ${tick}/${targetTick}`);
    }
    const resultPanel = page.getByRole("complementary", { name: "Resultado de la campaña" });
    const resultText = await resultPanel.innerText();
    if (!/patrimonio|victoria|derrota|empate/i.test(resultText))
      fail("resultado final", `marcador sin veredicto o patrimonio: ${resultText.slice(0, 500)}`);
    report.campaign.status = "PASS";
    report.campaign.elapsedMs = Date.now() - campaignStartedAt;
    report.campaign.finalTick = await readTick();
    report.campaign.resultText = resultText;
    report.campaign.finishedAt = new Date().toISOString();
    await step("20 · resultado visible tras completar la campaña de 24 meses");
    const heapSamples = report.campaign.heartbeats
      .map(({ heapBytes }) => heapBytes)
      .filter(Number.isFinite);
    report.campaign.heapRangeBytes = heapSamples.length
      ? [Math.min(...heapSamples), Math.max(...heapSamples)]
      : null;
    if (
      /DataCloneError/i.test(JSON.stringify({ pageErrors, failedRequests: report.failedRequests }))
    )
      fail("estabilidad larga", "DataCloneError observado");
    await resultPanel.getByRole("button", { name: /Seguir jugando/ }).click();
    await page.waitForTimeout(500);
    await step("21 · continuar después del marcador deja el HUD interactivo");
  }

  report.status = "PASS";
  report.finishedAt = new Date().toISOString();
  report.pageErrors = pageErrors;
  if (pageErrors.length || report.failedRequests.length)
    fail(
      "salud del navegador",
      JSON.stringify({ pageErrors, failedRequests: report.failedRequests }),
    );
  persist();
  console.log(
    JSON.stringify({ status: "ok", steps: steps.length, pageErrors: 0, reportPath }, null, 1),
  );
} catch (error) {
  report.status = "FAIL";
  report.failure = String(error);
  report.finishedAt = new Date().toISOString();
  persist();
  await page
    .screenshot({ path: resolve(evidenceRoot, "failure.jpg"), type: "jpeg", quality: 72 })
    .catch(() => {});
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
