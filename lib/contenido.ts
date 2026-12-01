// Contenido editable desde la intranet: el registro de obras (el currículum), las fichas
// con fotos, los logos y las fotos de la portada del inicio.
//
// Vive en una carpeta de datos (DATA_DIR) fuera del código:
//   contenido.json         estado actual (version 2)
//   historial/*.json       copia de cada versión anterior (las últimas 60)
//   fotos/<obra>/<id>-<ancho>.webp
//   logos/<archivo>.png
//   og/<obra>-<foto>.jpg   imagen al compartir el link
//   posts/<obra>-<foto>.jpg imagen 4:5 para LinkedIn e Instagram
//
// La primera vez que arranca, copia el contenido inicial que viene con el código
// (content/obras.json, content/destacadas.json, content/logos.json y las imágenes de public/).
// Un contenido.json de la versión 1 (sin registro, con una sola portada) se migra solo.
// Solo se usa en el servidor.
import fs from 'node:fs';
import path from 'node:path';
import { clientesDe, obrasQueRepiten, recientes, resumen, type Destacada, type Foto, type Logo, type Obra } from './obras';
import { completarSitio, SITIO_INICIAL, type DatosSitio, type Sitio } from './sitio';
import registroSemilla from '@/content/obras.json';
import destacadasSemilla from '@/content/destacadas.json';
import logosSemilla from '@/content/logos.json';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(process.cwd(), 'datos'));
const ARCHIVO = path.join(DATA_DIR, 'contenido.json');
const PUBLICO = path.join(process.cwd(), 'public');

export type ObraGuardada = {
  slug: string;
  titulo: string;
  cliente: string;
  tipo: string;
  ubicacion: string;
  alcance: string[];
  registro: number[];
  fotos: Foto[];
  visible: boolean;
};

export type Portada = { slug: string; foto: string };

export const MAX_PORTADAS = 10;

export type Contenido = {
  version: 2;
  /** El registro de obras: una fila por obra entregada. Manda sobre todo lo demás. */
  registro: Obra[];
  /** Fichas: obras del registro (una o varias filas) con fotos y página en la web. */
  obras: ObraGuardada[];
  logos: Logo[];
  /** Fotos que van rotando en el inicio, en orden. */
  portadas: Portada[];
  /** Logo, correo, WhatsApp, agenda y redes. Si falta, valen los de lib/site.ts. */
  sitio?: Sitio;
};

// ------------------------------------------------------------------ lectura

let cache: { mtime: number; datos: Contenido } | null = null;

export function leerContenido(): Contenido {
  sembrarSiFalta();
  const mtime = fs.statSync(ARCHIVO).mtimeMs;
  if (cache && cache.mtime === mtime) return cache.datos;
  const crudo = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'));
  if (crudo.version !== 2) {
    guardarContenido(migrar(crudo));
    return leerContenido();
  }
  const datos = crudo as Contenido;
  cache = { mtime, datos };
  return datos;
}

/** Versión 1 -> 2: el registro pasa del código al disco y la portada pasa a ser una lista. */
function migrar(v1: { obras?: ObraGuardada[]; logos?: Logo[]; portada?: Portada | null; registro?: Obra[]; portadas?: Portada[] }): Contenido {
  const obras = v1.obras ?? [];
  const portadas = v1.portadas ?? (v1.portada ? [v1.portada] : []);
  if (portadas.length < 4) {
    // Para que la rotación funcione desde el primer día: completa con la primera foto de las primeras fichas.
    for (const o of obras) {
      if (portadas.length >= 4) break;
      if (o.visible && o.fotos[0] && !portadas.some((p) => p.slug === o.slug)) portadas.push({ slug: o.slug, foto: o.fotos[0].id });
    }
  }
  return { version: 2, registro: v1.registro ?? (registroSemilla as Obra[]), obras, logos: v1.logos ?? [], portadas };
}

// ------------------------------------------------------------------ datos del sitio

/** Logo, correo, WhatsApp y enlaces tal como se muestran en toda la web. */
export function datosSitio(): DatosSitio {
  return completarSitio({ ...SITIO_INICIAL, ...(leerContenido().sitio ?? {}) });
}

// ------------------------------------------------------------------ registro

export function registro(): Obra[] {
  return leerContenido().registro;
}

/** Registro del más reciente al más antiguo. */
export function registroReciente(): Obra[] {
  return recientes(registro());
}

export function totales() {
  return resumen(registro());
}

export function clientes() {
  return clientesDe(registro());
}

/** Obras hechas para clientes que contrataron a Forax más de una vez. */
export function obrasDeClientesQueRepiten(): number {
  return obrasQueRepiten(registro());
}

const indices = new WeakMap<Obra[], Map<number, Obra>>();
function porN(filas: Obra[]): Map<number, Obra> {
  let m = indices.get(filas);
  if (!m) {
    m = new Map(filas.map((o) => [o.n, o]));
    indices.set(filas, m);
  }
  return m;
}

/** Agrega a una ficha los datos que salen del registro: cliente, años, m², plazo, etapas. */
export function completar(o: ObraGuardada, filasRegistro: Obra[] = registro()): Destacada {
  const indice = porN(filasRegistro);
  const filas = o.registro.map((n) => indice.get(n)).filter((f): f is Obra => !!f);
  const anios = [...new Set(filas.map((f) => f.anio))].sort((a, b) => a - b);
  return {
    ...o,
    cliente: filas[0]?.cliente ?? o.cliente,
    clienteSlug: filas[0]?.clienteSlug ?? '',
    comuna: filas[0]?.comuna ?? '',
    anio: anios[anios.length - 1] ?? 0,
    anios,
    m2: filas.reduce((s, f) => s + (f.m2 ?? 0), 0),
    plazoDias: filas.length === 1 ? filas[0].plazoDias : null,
    etapas: filas.map((f) => ({ trabajo: f.trabajo, anio: f.anio, m2: f.m2, plazoDias: f.plazoDias })),
  };
}

