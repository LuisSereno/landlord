/* global document, HTMLCanvasElement, setTimeout, window */
/**
 * Smoke del Art Lab / Asset QA (WP4.15-H.1): comprueba edificios, comparación procedural/Blender,
 * personajes, QA técnico y archivo visual secundario. El perfil denso sigue siendo opt-in y usa una
 * escena Phaser real con las cuatro texturas Blender registradas.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const runtimeManifest = JSON.parse(
  readFileSync(new URL("../apps/web/src/generated/runtime-assets.json", import.meta.url), "utf8"),
);
const blenderManifest = JSON.parse(
  readFileSync(
    new URL("../apps/web/src/generated/runtime-assets-blender.json", import.meta.url),
    "utf8",
  ),
);
const expectedBuildingCount = Object.keys(runtimeManifest.buildings ?? {}).length;
const expectedCharacterCount =
  Object.keys(runtimeManifest.characters ?? {}).length +
  Object.keys(blenderManifest.characters ?? {}).length;
const expectedComparisonStateCount =
  Object.keys(runtimeManifest.buildings?.courtyard_home?.states ?? {}).length * 2;
const expectedBlenderTextureCount = Object.keys(
  blenderManifest.buildings?.courtyard_home?.states ?? {},
).length;

const port = 4175;
const externalServerUrl = process.env.ART_LAB_BASE_URL;
const baseUrl = externalServerUrl ?? `http://127.0.0.1:${port}`;
const server = externalServerUrl
  ? null
  : spawn(
      "pnpm",
      ["--filter", "@landlord/web", "preview", "--host", "127.0.0.1", "--port", String(port)],
      { stdio: "ignore", detached: true },
    );
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));

async function waitForServer() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try {
      await page.goto(`${baseUrl}/art-lab?static=1`, {
        waitUntil: "domcontentloaded",
        timeout: 500,
      });
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  throw new Error("El servidor del Art Lab no arrancó");
}

try {
  await waitForServer();
  await page.getByRole("heading", { name: "Art Lab / Asset QA" }).waitFor();
  await page.getByTestId("asset-qa").waitFor();
  await page.getByTestId("procedural-blender-comparison").waitFor();
  await page.getByTestId("character-qa").waitFor();
  await page.getByTestId("technical-qa").waitFor();
  const archive = page.getByTestId("visual-direction-archive");
  await archive.waitFor();
  if (await archive.evaluate((element) => element.hasAttribute("open"))) {
    throw new Error("El archivo visual no debe dominar la pantalla por defecto");
  }
  await archive.locator("summary").click();
  const cards = page.locator("[data-direction]");
  if ((await cards.count()) !== 3) throw new Error("El archivo no conserva las tres direcciones");
  const images = page.locator("[data-direction] img");
  for (let index = 0; index < 3; index += 1) {
    const image = images.nth(index);
    await image.waitFor({ state: "visible" });
    if ((await image.evaluate((element) => element.naturalWidth)) !== 1024) {
      throw new Error(`El render ${index} no tiene el ancho esperado`);
    }
  }
  const buildings = page.locator("[data-building]");
  if ((await buildings.count()) !== expectedBuildingCount)
    throw new Error(
      `Art Lab no muestra el catálogo del manifest (${expectedBuildingCount} edificios)`,
    );
  const characters = page.locator("[data-character]");
  if ((await characters.count()) !== expectedCharacterCount)
    throw new Error(
      `Character QA no muestra ambos manifests (${expectedCharacterCount} personajes)`,
    );
  for (const card of await characters.all()) {
    const directionFrames = card.locator("[data-walk-direction]");
    const directionCount = Number(await card.getAttribute("data-character-directions"));
    if ((await directionFrames.count()) !== directionCount || directionCount < 4) {
      throw new Error("Character QA no muestra walk por dirección");
    }
    if (!(await card.innerText()).includes("idle") || !(await card.innerText()).includes("walk")) {
      throw new Error("Character QA no identifica idle y walk");
    }
  }
  for (const card of await buildings.all()) {
    const stateImages = card.locator("img");
    if ((await stateImages.count()) !== 4) throw new Error("Faltan estados de edificio");
    for (const image of await stateImages.all()) {
      await image.waitFor({ state: "visible" });
      if ((await image.evaluate((element) => element.naturalWidth)) === 0) {
        throw new Error("Una imagen de estado no cargó");
      }
    }
  }
  const blenderCard = page.locator("[data-blender-e2e]");
  if ((await blenderCard.count()) !== 1) throw new Error("Falta la tarjeta de la ruta Blender");
  const blenderStates = blenderCard.locator(".asset-state-grid figure");
  const blenderStateCount = await blenderStates.count();
  if (blenderStateCount !== expectedComparisonStateCount)
    throw new Error(
      `La comparación no muestra todos los estados del manifest (${blenderStateCount}/${expectedComparisonStateCount})`,
    );
  for (const state of await blenderStates.all()) {
    const image = state.locator("img");
    if (await image.count()) {
      await image.waitFor({ state: "visible" });
      if ((await image.evaluate((element) => element.naturalWidth)) === 0) {
        throw new Error("Una imagen de la ruta Blender no cargó");
      }
    } else if (!(await state.locator(".asset-state-fallback[role='img']").count())) {
      throw new Error("Un estado sin textura no presenta fallback explícito");
    }
  }
  await page.screenshot({ path: "artifacts/art-lab-visual-direction-spike.png", fullPage: true });

  await page.goto(`${baseUrl}/art-lab?static=1&world3d=1`, { waitUntil: "domcontentloaded" });
  const world3d = page.getByTestId("world3d-lab");
  await world3d.waitFor();
  const world3dToggle = page.getByTestId("world3d-toggle");
  for (let cycle = 0; cycle < 3; cycle += 1) {
    await world3dToggle.click();
    await page.locator('[data-testid="world3d-canvas"] canvas').waitFor({ timeout: 15_000 });
    const metrics = page.getByTestId("world3d-metrics");
    await metrics.waitFor();
    await page.waitForFunction(
      () => Number(document.querySelector('[data-testid="world3d-metrics"]')?.dataset.cameraDistance) > 0,
    );
    await page.waitForFunction(
      () => Number(document.querySelector('[data-testid="world3d-metrics"]')?.textContent?.match(/Draw calls\s*(\d+)/)?.[1]) > 0,
      undefined,
      { timeout: 10_000 },
    );
    const initialDistance = Number(await metrics.getAttribute("data-camera-distance"));
    if (!(await metrics.innerText()).includes("WebGL"))
      throw new Error("World3D no informa un renderer WebGL");
    if (!(await metrics.innerText()).includes("7 / 2"))
      throw new Error(`World3D no montó las mallas y luces esperadas: ${await metrics.innerText()}`);
    await world3d.getByRole("button", { name: "Acercar" }).click();
    await page.waitForFunction(
      (previous) =>
        Number(document.querySelector('[data-testid="world3d-metrics"]')?.dataset.cameraDistance) <
        previous,
      initialDistance,
    );
    if (cycle === 0) {
      await page.screenshot({ path: "artifacts/v14-world3d-lab.png" });
    }
    await world3dToggle.click();
    await page.locator('[data-testid="world3d-canvas"] canvas').waitFor({ state: "detached" });
    const lifecycle = await page.getByTestId("world3d-lifecycle").innerText();
    const expected = `Mundos creados: ${cycle + 1} · destruidos: ${cycle + 1}`;
    if (lifecycle !== expected) throw new Error(`Ciclo World3D no liberado: ${lifecycle}`);
  }

  const noWebglPage = await browser.newPage();
  await noWebglPage.addInitScript(() => {
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
      return originalGetContext.call(this, type, ...args);
    };
  });
  await noWebglPage.goto(`${baseUrl}/art-lab?static=1&world3d=1`, { waitUntil: "domcontentloaded" });
  await noWebglPage.getByTestId("world3d-toggle").click();
  await noWebglPage.getByTestId("world3d-fallback").waitFor();
  await noWebglPage.close();

  await page.goto(`${baseUrl}/art-lab?density=60&static=1`, { waitUntil: "domcontentloaded" });
  await page.locator('[data-testid="dense-scene"]').waitFor();
  await page.waitForFunction(() => window.__artLabDenseReady === true, undefined, {
    timeout: 30_000,
  });
  if ((await page.locator('[data-testid="dense-scene"] canvas').count()) < 1)
    throw new Error("El perfil denso no monta un canvas de Phaser");
  const blenderTextures = await page.evaluate(() => window.__artLabBlenderTextures ?? 0);
  if (blenderTextures !== expectedBlenderTextureCount)
    throw new Error(
      `Phaser no registró las texturas Blender del manifest (${blenderTextures}/${expectedBlenderTextureCount})`,
    );
  await page.waitForFunction(() => typeof window.__artLabFps === "number", undefined, {
    timeout: 10_000,
  });
  if (pageErrors.length > 0) throw new Error(`Page errors: ${pageErrors.join("; ")}`);
  console.log(
    JSON.stringify({
      status: "passed",
      url: `${baseUrl}/art-lab`,
      directions: await cards.count(),
      buildings: await buildings.count(),
      characters: await characters.count(),
      comparisonStates: blenderStateCount,
      denseSprites: await page.evaluate(() => window.__artLabSprites ?? 0),
      denseFps: await page.evaluate(() => window.__artLabFps ?? 0),
      world3dCycles: 3,
      world3dFallback: "passed",
      screenshot: "artifacts/art-lab-visual-direction-spike.png",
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
