// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import {
  ILLUSTRATED_CHARACTER_NAMES,
  ILLUSTRATED_ICON_NAMES,
  IllustratedCharacter,
  IllustratedIcon,
} from "./illustrated-assets";

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean;
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];
const containers: HTMLDivElement[] = [];

function mount(node: React.ReactNode) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  containers.push(container);
  roots.push(root);
  act(() => root.render(node));
  return container;
}

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  for (const container of containers.splice(0)) container.remove();
});

describe("recursos ilustrados independientes", () => {
  it("incluye los 45 SVG del catálogo en el directorio servido por Vite", async () => {
    const { access } = await import("node:fs/promises");
    for (const name of ILLUSTRATED_ICON_NAMES) {
      await access(`public/assets/ui/landlord-illustrated/v1/icons/svg/${name}.svg`);
    }
    expect(ILLUSTRATED_ICON_NAMES).toHaveLength(45);
  });

  it("incluye retrato y cuerpo completo RGBA para los ocho personajes", async () => {
    const { access, readFile } = await import("node:fs/promises");
    for (const name of ILLUSTRATED_CHARACTER_NAMES) {
      const full = `public/assets/ui/landlord-illustrated/v1/characters/${name}.png`;
      const portrait = `public/assets/ui/landlord-illustrated/v1/characters/portraits/${name}.png`;
      await access(full);
      await access(portrait);
      expect((await readFile(portrait))[25]).toBe(6);
    }
  });

  it("conserva proporciones, etiqueta accesible y nombres de ruta del paquete", async () => {
    const icon = renderToStaticMarkup(
      <IllustratedIcon name="gobierno" size={40} decorative={false} />,
    );
    const character = renderToStaticMarkup(
      <IllustratedCharacter name="jefa_obra" variant="portrait" decorative={false} />,
    );
    expect(icon).toContain("/icons/svg/gobierno.svg");
    expect(icon).toContain('alt="Gobierno"');
    expect(icon).toContain('width="40"');
    expect(character).toContain("/characters/portraits/jefa_obra.png");
    expect(character).toContain('alt="Jefa de obra"');
    expect(character).toContain("characters/portraits/jefa_obra.png");
    const { readFile } = await import("node:fs/promises");
    const styles = await readFile("src/styles.css", "utf8");
    expect(styles).toMatch(/\.illustrated-character\s*\{[^}]*object-fit:\s*contain/s);
  });

  it("muestra un fallback de tamaño estable cuando una ruta no carga", () => {
    const container = mount(<IllustratedIcon name="ciudad" />);
    const image = container.querySelector("img");
    expect(image?.getAttribute("src")).toContain("/icons/svg/ciudad.svg");
    act(() => image?.dispatchEvent(new Event("error")));
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector('[role="img"]')?.textContent).toBe("C");
  });

  it("muestra fallback también para retratos PNG ausentes", () => {
    const container = mount(<IllustratedCharacter name="alcalde" />);
    const image = container.querySelector("img");
    act(() => image?.dispatchEvent(new Event("error")));
    expect(container.querySelector('[aria-label="Alcalde no disponible"]')).not.toBeNull();
  });
});
