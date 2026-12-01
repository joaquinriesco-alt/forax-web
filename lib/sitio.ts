// Datos del sitio que se editan en la intranet (logo, correo, WhatsApp, agenda y redes).
// Tipos y formato, sin leer archivos: lo pueden usar el servidor y el navegador.
import { SITIO } from './site';

export type LogoSitio = { archivo: string; w: number; h: number };

/** Qué versión del logo: para fondo blanco o gris claro, o para fondo oscuro. */
export type Fondo = 'claro' | 'oscuro';

export type Sitio = {
  email: string;
  /** Solo dígitos, con código de país: 56992180727. Es también el teléfono. */
  whatsapp: string;
  agenda: string;
  linkedin: string;
  instagram: string;
  /** Logo para fondo claro (encabezado, pie, intranet, PDF). PNG en DATA_DIR/marca. Sin logo, va la marca de texto "FORAX.". */
  logo: LogoSitio | null;
  /** Logo para fondo oscuro (franja azul al final de cada página). Sin logo, va "FORAX." en blanco. */
  logoOscuro: LogoSitio | null;
};

export type DatosSitio = Sitio & {
  telefono: string;
  telefonoHref: string;
  whatsappHref: string;
  logoSrc: string | null;
  logoOscuroSrc: string | null;
};

export const SITIO_INICIAL: Sitio = {
  email: SITIO.email,
  whatsapp: SITIO.whatsapp.replace(/\D/g, ''),
  agenda: SITIO.agenda,
  linkedin: SITIO.linkedin,
  instagram: SITIO.instagram,
  logo: null,
  logoOscuro: null,
};

/** +56 9 9218 0727 para celulares chilenos; +56 2 2345 6789 para fijos; si no, +dígitos. */
export function formatearTelefono(d: string): string {
  if (/^569\d{8}$/.test(d)) return `+56 9 ${d.slice(3, 7)} ${d.slice(7)}`;
  if (/^562\d{8}$/.test(d)) return `+56 2 ${d.slice(3, 7)} ${d.slice(7)}`;
  return `+${d}`;
}

/** Deja el número como solo dígitos con código de país. Un celular chileno de 9 dígitos recibe el 56. */
export function normalizarWhatsapp(v: string): string {
  let d = v.replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (/^9\d{8}$/.test(d)) d = `56${d}`;
  return d;
}

export function completarSitio(s: Sitio): DatosSitio {
  return {
    ...s,
    telefono: formatearTelefono(s.whatsapp),
    telefonoHref: `tel:+${s.whatsapp}`,
    whatsappHref: `https://wa.me/${s.whatsapp}`,
    logoSrc: s.logo ? `/media/marca/${s.logo.archivo}` : null,
    logoOscuroSrc: s.logoOscuro ? `/media/marca/${s.logoOscuro.archivo}` : null,
  };
}
