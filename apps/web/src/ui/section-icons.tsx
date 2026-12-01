/** Pictogramas sin texto de la lámina de interfaz entregada para Landlord. */
export type SectionIconId =
  "city" | "government" | "finance" | "portfolio" | "construction" | "services";

const BOARD = "/assets/ui/landlord-sections/section-board.webp";
const BOARD_WIDTH = 1536;
const BOARD_HEIGHT = 1024;

const ICONS: Record<SectionIconId, { label: string; box: string }> = {
  city: { label: "Ciudad", box: "1008 903 97 106" },
  government: { label: "Gobierno", box: "1324 903 100 106" },
  finance: { label: "Finanzas", box: "1428 903 104 106" },
  portfolio: { label: "Propiedades", box: "263 913 78 79" },
  construction: { label: "Construcción", box: "99 913 79 79" },
  services: { label: "Servicios", box: "417 913 78 79" },
};

export function SectionIcon({
  name,
  size = 36,
  className,
  decorative = true,
}: {
  name: SectionIconId;
  size?: number;
  className?: string;
  decorative?: boolean;
}) {
  const icon = ICONS[name];
  return (
    <svg
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : icon.label}
      className={className}
      focusable="false"
      height={size}
      preserveAspectRatio="xMidYMid meet"
      role={decorative ? undefined : "img"}
      viewBox={icon.box}
      width={size}
    >
      <image height={BOARD_HEIGHT} href={BOARD} width={BOARD_WIDTH} x="0" y="0" />
    </svg>
  );
}
