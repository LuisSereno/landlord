/* Captura y comprueba la dirección de interfaz caricaturesca en la partida real. */
/* global document, setTimeout, window */

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const port = 4181;
const baseUrl = `http://127.0.0.1:${port}/`;
const outputDir = "docs/art/golden/caricature-ui";
const server = spawn(
  "pnpm",
  ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
  { detached: true, stdio: "ignore" },
);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const pageErrors = [];
const captures = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
mkdirSync(outputDir, { recursive: true });

async function waitForServer() {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    try {
      await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 1000 });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("El servidor de captura de interfaz no arrancó");
}

async function clickCell(cell) {
  await page.evaluate((target) => window.__landlordCameraTest.centerOnCell(target), cell);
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
      };
    });
  await page.mouse.click(
    metrics.x + point.x * metrics.scaleX,
    metrics.y + point.y * metrics.scaleY,
  );
}

async function capture(file, width, height, mood) {
  // Cambia el tema en el viewport de control; a 1920 px el header de 2 filas puede
  // quedar debajo del puntero tras el resize mientras el navegador refluye el HUD.
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByRole("button", { name: mood === "day" ? "Día" : "Noche", exact: true }).click();
  await page.waitForFunction(
    (expected) => document.documentElement.dataset.visualMood === expected,
    mood,
  );
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(350);
  const layout = await page.evaluate(() => {
    const minimap = document.querySelector(".city-minimap").getBoundingClientRect();
    const inspector = document.querySelector(".context-panel").getBoundingClientRect();
    return {
      minimap: {
        left: minimap.left,
        top: minimap.top,
        right: minimap.right,
        bottom: minimap.bottom,
      },
      overlapsInspector:
        minimap.left < inspector.right &&
        minimap.right > inspector.left &&
        minimap.top < inspector.bottom &&
        minimap.bottom > inspector.top,
      zoom: window.__landlordCameraTest?.getCamera().zoom ?? null,
      projectedAgents: window.__landlordCameraTest?.getProjection()?.agents.length ?? 0,
    };
  });
  if (layout.minimap.left < 0 || layout.minimap.top < 0 || layout.minimap.right > width)
    throw new Error(`El minimapa se sale de pantalla en ${width}x${height}`);
  if (layout.overlapsInspector)
    throw new Error(`El minimapa se superpone al inspector en ${width}x${height}`);
  const path = `${outputDir}/${file}`;
  const bytes = await page.screenshot({ path, type: "png" });
  captures.push({
    file,
    viewport: `${width}x${height}`,
    mood,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    mapZoom: layout.zoom,
    projectedAgents: layout.projectedAgents,
  });
}

