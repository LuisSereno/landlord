import { IllustratedCharacter, type IllustratedCharacterName } from "./illustrated-assets";

/**
 * Compatibilidad con los nombres históricos de los componentes. Los perfiles con equivalente
 * semántico usan PNG individuales del pack; sólo los cuatro roles sin equivalente conservan el atlas.
 */
export type UiCharacterId =
  | "promoter"
  | "construction"
  | "architect"
  | "tenant"
  | "maintenance"
  | "mayor"
  | "banker"
  | "inspector"
  | "rival"
  | "informant";

const CHARACTER_ASSETS: Partial<Record<UiCharacterId, IllustratedCharacterName>> = {
  promoter: "promotora",
  construction: "jefa_obra",
  architect: "arquitecto",
  tenant: "inquilina",
  mayor: "alcalde",
  banker: "banquera",
};

const LEGACY_SHEET = "/assets/ui/landlord-characters/plantilla-personajes.webp";
const SHEET_WIDTH = 1536;
const SHEET_HEIGHT = 1024;
type LegacyCharacterId = "maintenance" | "inspector" | "rival" | "informant";
const LEGACY_CROPS: Record<LegacyCharacterId, { label: string; face: string; bust: string }> = {
  maintenance: { label: "Mantenimiento", face: "900 3 165 165", bust: "890 1 200 260" },
  inspector: { label: "Inspector", face: "473 350 170 170", bust: "465 343 205 260" },
  rival: { label: "Rival", face: "699 350 170 170", bust: "689 344 205 260" },
  informant: { label: "Informador", face: "905 350 170 170", bust: "890 344 205 260" },
};

export function CharacterPortrait({
  character,
  className,
  decorative = false,
  crop = "face",
}: {
  character: UiCharacterId;
  className?: string;
  decorative?: boolean;
  crop?: "face" | "bust";
}) {
  const asset = CHARACTER_ASSETS[character];
  if (asset) {
    return (
      <IllustratedCharacter
        alt={decorative ? undefined : asset.replaceAll("_", " ")}
        className={className}
        decorative={decorative}
        height={crop === "face" ? 100 : 136}
        name={asset}
        variant="portrait"
        width={crop === "face" ? 100 : 132}
      />
    );
  }

  const portrait = LEGACY_CROPS[character as LegacyCharacterId];
  return (
    <svg
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : portrait.label}
      className={className}
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
      role={decorative ? undefined : "img"}
      viewBox={portrait[crop]}
    >
      <image height={SHEET_HEIGHT} href={LEGACY_SHEET} width={SHEET_WIDTH} x="0" y="0" />
    </svg>
  );
}
