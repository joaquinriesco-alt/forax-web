// Radar comercial: tipos y listas que comparten el servidor y el navegador (sin datos adentro).

export const RADARES = [
  { id: 'expansion', nombre: 'Expansión' },
  { id: 'brokers', nombre: 'Brokers' },
  { id: 'permisos', nombre: 'Permisos' },
  { id: 'arquitectos', nombre: 'Arquitectos' },
] as const;
export type RadarId = (typeof RADARES)[number]['id'];

export const FITS = ['alto', 'medio', 'bajo'] as const;
export type Fit = (typeof FITS)[number];

export const ESTADOS = ['nueva', 'revisada', 'descartada'] as const;
export type Estado = (typeof ESTADOS)[number];

export const TIPOS_ACCION = ['Llamar', 'Escribir', 'Contactar', 'Reunión', 'Buscar', 'Revisar'] as const;
export type TipoAccion = (typeof TIPOS_ACCION)[number];

export type Novedad = {
  id: string;
  radar: RadarId;
  titulo: string;
  empresa: string;
  detalle: string;
  /** Ticket, presupuesto o tamaño, como texto libre: "610 MM", "~1.000 m²". */
  monto: string;
  fit: Fit;
  /** Fecha de la señal: AAAA-MM-DD, AAAA-MM o vacío. */
  fecha: string;
  /** Enlace a la fuente (http/https) o vacío. */
  fuente: string;
  estado: Estado;
  creada: string;
};

export type Accion = {
  id: string;
  tipo: TipoAccion;
  texto: string;
  /** Con quién: persona, empresa o ambos. */
  quien: string;
  /** Para cuándo: AAAA-MM-DD o vacío. */
  vence: string;
  hecha: boolean;
  hechaEn: string | null;
  /** Novedad de la que salió, si salió de una. */
  novedad: string | null;
  creada: string;
};

export type DatosRadar = {
  version: 1;
  /** Sube en 1 con cada cambio guardado: el navegador se queda con la versión más nueva. */
  rev: number;
  novedades: Novedad[];
  acciones: Accion[];
  /** Ids ya agregados desde content/radar-agregar.enc: no se vuelven a agregar aunque se borren. */
  importados: string[];
};

export type CamposNovedad = Partial<Omit<Novedad, 'id' | 'creada'>>;
export type CamposAccion = Partial<Omit<Accion, 'id' | 'creada' | 'hechaEn'>>;