try {
  await waitForServer();
  await page.goto(`${baseUrl}?cameraTest=1`, { waitUntil: "domcontentloaded" });
  await page.getByText("Worker conectado · simulación ejecutándose").waitFor({ timeout: 30000 });

  // Construye un edificio con los comandos normales para capturar la escena de gameplay poblada.
  const marketable = await page.evaluate(
    () => window.__landlordUiTest?.marketableParcelCell() ?? null,
  );
  if (!marketable) throw new Error("La partida no publica una parcela comprable");
  console.log("Captura · parcela comprable localizada");
  await clickCell(marketable);
  await page.getByRole("complementary", { name: "Inspección de parcela" }).waitFor();
  await page.getByRole("button", { name: "Comprar parcela" }).click();
  await page
    .getByText(/Parcela comprada/)
    .first()
    .waitFor({ timeout: 20000 });
  console.log("Captura · parcela comprada");
  const buildCard = page.locator(".build-card", { hasText: "Patio residencial" }).first();
  await buildCard.waitFor({ timeout: 20000 });
  await buildCard.click();
  await page.getByRole("button", { name: "Elegir ubicación" }).click();
  await page.locator(".placement-panel").waitFor({ timeout: 10000 });
  await page.waitForFunction(
    () => (window.__landlordPlacementTest?.() ?? { candidates: 0 }).candidates > 0,
    null,
    { timeout: 30000 },
  );
  await page.getByRole("button", { name: "Confirmar proyecto" }).click();
  console.log("Captura · proyecto confirmado");
  const assignCrew = page.getByRole("button", { name: /Asignar Cuadrilla \d+/ }).first();
  await assignCrew.waitFor({ timeout: 20000 });
  await assignCrew.click();
  console.log("Captura · cuadrilla asignada");
  for (let step = 0; step < 2; step += 1) {
    const speedButton = page.locator(".speed-button");
    const label = await speedButton.getAttribute("aria-label");
    if (!label?.includes(step === 0 ? "1×" : "2×"))
      throw new Error(`Velocidad inesperada antes de avanzar: ${label}`);
    await speedButton.click();
  }
  console.log("Captura · velocidad fijada en 4×; esperando final de obra");
  await page.waitForFunction(
    () => (window.__landlordUiTest?.ownedSiteProgress()?.progress ?? 0) > 0,
    null,
    { timeout: 30000 },
  );
  const baseCamera = await page.evaluate(() => window.__landlordCameraTest.getCamera());
  await page.evaluate(
    ({ camera, cell }) => {
      window.__landlordCameraTest.configure({ ...camera, zoom: 1.35 });
      window.__landlordCameraTest.centerOnCell(cell);
    },
    { camera: baseCamera, cell: marketable },
  );
  await capture("obra-en-marcha-dia-1366x768.png", 1366, 768, "day");
  await page.evaluate((camera) => window.__landlordCameraTest.configure(camera), baseCamera);
  await page.waitForFunction(() => window.__landlordUiTest?.ownedBuildingId() !== null, null, {
    timeout: 240000,
  });
  console.log("Captura · edificio terminado");
  if ((await page.locator(".onboarding-card").count()) > 0)
    throw new Error("El onboarding sigue visible y compite con el inspector contextual");
  if ((await page.locator(".hud .hud-section-icon").count()) !== 4)
    throw new Error("Faltan iconos de sección en los accesos del HUD");
  if ((await page.locator(".context-header .context-asset-building").count()) !== 1)
    throw new Error("La ficha de edificio no muestra su miniatura real en la cabecera");
  if ((await page.locator(".context-header .context-asset-badge").count()) !== 1)
    throw new Error("La ficha de edificio no muestra el icono de sección superpuesto");
  if ((await page.locator(".context-header .panel-character-portrait").count()) !== 0)
    throw new Error("La ficha de edificio muestra un personaje en lugar del edificio");

  const toggle = page.locator(".city-minimap-toggle");
  if ((await toggle.getAttribute("aria-expanded")) !== "false")
    throw new Error("El minimapa no empieza plegado");
  await toggle.focus();
  await page.keyboard.press("Enter");
  if ((await toggle.getAttribute("aria-expanded")) !== "true")
    throw new Error("Enter no despliega el minimapa");

  const districts = page.locator(".city-minimap-district");
  const districtCount = await districts.count();
  if (districtCount !== 9)
    throw new Error(`Se esperaban 9 distritos en el minimapa; hay ${districtCount}`);
  console.log("Captura · minimapa muestra los nueve distritos");

  const observedName = (await page.locator(".hud-district-copy strong").innerText()).trim();
  const nextDistrict = page
    .locator('.city-minimap-district:not([aria-pressed="true"]):not([aria-label*="1 propios"])')
    .first();
  const selectedBefore = page.locator(".hud-district");
  const originalProjectionDistrict = await page.evaluate(
    () => window.__landlordCameraTest.getProjection()?.observedDistrictId,
  );
  const nextName = (await nextDistrict.locator("strong").innerText()).trim();
  await nextDistrict.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    (name) => document.querySelector(".hud-district")?.textContent?.includes(name),
    nextName,
  );
  if (!(await selectedBefore.innerText()).includes(nextName))
    throw new Error("La selección con teclado no cambió el distrito observado");
  const switchedProjectionDistrict = await page.evaluate(
    () => window.__landlordCameraTest.getProjection()?.observedDistrictId,
  );
  if (!switchedProjectionDistrict || switchedProjectionDistrict === originalProjectionDistrict)
    throw new Error("El cambio de distrito no llegó a la proyección de Phaser");

  const returnToBuiltDistrict = districts.filter({
    has: page.getByText(observedName, { exact: true }),
  });
  await returnToBuiltDistrict.focus();
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    (name) => document.querySelector(".hud-district")?.textContent?.includes(name),
    observedName,
  );
  const returnedProjectionDistrict = await page.evaluate(
    () => window.__landlordCameraTest.getProjection()?.observedDistrictId,
  );
  if (returnedProjectionDistrict !== originalProjectionDistrict)
    throw new Error("El retorno al distrito con edificio no llegó a la proyección de Phaser");
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
  ]) {
    await capture(`minimapa-dia-${width}x${height}.png`, width, height, "day");
    await capture(`minimapa-noche-${width}x${height}.png`, width, height, "night");
  }

  await page.keyboard.press("Escape");
  await page.locator(".context-panel").waitFor({ state: "detached" });

  await page.setViewportSize({ width: 640, height: 900 });
  const compactNavigation = await page.evaluate(() => {
    const buttons = [...document.querySelectorAll(".hud-nav-button")];
    return buttons.map((button) => {
      const bounds = button.getBoundingClientRect();
      return {
        label: button.getAttribute("aria-label"),
        textHidden:
          window.getComputedStyle(button.querySelector(".hud-nav-label")).display === "none",
        inViewport: bounds.left >= 0 && bounds.right <= window.innerWidth,
      };
    });
  });
  if (
    compactNavigation.length !== 3 ||
    compactNavigation.some((button) => !button.label || !button.textHidden || !button.inViewport)
  )
    throw new Error(
      "La navegación compacta no conserva icono, etiqueta accesible y posición visible",
    );

  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByRole("button", { name: "Abrir Gobierno" }).click();
  await page.locator(".hub-panel").waitFor();
  if ((await page.locator(".hub-panel .panel-character-portrait").count()) !== 1)
    throw new Error("El menú expandido de Gobierno no muestra su personaje");
  await capture("gobierno-expandido-dia-1366x768.png", 1366, 768, "day");
  await page.keyboard.press("Escape");
  await page.locator(".hub-panel").waitFor({ state: "detached" });

  if (pageErrors.length > 0) throw new Error(`Errores de página: ${pageErrors.join(" | ")}`);
  writeFileSync(
    `${outputDir}/manifest.json`,
    `${JSON.stringify(
      {
        title: "Landlord · interfaz caricaturesca y mapa global",
        districts: districtCount,
        keyboardToggle: true,
        keyboardDistrictSelection: nextName,
        districtSwitchReachedPhaser: true,
        contextualPanelClose: true,
        buildingHeaderUsesRealThumbnail: true,
        compactNavigationAt640: true,
        expandedHubCharacter: true,
        pageErrors,
        captures,
      },
      null,
      2,
    )}\n`,
  );
  console.log(`Capturas guardadas en ${outputDir} (${captures.length}, 0 errores de página)`);
} finally {
  await browser.close();
  if (server.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch (error) {
      if (error?.code !== "ESRCH") console.warn("No se pudo cerrar el servidor de captura", error);
    }
  }
}
