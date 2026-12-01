import { IllustratedIcon, type IllustratedIconName } from "./illustrated-assets";

export type SectionIconId =
  "city" | "government" | "finance" | "portfolio" | "construction" | "services";

const LABELS: Record<SectionIconId, string> = {
  city: "Ciudad",
  government: "Gobierno",
  finance: "Finanzas",
  portfolio: "Cartera",
  construction: "Construcción",
  services: "Servicios",
};

const ICONS: Record<SectionIconId, IllustratedIconName> = {
  city: "ciudad",
  government: "gobierno",
  finance: "finanzas",
  portfolio: "cartera",
  construction: "construccion",
  services: "servicios",
};

export function SectionIcon({
  name,
  size = 36,
  className,
  decorative = true,
}: {
  name: SectionIconId;
  size?: number;
  className?: string | undefined;
  decorative?: boolean;
}) {
  return (
    <IllustratedIcon
      alt={LABELS[name]}
      className={className}
      decorative={decorative}
      name={ICONS[name]}
      size={size}
    />
  );
}