/** Obras que se muestran en la web: visibles y con al menos una foto, en el orden de la intranet. */
export function destacadas(): Destacada[] {
  const c = leerContenido();
  return c.obras.filter((o) => o.visible && o.fotos.length > 0).map((o) => completar(o, c.registro));
}

export function destacada(slug: string): Destacada | undefined {
  return destacadas().find((d) => d.slug === slug);
}

export function logosVisibles(): Logo[] {
  return leerContenido().logos.filter((l) => l.visible);
}

/** n de registro -> página con fotos, si existe. */
export function paginaPorRegistro(): Map<number, string> {
  return new Map(destacadas().flatMap((d) => d.registro.map((n) => [n, d.slug] as [number, string])));
}

export type FotoPortada = { obra: Destacada; foto: Foto };

/**
 * Fotos que rotan en el inicio, en el orden elegido. Solo cuentan las de fichas que se ven en la web.
 * Si no queda ninguna, usa la primera foto de la primera ficha.
 */
export function portadas(): FotoPortada[] {
  const ds = destacadas();
  const lista: FotoPortada[] = [];
  for (const p of leerContenido().portadas) {
    const obra = ds.find((d) => d.slug === p.slug);
    const foto = obra?.fotos.find((f) => f.id === p.foto);
    if (obra && foto) lista.push({ obra, foto });
  }
  if (!lista.length && ds[0]) lista.push({ obra: ds[0], foto: ds[0].fotos[0] });
  return lista;
}

/** La primera foto de la portada: la que se usa al compartir el link del sitio. */
export function portada(): FotoPortada | null {
  return portadas()[0] ?? null;
}

// ------------------------------------------------------------------ escritura

export function guardarContenido(c: Contenido) {
  fs.mkdirSync(path.join(DATA_DIR, 'historial'), { recursive: true });
  if (fs.existsSync(ARCHIVO)) {
    const marca = new Date().toISOString().replace(/[:.]/g, '-');
    fs.copyFileSync(ARCHIVO, path.join(DATA_DIR, 'historial', `${marca}.json`));
    const viejos = fs.readdirSync(path.join(DATA_DIR, 'historial')).sort();
    for (const f of viejos.slice(0, Math.max(0, viejos.length - 60))) {
      fs.unlinkSync(path.join(DATA_DIR, 'historial', f));
    }
  }
  const tmp = `${ARCHIVO}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(c, null, 1));
  fs.renameSync(tmp, ARCHIVO); // atómico: nunca queda un archivo a medio escribir
  cache = null;
}

// Una sola escritura a la vez, aunque lleguen dos pedidos juntos.
let cola: Promise<unknown> = Promise.resolve();
export function conBloqueo<T>(fn: () => Promise<T> | T): Promise<T> {
  const r = cola.then(fn, fn);
  cola = r.catch(() => undefined);
  return r;
}

// ------------------------------------------------------------------ semilla

function copiar(origen: string, destino: string) {
  if (!fs.existsSync(origen)) return;
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.copyFileSync(origen, destino);
}

function sembrarSiFalta() {
  if (fs.existsSync(ARCHIVO)) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });

  type FotoSemilla = { n: number; w: number; h: number; anchos: number[] };
  type ObraSemilla = Omit<ObraGuardada, 'fotos' | 'visible'> & { fotos: FotoSemilla[] };
  const obrasIniciales: ObraGuardada[] = (destacadasSemilla as unknown as ObraSemilla[]).map((d) => {
    for (const f of d.fotos) {
      for (const a of f.anchos) {
        copiar(path.join(PUBLICO, 'obras', d.slug, `${f.n}-${a}.webp`), path.join(DATA_DIR, 'fotos', d.slug, `${f.n}-${a}.webp`));
      }
      copiar(path.join(PUBLICO, 'posts', `${d.slug}-${f.n}.jpg`), path.join(DATA_DIR, 'posts', `${d.slug}-${f.n}.jpg`));
    }
    if (d.fotos[0]) {
      copiar(path.join(PUBLICO, 'og', `${d.slug}.jpg`), path.join(DATA_DIR, 'og', `${d.slug}-${d.fotos[0].n}.jpg`));
    }
    return {
      slug: d.slug,
      titulo: d.titulo,
      cliente: d.cliente,
      tipo: d.tipo,
      ubicacion: d.ubicacion,
      alcance: d.alcance,
      registro: d.registro,
      fotos: d.fotos.map((f) => ({ id: String(f.n), w: f.w, h: f.h, anchos: f.anchos })),
      visible: true,
    };
  });

  type LogoSemilla = { slug: string; nombre: string; cliente: string; w: number; h: number };
  const logosIniciales: Logo[] = (logosSemilla as LogoSemilla[]).map((l) => {
    copiar(path.join(PUBLICO, 'logos', `${l.slug}.png`), path.join(DATA_DIR, 'logos', `${l.slug}.png`));
    return { ...l, archivo: `${l.slug}.png`, visible: true };
  });

  guardarContenido({
    version: 2,
    registro: registroSemilla as Obra[],
    obras: obrasIniciales,
    logos: logosIniciales,
    portadas: obrasIniciales
      .filter((o) => o.fotos[0])
      .slice(0, 4)
      .map((o) => ({ slug: o.slug, foto: o.fotos[0].id })),
  });
}
