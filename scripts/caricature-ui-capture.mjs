/* Captura y comprueba la dirección de interfaz caricaturesca en la partida real. */
/* global document, setTimeout, window */

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { spawn } from "node:child_process";
import { chromium } from "@playwright/test";

const portProbe = createServer();
await new Promise((resolve) => portProbe.listen(0, "127.0.0.1", resolve));
const port = portProbe.address().port;
await new Promise((resolve, reject) =>
  portProbe.close((error) => (error ? reject(error) : resolve())),
);
const baseUrl = `http://127.0.0.1:${port}/`;
const outputDir = "docs/art/golden/illustrated-ui-v2";
const server = spawn(
  "pnpm",
  [
    "--filter",
    "@landlord/web",
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    String(port),
    "--strictPort",
  ],
  { detached: true, stdio: "ignore" },
);
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
page.setDefaultTimeout(15000);
const pageErrors = [];
const brokenIllustratedAssets = [];
const captures = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("response", (response) => {
  if (response.url().includes("/assets/ui/landlord-illustrated/v1/") && response.status() >= 400)
    brokenIllustratedAssets.push(`${response.status()} ${response.url()}`);
});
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

async function setMinimapOpen(open) {
  const toggle = page.locator(".city-minimap-toggle");
  if ((await toggle.getAttribute("aria-expanded")) === String(open)) return;
  await toggle.focus();
  await page.keyboard.press("Enter");
  console.log("Captura · plegado o despliegue del minimapa por teclado");
  await page.waitForFunction(
    (expected) =>
      document.querySelector(".city-minimap-toggle")?.getAttribute("aria-expanded") ===
      String(expected),
    open,
  );
}

