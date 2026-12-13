/* global setTimeout, window */

/** V16.2A · compra, préstamo con garantía, cuota y snapshot desde la UI real. */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn, execSync } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4237;
const externalServerUrl = process.env.V16_LOAN_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}/`;
const evidenceRoot = resolve("artifacts/qa-playtest/wp4-15-v16/02a-loans-e2e");
const reportPath = resolve(evidenceRoot, "loan-e2e.json");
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
  const row = { name, tick: current.tick, at: new Date().toISOString() };
  report.steps.push(row);
  await page.screenshot({
    path: resolve(evidenceRoot, `${String(report.steps.length).padStart(2, "0")}.jpg`),
    type: "jpeg",
    quality: 76,
  });
  persist();
  console.log(`V16.2A ${String(report.steps.length).padStart(2, "0")} · ${name}`);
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
  if (projection.city.districts.length !== 1) fail("inicio", "el perfil elegido no es de un distrito");
  if (projection.economy.cash !== 12_000) fail("inicio", `caja configurada=${projection.economy.cash}`);

  const policy = projection.economy.banking.loanPolicy;
  const candidates = projection.economy.parcels
    .filter(
      (parcel) =>
        parcel.disposition === "marketable" &&
        !parcel.ownerOrganizationId &&
        parcel.ownerOrganizationId !== "org_00000001" &&
        parcel.marketValue * policy.collateralLoanToValuePercent >= policy.minimumPrincipal * 100,
    )
    .sort((left, right) => right.marketValue - left.marketValue);
  const collateralCandidate = candidates[0];
  if (!collateralCandidate) fail("garantía", "no hay parcela comprable con LTV suficiente para el mínimo bancario");
  const cashBeforeParcel = projection.economy.cash;
  await clickCell(collateralCandidate.cell);
  const buy = page.getByRole("button", { name: "Comprar parcela" });
  await buy.waitFor({ timeout: 15000 });
  if (!(await buy.isEnabled())) fail("parcela", "la parcela elegible como garantía no se puede comprar");
  await buy.click();
  await page.waitForFunction(
    (parcelId) => {
      const current = JSON.parse(window.__landlordUiTest.projectionJson());
      return current.economy.parcels.some(
        (parcel) => parcel.id === parcelId && parcel.ownerOrganizationId === "org_00000001",
      );
    },
    collateralCandidate.id,
    { timeout: 20000 },
  );
  projection = await state();
  const collateral = projection.economy.parcels.find((parcel) => parcel.id === collateralCandidate.id);
  if (!collateral || collateral.marketValue !== collateralCandidate.marketValue)
    fail("garantía", "no se conservó el valor observado de la parcela adquirida");
  report.collateral = {
    parcelId: collateral.id,
    marketValue: collateral.marketValue,
    ltvPercent: policy.collateralLoanToValuePercent,
    maximumEligible: Math.floor((collateral.marketValue * policy.collateralLoanToValuePercent) / 100),
    cashBefore: cashBeforeParcel,
    cashAfterPurchase: projection.economy.cash,
  };
  await step(`parcela comprada por UI; garantía valorada en ${collateral.marketValue} u.`);

  await page.locator('.hud-nav-button[aria-label="Abrir Finanzas"]').click();
  await page.getByRole("complementary", { name: "Finanzas" }).waitFor();
  const loansSection = page.getByRole("heading", { name: /Préstamos/ }).locator("xpath=../..");
  const loansToggle = loansSection.locator(".collapsible-section-toggle");
  if ((await loansToggle.getAttribute("aria-expanded")) !== "true") await loansToggle.click();
  const loanForm = loansSection.locator(".loan-request-form");
  await loanForm.waitFor();
  const selects = loanForm.locator("select");
  const collateralSelect = selects.nth(1);
  const collateralOption = collateralSelect.locator(`option[value="${collateral.id}"]`);
  if ((await collateralOption.count()) !== 1)
    fail("garantía", "la parcela propia no aparece como opción en el formulario de préstamo");
  const minimum = policy.minimumPrincipal;
  if (minimum > report.collateral.maximumEligible)
    fail("elegibilidad", `mínimo ${minimum} > LTV disponible ${report.collateral.maximumEligible}`);
  const amountInput = loanForm.locator('input[type="number"]');
  await amountInput.fill(String(minimum));
  await collateralSelect.selectOption(collateral.id);
  const termSelect = selects.first();
  await termSelect.selectOption(String(policy.allowedTermsMonths[0]));
  const term = Number(await termSelect.inputValue());
  const requestButton = loanForm.getByRole("button", { name: new RegExp(`Solicitar ${minimum} u.`) });
  await requestButton.click();
  await page.waitForFunction(
    () => JSON.parse(window.__landlordUiTest.projectionJson()).economy.banking.offers.length > 0,
    null,
    { timeout: 20000 },
  );
  projection = await state();
  const offer = projection.economy.banking.offers[0];
  if (offer.principal !== minimum || offer.termMonths !== term || offer.collateralParcelId !== collateral.id)
    fail("oferta", `oferta distinta a la solicitud: ${JSON.stringify(offer)}`);
  await step(`oferta bancaria por ${offer.principal} u., plazo ${term} meses y garantía propia`);

  await pause();
  projection = await state();
  const beforeAccept = {
    cash: projection.economy.cash,
    equity: projection.economy.financials.equity,
    liabilities: projection.economy.financials.liabilities,
    periodIncome: projection.economy.financials.period.income,
  };
  await resume();
  await page.getByRole("button", { name: "Aceptar oferta" }).click();
  await page.waitForFunction(
    () => JSON.parse(window.__landlordUiTest.projectionJson()).economy.banking.loans.length > 0,
    null,
    { timeout: 20000 },
  );
  await pause();
  projection = await state();
  const loan = projection.economy.banking.loans[0];
  const afterAccept = {
    cash: projection.economy.cash,
    equity: projection.economy.financials.equity,
    liabilities: projection.economy.financials.liabilities,
    periodIncome: projection.economy.financials.period.income,
    outstandingPrincipal: loan.outstandingPrincipal,
    collateralParcelId: loan.collateralParcelId,
    nextPaymentTick: loan.nextPaymentTick,
    status: loan.status,
  };
  if (afterAccept.cash - beforeAccept.cash !== minimum)
    fail("desembolso", `caja delta=${afterAccept.cash - beforeAccept.cash}, principal=${minimum}`);
  if (afterAccept.liabilities - beforeAccept.liabilities !== minimum)
    fail("contabilidad", `el pasivo no registra el principal: ${JSON.stringify({ beforeAccept, afterAccept })}`);
  if (afterAccept.equity !== beforeAccept.equity)
    fail("patrimonio", `el préstamo alteró el patrimonio: ${beforeAccept.equity} → ${afterAccept.equity}`);
  if (afterAccept.periodIncome !== beforeAccept.periodIncome)
    fail("ingreso operativo", `el desembolso apareció como ingreso: ${beforeAccept.periodIncome} → ${afterAccept.periodIncome}`);
  report.loan = { beforeAccept, afterAccept, principal: minimum };
  await step(`préstamo activo: caja y pasivo +${minimum} u.; patrimonio intacto`);

  await saveAndReload();
  projection = await state();
  let restored = projection.economy.banking.loans.find((entry) => entry.id === loan.id);
  if (!restored || restored.nextPaymentTick !== loan.nextPaymentTick || restored.outstandingPrincipal !== minimum)
    fail("snapshot", "cambió principal, garantía o calendario al restaurar");
  await step(`save/load conserva deuda, garantía y vencimiento ${restored.nextPaymentTick}`);

  await setSpeed(16);
  await resume();
  const paymentDeadline = Date.now() + 360_000;
  let paymentReached = false;
  let currentProjection = projection;
  while (Date.now() < paymentDeadline) {
    currentProjection = await state();
    const currentLoan = currentProjection.economy.banking.loans.find((entry) => entry.id === loan.id);
    report.paymentProgress = {
      tick: currentProjection.tick,
      dueAt: loan.nextPaymentTick,
      status: currentLoan?.status ?? null,
      outstandingPrincipal: currentLoan?.outstandingPrincipal ?? null,
      sampledAt: new Date().toISOString(),
    };
    persist();
    if (
      currentProjection.tick >= loan.nextPaymentTick &&
      currentLoan?.status === "active" &&
      currentLoan.outstandingPrincipal < minimum
    ) {
      paymentReached = true;
      break;
    }
    await page.waitForTimeout(5000);
  }
  if (!paymentReached) fail("amortización", `no llegó la primera cuota antes del límite: ${JSON.stringify(report.paymentProgress)}`);
  await pause();
  projection = await state();
  restored = projection.economy.banking.loans.find((entry) => entry.id === loan.id);
  if (!restored || restored.outstandingPrincipal >= minimum || restored.status !== "active")
    fail("amortización", `no se registró cuota legal: ${JSON.stringify(restored)}`);
  report.firstPayment = {
    tick: projection.tick,
    dueAt: loan.nextPaymentTick,
    principalBefore: minimum,
    outstandingAfter: restored.outstandingPrincipal,
    status: restored.status,
    cashAfter: projection.economy.cash,
    recentTransactions: projection.economy.recentTransactions.filter((entry) =>
      String(entry.cause).toLowerCase().includes("loan"),
    ),
  };
  if (report.pageErrors.length > 0) fail("consola", report.pageErrors.join("; "));
  await step(`primera cuota procesada en tick ${projection.tick}; saldo vivo ${restored.outstandingPrincipal} u.`);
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
