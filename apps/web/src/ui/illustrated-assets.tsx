import { useState } from "react";

export const ILLUSTRATED_ICON_NAMES = [
  "acero",
  "alerta",
  "alquilar",
  "calendario",
  "cargar",
  "cartera",
  "cemento",
  "ciudad",
  "comercio",
  "comprar",
  "construccion",
  "cuadrillas",
  "dia",
  "dinero",
  "distrito",
  "finanzas",
  "gobierno",
  "guardar",
  "hospital",
  "industria",
  "informes",
  "investigar",
  "ladrillo",
  "ladron",
  "madera",
  "mafia",
  "mapa",
  "mejorar",
  "noche",
  "objetivos",
  "operaciones",
  "parque",
  "pausa",
  "permiso",
  "play",
  "policia",
  "propiedad",
  "propiedades",
  "reparar",
  "robo",
  "sabotear",
  "seguro",
  "servicios",
  "uso",
  "valor",
] as const;

export type IllustratedIconName = (typeof ILLUSTRATED_ICON_NAMES)[number];

export const ILLUSTRATED_CHARACTER_NAMES = [
  "promotora",
  "jefa_obra",
  "arquitecto",
  "inquilina",
  "alcalde",
  "banquera",
  "capo_mafioso",
  "ladron",
] as const;

export type IllustratedCharacterName = (typeof ILLUSTRATED_CHARACTER_NAMES)[number];
export type CharacterVariant = "portrait" | "fullBody";

const BASE = "/assets/ui/landlord-illustrated/v1";
const LABELS: Record<IllustratedIconName, string> = {
  acero: "Acero",
  alerta: "Alerta",
  alquilar: "Alquilar",
  calendario: "Fecha",
  cargar: "Cargar",
  cartera: "Cartera",
  cemento: "Cemento",
  ciudad: "Ciudad",
  comercio: "Comercio",
  comprar: "Comprar",
  construccion: "Construcción",
  cuadrillas: "Cuadrillas",
  dia: "Día",
  dinero: "Dinero",
  distrito: "Distrito",
  finanzas: "Finanzas",
  gobierno: "Gobierno",
  guardar: "Guardar",
  hospital: "Hospital",
  industria: "Industria",
  informes: "Informes",
  investigar: "Investigar",
  ladrillo: "Ladrillo",
  ladron: "Ladrón",
  madera: "Madera",
  mafia: "Mafia",
  mapa: "Mapa",
  mejorar: "Mejorar",
  noche: "Noche",
  objetivos: "Objetivos",
  operaciones: "Operaciones",
  parque: "Parque",
  pausa: "Pausa",
  permiso: "Permiso",
  play: "Reanudar",
  policia: "Policía",
  propiedad: "Propiedad",
  propiedades: "Propiedades",
  reparar: "Reparar",
  robo: "Robo",
  sabotear: "Sabotaje",
  seguro: "Seguro",
  servicios: "Servicios",
  uso: "Usos",
  valor: "Valor",
};

const CHARACTER_LABELS: Record<IllustratedCharacterName, string> = {
  promotora: "Promotora",
  jefa_obra: "Jefa de obra",
  arquitecto: "Arquitecto",
  inquilina: "Inquilina",
  alcalde: "Alcalde",
  banquera: "Banquera",
  capo_mafioso: "Capo mafioso",
  ladron: "Ladrón",
};

function MissingAsset({ label, className }: { label: string; className?: string | undefined }) {
  return (
    <span
      aria-label={`${label} no disponible`}
      className={`illustrated-asset-fallback ${className ?? ""}`}
      role="img"
    >
      <span aria-hidden="true">{label.slice(0, 1)}</span>
    </span>
  );
}

export function IllustratedIcon({
  name,
  size = 36,
  className,
  alt,
  decorative = alt === undefined,
}: {
  name: IllustratedIconName;
  size?: number;
  className?: string | undefined;
  alt?: string | undefined;
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const label = alt ?? LABELS[name];
  if (failed)
    return decorative ? (
      <MissingAsset className={className} label={LABELS[name]} />
    ) : (
      <MissingAsset className={className} label={label} />
    );
  return (
    <img
      alt={decorative ? "" : label}
      aria-hidden={decorative || undefined}
      className={`illustrated-icon ${className ?? ""}`}
      decoding="async"
      draggable={false}
      height={size}
      onError={() => setFailed(true)}
      src={`${BASE}/icons/svg/${name}.svg`}
      width={size}
    />
  );
}

export function IllustratedCharacter({
  name,
  variant = "portrait",
  width = 140,
  height = 160,
  className,
  alt,
  decorative = alt === undefined,
}: {
  name: IllustratedCharacterName;
  variant?: CharacterVariant;
  width?: number;
  height?: number;
  className?: string | undefined;
  alt?: string | undefined;
  decorative?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const label = alt ?? CHARACTER_LABELS[name];
  if (failed) return <MissingAsset className={className} label={label} />;
  const path =
    variant === "portrait" ? `characters/portraits/${name}.png` : `characters/${name}.png`;
  return (
    <img
      alt={decorative ? "" : label}
      aria-hidden={decorative || undefined}
      className={`illustrated-character ${className ?? ""}`}
      decoding="async"
      draggable={false}
      height={height}
      onError={() => setFailed(true)}
      src={`${BASE}/${path}`}
      width={width}
    />
  );
}

export function illustratedIconLabel(name: IllustratedIconName): string {
  return LABELS[name];
}

export function illustratedCharacterLabel(name: IllustratedCharacterName): string {
  return CHARACTER_LABELS[name];
}
