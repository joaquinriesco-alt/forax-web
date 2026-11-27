// Contenido editable desde la intranet: obras con fotos, logos y portada del inicio.
//
// Vive en una carpeta de datos (DATA_DIR) fuera del código:
//   contenido.json         estado actual
//   historial/*.json       copia de cada versión anterior (las últimas 60)
//   fotos/<obra>/<id>-<ancho>.webp
//   logos/<archivo>.png
//   og/<obra>-<foto>.jpg   imagen al compartir el link
//   posts/<obra>-<foto>.jpg imagen 4:5 para LinkedIn e Instagram
//
// La primera vez que arranca, copia el contenido inicial que viene con el código
// (content/destacadas.json, content/logos.json y las imágenes de public/).
// Solo se usa en el servidor.
import fs from 'node:fs';
import path from 'node:path';
import { obras, type Destacada, type Foto, type Logo } from './obras';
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

export type Contenido = {
  version: 1;
  obras: ObraGuardada[];
  logos: Logo[];
  portada: Portada | null;
};

// ------------------------------------------------------------------ lectura

let cache: { mtime: number; datos: Contenido } | null = null;

export function leerContenido(): Contenido {
  sembrarSiFalta();
  const mtime = fs.statSync(ARCHIVO).mtimeMs;
  if (cache && cache.mtime === mtime) return cache.datos;
  const datos = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')) as Contenido;
  cache = { mtime, datos };
  return datos;
}

const porN = new Map(obras.map((o) => [o.n, o]));

/** Agrega a una obra guardada los datos que salen del registro: años, m², plazo, etapas. */
export function completar(o: ObraGuardada): Destacada {
  const filas = o.registro.map((n) => porN.get(n)).filter((f): f is NonNullable<typeof f> => !!f);
  const anios = [...new Set(filas.map((f) => f.anio))].sort((a, b) => a - b);
  return {
    ...o,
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
  return leerContenido()
    .obras.filter((o) => o.visible && o.fotos.length > 0)
    .map(completar);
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

/** Foto grande del inicio. Si la elegida ya no existe, usa la primera foto de la primera obra. */
export function portada(): { obra: Destacada; foto: Foto } | null {
  const ds = destacadas();
  const p = leerContenido().portada;
  if (p) {
    const obra = ds.find((d) => d.slug === p.slug);
    const foto = obra?.fotos.find((f) => f.id === p.foto);
    if (obra && foto) return { obra, foto };
  }
  return ds[0] ? { obra: ds[0], foto: ds[0].fotos[0] } : null;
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

  const primera = obrasIniciales[0];
  guardarContenido({
    version: 1,
    obras: obrasIniciales,
    logos: logosIniciales,
    portada: primera ? { slug: primera.slug, foto: primera.fotos[0].id } : null,
  });
}
