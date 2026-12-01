// Tipos y utilidades sin estado. Los datos (registro, fichas, logos, portada) viven en
// lib/contenido.ts y se editan desde la intranet.
import type { Foto, Logo } from './tipos';
export type { Foto, Logo } from './tipos';
export { fotoSrc, fotoSrcSet, logoSrc, ogSrc } from './rutas';

export type Obra = {
  n: number;
  cliente: string;
  clienteSlug: string;
  rubro: string;
  tipo: string;
  tipoPlanilla: string;
  trabajo: string;
  anio: number;
  mes: number;
  m2: number | null;
  comuna: string;
  plazoDias: number | null;
};


export type Destacada = {
  slug: string;
  titulo: string;
  cliente: string;
  clienteSlug: string;
  tipo: string;
  ubicacion: string;
  comuna: string;
  anio: number;
  anios: number[];
  m2: number;
  plazoDias: number | null;
  etapas: { trabajo: string; anio: number; m2: number | null; plazoDias: number | null }[];
  alcance: string[];
  fotos: Foto[];
  registro: number[];
  visible: boolean;
};


/** Registro del más reciente al más antiguo. */
export function recientes(filas: Obra[]): Obra[] {
  return [...filas].sort((a, b) => b.anio - a.anio || b.mes - a.mes || b.n - a.n);
}

export function miles(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function mediana(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function resumen(filas: Obra[]) {
  const clientes = new Set(filas.map((o) => o.cliente));
  const plazos = filas.filter((o) => o.plazoDias).map((o) => o.plazoDias as number);
  return {
    obras: filas.length,
    m2: filas.reduce((s, o) => s + (o.m2 ?? 0), 0),
    clientes: clientes.size,
    comunas: new Set(filas.map((o) => o.comuna).filter((c) => c !== 'Varias')).size,
    plazoMediano: plazos.length ? mediana(plazos) : 0,
    desde: filas.length ? Math.min(...filas.map((o) => o.anio)) : 0,
    hasta: filas.length ? Math.max(...filas.map((o) => o.anio)) : 0,
  };
}

export type Totales = ReturnType<typeof resumen>;

export type ClienteResumen = { cliente: string; slug: string; obras: number; desde: number; hasta: number };

export function clientesDe(filas: Obra[]): ClienteResumen[] {
  const mapa = new Map<string, ClienteResumen>();
  for (const o of filas) {
    const c = mapa.get(o.cliente);
    if (c) {
      c.obras += 1;
      c.desde = Math.min(c.desde, o.anio);
      c.hasta = Math.max(c.hasta, o.anio);
    } else {
      mapa.set(o.cliente, { cliente: o.cliente, slug: o.clienteSlug, obras: 1, desde: o.anio, hasta: o.anio });
    }
  }
  return [...mapa.values()].sort((a, b) => b.obras - a.obras || b.hasta - a.hasta);
}

/** Obras hechas para clientes que contrataron a Forax más de una vez. */
export function obrasQueRepiten(filas: Obra[]): number {
  return clientesDe(filas)
    .filter((c) => c.obras > 1)
    .reduce((s, c) => s + c.obras, 0);
}

/** Redondea hacia abajo y agrega "+" (150+, 75.000+). Así la cifra nunca promete más de lo que hay. */
export function aproximado(n: number, paso: number): string {
  const r = Math.floor(n / paso) * paso;
  if (r <= 0) return miles(n);
  return r === n ? miles(n) : `${miles(r)}+`;
}

/** Rubros del cliente (los del registro original). */
export const RUBROS = [
  'Bancos y servicios financieros',
  'Telecomunicaciones y tecnología',
  'Servicios profesionales',
  'Educación',
  'Retail y consumo',
] as const;

export const TIPOS = [
  'Sucursales bancarias',
  'Oficinas corporativas',
  'Educación / institucional',
  'Retail y tiendas',
] as const;

export type Servicio = {
  slug: string;
  tipo: string;
  nombre: string;
  titular: string;
  bajada: string;
  incluye: string[];
};

export const servicios: Servicio[] = [
  {
    slug: 'oficinas-corporativas',
    tipo: 'Oficinas corporativas',
    nombre: 'Oficinas corporativas',
    titular: 'Habilitación de oficinas corporativas',
    bajada:
      'Habilitamos y remodelamos pisos completos para empresas que no pueden detener su operación: estudios de abogados, casas matrices de bancos y oficinas regionales.',
    incluye: [
      'Pisos corporativos completos',
      'Salas de directorio y de reuniones',
      'Recepciones y accesos',
      'Tabiquería, cielos, pintura y alfombra',
      'Carpintería y mobiliario',
      'Remodelación por etapas con la oficina en uso',
    ],
  },
  {
    slug: 'sucursales-bancarias',
    tipo: 'Sucursales bancarias',
    nombre: 'Sucursales bancarias',
    titular: 'Habilitación y remodelación de sucursales bancarias',
    bajada:
      'Es lo que más hemos construido. Sucursales nuevas y remodelaciones para Scotiabank, Itaú, Santander, BCI y otros bancos, de Coquimbo a Puerto Montt, bajo el estándar de marca de cada uno.',
    incluye: [
      'Habilitación de sucursales nuevas',
      'Remodelación de sucursales en operación',
      'Estándares de marca replicados en muchos puntos',
      'Fachadas, cielos, iluminación y mobiliario de marca',
      'Trabajos nocturnos y de fin de semana',
      'Coordinación con el administrador del edificio o mall',
    ],
  },
  {
    slug: 'locales-comerciales',
    tipo: 'Retail y tiendas',
    nombre: 'Locales comerciales',
    titular: 'Habilitación de locales comerciales y tiendas',
    bajada:
      'Tiendas en mall y locales a la calle para marcas que necesitan abrir en fecha. Trabajamos con el manual de marca y las exigencias de cada centro comercial.',
    incluye: [
      'Tiendas en mall y locales a la calle',
      'Aperturas en serie para una misma marca',
      'Trabajos nocturnos en centros comerciales',
      'Coordinación con el mall y su reglamento de obras',
      'Mobiliario, iluminación y terminaciones de marca',
    ],
  },
];

export function slugDe(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function plazoTexto(dias: number | null): string {
  return dias ? `${dias} días` : '';
}

/** "a, b y c" */
export function enumerar(xs: string[]): string {
  if (xs.length <= 1) return xs.join('');
  return `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`;
}
