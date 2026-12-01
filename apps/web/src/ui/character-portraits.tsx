/**
 * Recortes de presentación de la lámina elegida para los personajes de interfaz.
 * No corresponden a entidades ni estados del mundo.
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

const SHEET = "/assets/ui/landlord-characters/plantilla-personajes.webp";
const SHEET_WIDTH = 1536;
const SHEET_HEIGHT = 1024;

const PORTRAIT_CROPS: Record<UiCharacterId, { label: string; face: string; bust: string }> = {
  promoter: { label: "Promotora", face: "40 15 165 165", bust: "20 5 205 255" },
  construction: { label: "Jefa de obra", face: "270 5 165 165", bust: "260 4 200 255" },
  architect: { label: "Arquitecto", face: "477 5 170 170", bust: "475 2 210 260" },
  tenant: { label: "Inquilina", face: "696 8 165 165", bust: "686 4 195 255" },
  maintenance: { label: "Mantenimiento", face: "900 3 165 165", bust: "890 1 200 260" },
  mayor: { label: "Ayuntamiento", face: "46 355 160 160", bust: "26 350 205 255" },
  banker: { label: "Banca", face: "267 350 165 165", bust: "258 344 200 260" },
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
  const portrait = PORTRAIT_CROPS[character];

  return (
    <svg
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : portrait.label}
      className={className}
      focusable="false"
      preserveAspectRatio="none"
      role={decorative ? undefined : "img"}
      viewBox={portrait[crop]}
    >
      <image
        height={SHEET_HEIGHT}
        href={SHEET}
        preserveAspectRatio="none"
        width={SHEET_WIDTH}
        x="0"
        y="0"
      />
    </svg>
  );
}
