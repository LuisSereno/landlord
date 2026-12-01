/* Ejemplo listo para adaptar a apps/web/src/ui. No sustituir el registro UiIcon semántico */
export type IllustratedIconName = "ciudad" | "propiedades" | "construccion" | "gobierno" | "finanzas" | "cartera" | "operaciones" | "cuadrillas" | "mapa" | "objetivos" | "servicios" | "valor" | "uso" | "propiedad" | "distrito" | "comprar" | "permiso" | "mejorar" | "reparar" | "investigar" | "sabotear" | "alquilar" | "guardar" | "cargar" | "cemento" | "ladrillo" | "acero" | "madera" | "dinero" | "calendario" | "seguro" | "informes" | "alerta" | "noche" | "dia" | "comercio" | "industria" | "parque" | "hospital" | "policia" | "mafia" | "ladron" | "robo" | "play" | "pausa";
export type IllustratedCharacterName = "promotora" | "jefa_obra" | "arquitecto" | "inquilina" | "alcalde" | "banquera" | "capo_mafioso" | "ladron";

/** Colocar el contenido de assets/ en apps/web/public/assets/ui/landlord-illustrated/v1/ */
const BASE = '/assets/ui/landlord-illustrated/v1';
const ICON_LABELS: Record<IllustratedIconName, string> = {
  "ciudad": "Ciudad",
  "propiedades": "Propiedades",
  "construccion": "Construcción",
  "gobierno": "Gobierno",
  "finanzas": "Finanzas",
  "cartera": "Cartera",
  "operaciones": "Operaciones",
  "cuadrillas": "Cuadrillas",
  "mapa": "Mapa",
  "objetivos": "Objetivos",
  "servicios": "Servicios",
  "valor": "Valor",
  "uso": "Usos",
  "propiedad": "Propiedad",
  "distrito": "Distritos",
  "comprar": "Comprar",
  "permiso": "Solicitar permiso",
  "mejorar": "Mejorar",
  "reparar": "Reparar",
  "investigar": "Investigar",
  "sabotear": "Sabotaje",
  "alquilar": "Alquilar",
  "guardar": "Guardar",
  "cargar": "Cargar",
  "cemento": "Cemento",
  "ladrillo": "Ladrillo",
  "acero": "Acero",
  "madera": "Madera",
  "dinero": "Dinero",
  "calendario": "Fecha",
  "seguro": "Seguro",
  "informes": "Informes",
  "alerta": "Notificaciones",
  "noche": "Noche",
  "dia": "Día",
  "comercio": "Comercio",
  "industria": "Industria",
  "parque": "Parque",
  "hospital": "Hospital",
  "policia": "Policía",
  "mafia": "Mafia",
  "ladron": "Ladrón",
  "robo": "Botín",
  "play": "Reanudar",
  "pausa": "Pausa"
};

export function IllustratedIcon({
  name,
  size = 36,
  alt = '',
}: {
  name: IllustratedIconName;
  size?: number;
  alt?: string;
}) {
  // El nombre accesible de una accion procede del boton, no de la imagen.
  return <img
    className="ll-art-icon"
    src={`${BASE}/icons/svg/${name}.svg`}
    width={size}
    height={size}
    alt={alt}
    aria-hidden={alt === '' ? true : undefined}
    decoding="async"
    draggable={false}
  />;
}

export function IllustratedCharacter({
  name,
  variant = 'portrait',
  width = 140,
  alt = '',
}: {
  name: IllustratedCharacterName;
  variant?: 'portrait' | 'fullBody';
  width?: number;
  alt?: string;
}) {
  const path = variant === 'portrait' ? `characters/portraits/${name}.png` : `characters/${name}.png`;
  return <img
    className="ll-art-avatar"
    src={`${BASE}/${path}`}
    width={width}
    alt={alt}
    aria-hidden={alt === '' ? true : undefined}
    draggable={false}
    decoding="async"
  />;
}
export function iconAccessibleLabel(name: IllustratedIconName) {return ICON_LABELS[name];}
