/* global document, window, setTimeout */
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4176;
const externalServerUrl = process.env.WORLD3D_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}`;
const server = externalServerUrl
  ? null
  : spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore", detached: true },
    );
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));

try {
  let started = false;
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await page.goto(`${baseUrl}/?cameraTest=1&world3d=1`, {
        waitUntil: "domcontentloaded",
        timeout: 1000,
      });
      started = true;
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  if (!started) throw new Error("El preview del juego no arrancó");
  const quickStart = page.getByRole("button", { name: /Inicio rápido/ });
  if (await quickStart.count()) {
    await quickStart.waitFor({ state: "visible", timeout: 10_000 });
    await page.waitForFunction(
      () => !document.querySelector(".start-quick")?.hasAttribute("disabled"),
      null,
      { timeout: 30_000 },
    );
    await quickStart.click();
  }
  try {
    await page.waitForFunction(() => window.__landlordCameraTest && window.__landlordUiTest, null, {
      timeout: 30_000,
    });
  } catch {
    throw new Error(`Los hooks QA no arrancaron: ${await page.locator("body").innerText()} · ${pageErrors.join("; ")}`);
  }
  await page.waitForFunction(
    () => window.__landlordUiTest?.facilityCell("town_hall") !== null,
    null,
    { timeout: 30_000 },
  );
  const cell = await page.evaluate(() => window.__landlordUiTest.facilityCell("town_hall"));
  if (!cell) throw new Error("La proyección no publicó el Ayuntamiento");
  await page.evaluate((target) => window.__landlordCameraTest.centerOnCell(target), cell);
  const point = await page.evaluate((target) => window.__landlordCameraTest.getCellScreenPoint(target), cell);
  const canvas = page.locator(".map-canvas canvas").first();
  const bounds = await canvas.boundingBox();
  const size = await canvas.evaluate((element) => ({ width: element.width, height: element.height }));
  if (!bounds) throw new Error("No se encontró el canvas del mapa");
  await page.mouse.click(
    bounds.x + point.x * (bounds.width / size.width),
    bounds.y + point.y * (bounds.height / size.height),
  );

  const preview = page.getByTestId("world3d-building-preview");
  await preview.waitFor({ timeout: 15_000 });
  const buildingId = await preview.getAttribute("data-building-id");
  if (!buildingId) throw new Error("El visor no indica qué edificio proyectado representa");
  const cashBefore = await page.evaluate(() => window.__landlordUiTest.cash());

  const toggle = page.getByTestId("world3d-building-toggle");
  for (let cycle = 0; cycle < 3; cycle += 1) {
    await toggle.click();
    await preview.locator('[data-testid="world3d-canvas"] canvas').waitFor({ timeout: 15_000 });
    const metrics = preview.getByTestId("world3d-metrics");
    await metrics.waitFor();
    await page.waitForFunction(
      () => Number(document.querySelector('[data-testid="world3d-metrics"]')?.textContent?.match(/Draw calls\s*(\d+)/)?.[1]) > 0,
      null,
      { timeout: 10_000 },
    );
    const metricText = await metrics.innerText();
    if (!metricText.includes("WebGL") || !metricText.includes("3 / 1"))
      throw new Error(`El visor no renderizó la geometría esperada: ${metricText}`);
    await page.waitForFunction(
      () => Number(document.querySelector('[data-testid="world3d-metrics"]')?.dataset.cameraDistance) > 0,
    );
    const distance = Number(await metrics.getAttribute("data-camera-distance"));
    await preview.getByRole("button", { name: "Acercar" }).click();
    await page.waitForFunction(
      (previous) =>
        Number(document.querySelector('[data-testid="world3d-metrics"]')?.dataset.cameraDistance) <
        previous,
      distance,
    );
    if (cycle === 0) await page.screenshot({ path: "artifacts/v14-world3d-building-preview.png" });
    await toggle.click();
    await preview.locator('[data-testid="world3d-canvas"] canvas').waitFor({ state: "detached" });
    const lifecycle = await page.getByTestId("world3d-building-lifecycle").innerText();
    const expected = `Visores creados: ${cycle + 1} · destruidos: ${cycle + 1}`;
    if (lifecycle !== expected) throw new Error(`El visor no liberó el ciclo: ${lifecycle}`);
  }

  if (await preview.getAttribute("data-building-id") !== buildingId)
    throw new Error("La selección del edificio cambió al manipular el visor");
  const mapCell = await page.evaluate(() => window.__landlordUiTest.marketableParcelCell());
  if (!mapCell) throw new Error("No hay una parcela vecina para comprobar el picking del mapa");
  await page.evaluate((target) => window.__landlordCameraTest.centerOnCell(target), mapCell);
  const mapPoint = await page.evaluate(
    (target) => window.__landlordCameraTest.getCellScreenPoint(target),
    mapCell,
  );
  await page.mouse.click(
    bounds.x + mapPoint.x * (bounds.width / size.width),
    bounds.y + mapPoint.y * (bounds.height / size.height),
  );
  await page.getByText("Solar disponible", { exact: true }).waitFor({ timeout: 10_000 });
  if (await page.getByTestId("world3d-building-preview").count())
    throw new Error("El mapa no recuperó su selección 2.5D tras cerrar el visor");

  const cashAfter = await page.evaluate(() => window.__landlordUiTest.cash());
  if (cashAfter !== cashBefore) throw new Error(`El visor alteró la caja: ${cashBefore} → ${cashAfter}`);
  if (pageErrors.length > 0) throw new Error(`Errores de navegador: ${pageErrors.join("; ")}`);

  console.log(
    JSON.stringify({
      status: "passed",
      buildingId,
      cashBefore,
      cashAfter,
      lifecycleCycles: 3,
      pageErrors: pageErrors.length,
      screenshot: "artifacts/v14-world3d-building-preview.png",
    }),
  );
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