async function capture(file, width, height, mood, { minimapOpen = false } = {}) {
  // Cambia el tema en el viewport de control; a 1920 px el header de 2 filas puede
  // quedar debajo del puntero tras el resize mientras el navegador refluye el HUD.
  await page.setViewportSize({ width: 1366, height: 768 });
  await setMinimapOpen(false);
  await page.getByRole("button", { name: mood === "day" ? "Día" : "Noche", exact: true }).click();
  await page.waitForFunction(
    (expected) => document.documentElement.dataset.visualMood === expected,
    mood,
  );
  await page.setViewportSize({ width, height });
  await page.waitForTimeout(350);
  if (minimapOpen) await setMinimapOpen(true);
  const layout = await page.evaluate(() => {
    const minimap = document.querySelector(".city-minimap").getBoundingClientRect();
    const inspector = document.querySelector(".context-panel")?.getBoundingClientRect();
    const canvas = document.querySelector(".map-canvas").getBoundingClientRect();
    return {
      minimap: {
        left: minimap.left,
        top: minimap.top,
        right: minimap.right,
        bottom: minimap.bottom,
      },
      overlapsInspector: inspector
        ? minimap.left < inspector.right &&
          minimap.right > inspector.left &&
          minimap.top < inspector.bottom &&
          minimap.bottom > inspector.top
        : false,
      inspectorWidth: inspector?.width ?? null,
      map: { width: canvas.width, height: canvas.height },
      zoom: window.__landlordCameraTest?.getCamera().zoom ?? null,
      projectedAgents: window.__landlordCameraTest?.getProjection()?.agents.length ?? 0,
    };
  });
  if (layout.minimap.left < 0 || layout.minimap.top < 0 || layout.minimap.right > width)
    throw new Error(`El minimapa se sale de pantalla en ${width}x${height}`);
  if (layout.overlapsInspector)
    throw new Error(`El minimapa se superpone al inspector en ${width}x${height}`);
  if (width === 1366 && layout.inspectorWidth !== null && layout.inspectorWidth > 360)
    throw new Error(`El inspector supera 360 px a 1366 px: ${layout.inspectorWidth}`);
  const illustratedImages = page.locator('img[src*="/assets/ui/landlord-illustrated/v1/"]');
  await illustratedImages.evaluateAll((images) =>
    Promise.all(images.map((image) => image.decode().catch(() => undefined))),
  );
  const brokenImages = await illustratedImages.evaluateAll((images) =>
    images.filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.src),
  );
  if (brokenImages.length > 0)
    throw new Error(`Recursos ilustrados rotos: ${brokenImages.join(", ")}`);
  const contextBodies = page.locator(".context-body");
  if ((await contextBodies.count()) > 0)
    await contextBodies.first().evaluate((element) => {
      element.scrollTop = 0;
    });
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  if (horizontalOverflow) throw new Error(`Desbordamiento horizontal en ${width}x${height}`);
  const path = `${outputDir}/${file}`;
  const bytes = await page.screenshot({ path, type: "png" });
  captures.push({
    file,
    viewport: `${width}x${height}`,
    mood,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    mapZoom: layout.zoom,
    projectedAgents: layout.projectedAgents,
    mapVisibleArea: `${Math.round(layout.map.width)}x${Math.round(layout.map.height)}`,
    inspectorWidth: layout.inspectorWidth,
    minimapOpen,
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
  if ((await page.locator(".construction-adviser-character").count()) !== 1)
    throw new Error("La ficha de obra no muestra el retrato contextual de la jefa de obra");
  if ((await page.locator(".context-header h2").innerText()).trim() !== "Patio residencial")
    throw new Error("La cabecera de obra no muestra el nombre real del proyecto");
  await capture("obra-dia-1366x768.png", 1366, 768, "day");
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

  await capture("edificio-terminado-dia-1366x768.png", 1366, 768, "day");
  await page.keyboard.press("Escape");
  await page.locator(".context-panel").waitFor({ state: "detached" });
  await capture("hud-dia-1366x768.png", 1366, 768, "day");
  await capture("hud-noche-1366x768.png", 1366, 768, "night");
  await capture("hud-dia-1920x1080.png", 1920, 1080, "day");
  await capture("hud-noche-1920x1080.png", 1920, 1080, "night");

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

  const mouseDestination = page
    .locator('.city-minimap-district:not([aria-pressed="true"])')
    .first();
  const mouseName = (await mouseDestination.locator("strong").innerText()).trim();
  console.log(`Captura · selección de distrito por ratón: ${mouseName}`);
  await mouseDestination.click({ noWaitAfter: true });
  await page.waitForFunction(
    (name) =>
      window.__landlordCameraTest
        .getProjection()
        ?.city.districts.some((district) => district.name === name),
    mouseName,
  );
  await page.waitForFunction(
    (name) => document.querySelector(".hud-district")?.textContent?.includes(name),
    mouseName,
  );
  const mouseProjectionDistrict = await page.evaluate(
    () => window.__landlordCameraTest.getProjection()?.observedDistrictId,
  );
  if (!mouseProjectionDistrict || mouseProjectionDistrict === switchedProjectionDistrict)
    throw new Error("La selección con ratón no cambió el distrito observado en Phaser");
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
  console.log("Captura · retorno de distrito por teclado");
  await setMinimapOpen(false);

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
  const compactHorizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  if (compactHorizontalOverflow) throw new Error("Desbordamiento horizontal en navegación 640 px");
  console.log("Captura · navegación compacta 640 px");

  await page.setViewportSize({ width: 1366, height: 768 });
  const governmentButton = page.getByRole("button", { name: "Abrir Gobierno" });
  await governmentButton.click();
  console.log("Captura · apertura de Gobierno");
  await page.locator(".hub-panel").waitFor();
  if ((await page.locator(".hub-panel .panel-character-portrait").count()) !== 1)
    throw new Error("El menú expandido de Gobierno no muestra su personaje");
  await page.keyboard.press("Escape");
  await page.locator(".hub-panel").waitFor({ state: "detached" });
  console.log("Captura · cierre con Escape y foco restaurado");
  if (!(await governmentButton.evaluate((button) => button === document.activeElement)))
    throw new Error("Cerrar el panel con Escape no conserva el foco del acceso de Gobierno");
  await governmentButton.click();
  await page.locator(".hub-panel").waitFor();
  await capture("gobierno-dia-1366x768.png", 1366, 768, "day");
  await page.keyboard.press("Escape");
  await page.locator(".hub-panel").waitFor({ state: "detached" });

  await page.locator('.hud-nav-button[aria-label="Abrir Finanzas"]').click({ noWaitAfter: true });
  console.log("Captura · apertura de Finanzas");
  await page.locator(".hub-panel").waitFor();
  await capture("finanzas-dia-1366x768.png", 1366, 768, "day");
  await page.keyboard.press("Escape");
  await page.locator(".hub-panel").waitFor({ state: "detached" });
  const portfolioButton = page.locator('.hud-nav-button[aria-label="Abrir Cartera"]');
  await portfolioButton.click({ noWaitAfter: true });
  await page.locator(".hub-panel").waitFor();
  if (
    (await page.locator(".hub-panel h2").innerText()).trim() !== "Cartera" ||
    (await page.locator(".hub-panel .panel-character-portrait").count()) !== 1
  )
    throw new Error("El hub Cartera no abre con su retrato contextual");
  await page.keyboard.press("Escape");
  await page.locator(".hub-panel").waitFor({ state: "detached" });
  console.log("Captura · apertura y cierre de Cartera");
  await setMinimapOpen(true);
  if ((await page.locator(".city-minimap-district").count()) !== 9)
    throw new Error("La vista 3×3 no contiene los nueve distritos");
  await capture("ciudad-3x3-dia-1366x768.png", 1366, 768, "day", { minimapOpen: true });

  if (pageErrors.length > 0) throw new Error(`Errores de página: ${pageErrors.join(" | ")}`);
  writeFileSync(
    `${outputDir}/manifest.json`,
    `${JSON.stringify(
      {
        title: "Landlord UI v2 · integración ilustrada en partida real",
        districts: districtCount,
        keyboardToggle: true,
        keyboardDistrictSelection: nextName,
        districtSwitchReachedPhaser: true,
        contextualPanelClose: true,
        buildingHeaderUsesRealThumbnail: true,
        compactNavigationAt640: true,
        expandedHubCharacters: ["government", "finance", "portfolio"],
        mouseDistrictSelectionReachedPhaser: true,
        brokenIllustratedAssets,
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
