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
  /** Nota completa (texto pegado o sacado del PDF o la foto). El detalle es el resumen. */
  texto: string;
  /** PDF o fotos originales de la noticia. */
  adjuntos: Adjunto[];
  estado: Estado;
  creada: string;
};

export type Adjunto = {
  /** Nombre del archivo guardado en DATA_DIR/radar-adjuntos. */
  archivo: string;
  /** Nombre original, para mostrarlo. */
  nombre: string;
  tipo: 'pdf' | 'imagen';
  bytes: number;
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
  /** Noticias y reportajes vinculados (ids de novedades), en el orden en que se agregaron. */
  novedades: string[];
  /** Notas propias para tener a mano al llamar. */
  notas: string;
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

export type CamposNovedad = Partial<Omit<Novedad, 'id' | 'creada' | 'adjuntos'>>;
/** `novedad` es el campo antiguo (una sola noticia por acción); se sigue aceptando al leer. */
export type CamposAccion = Partial<Omit<Accion, 'id' | 'creada' | 'hechaEn'>> & { novedad?: string | null };

/** Lo que se le puede pedir a la IA sobre una noticia (además de un pedido libre). */
export const TAREAS_IA = [
  { id: 'linkedin', nombre: 'Mensaje LinkedIn' },
  { id: 'mail', nombre: 'Mail en frío' },
  { id: 'llamada', nombre: 'Guion de llamada' },
  { id: 'preguntas', nombre: 'Preguntas para la reunión' },
] as const;
export type TareaIA = (typeof TAREAS_IA)[number]['id'] | 'libre';

/** Dirección para abrir un adjunto (con sesión). */
export const urlAdjunto = (archivo: string) => `/api/intranet/radar/adjunto/${archivo}/`;
