// Radar comercial de la intranet: novedades (señales de los radares) y acciones por hacer.
//
// Vive en la misma carpeta de datos que el contenido de la web (DATA_DIR):
//   radar.json           estado actual
//   historial-radar/     copia de cada versión anterior (las últimas 100)
//   radar-adjuntos/      PDF y fotos originales de las noticias subidas
//
// La primera vez que arranca sin radar.json, carga el radar inicial de
// content/radar-semilla.enc, que va cifrado porque el repositorio es público. La clave está
// en la variable RADAR_CLAVE (ver scripts/radar_semilla.mjs). Sin clave, parte vacío.
//
// content/radar-agregar.enc (mismo formato y clave) sirve para sumar novedades y acciones
// a un radar que ya existe, sin tocar lo que hay: cada una se agrega una sola vez, aunque
// después se borre.
// Solo se usa en el servidor.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { conBloqueo, DATA_DIR } from './contenido';
import { ARCHIVO_ADJUNTO, borrarAdjuntos } from './radar-adjuntos';
import {
  ESTADOS,
  FITS,
  RADARES,
  TIPOS_ACCION,
  type Accion,
  type Adjunto,
  type CamposAccion,
  type CamposNovedad,
  type DatosRadar,
  type Novedad,
} from './radar-tipos';

export class ErrorRadar extends Error {}

const ARCHIVO = path.join(DATA_DIR, 'radar.json');
const HISTORIAL = path.join(DATA_DIR, 'historial-radar');
const MAX_HISTORIAL = 100;
const SEMILLA = path.join(process.cwd(), 'content', 'radar-semilla.enc');
const AGREGAR = path.join(process.cwd(), 'content', 'radar-agregar.enc');

// ------------------------------------------------------------------ limpieza de campos

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : '');
const linea = (v: unknown, max: number) => texto(v, max).replace(/\s*\n\s*/g, ' ');
const de = <T extends string>(lista: readonly T[], v: unknown, defecto: T): T => (lista.includes(v as T) ? (v as T) : defecto);
const fechaValida = (v: unknown) => (typeof v === 'string' && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(v.trim()) ? v.trim() : '');
function enlace(v: unknown): string {
  const s = linea(v, 500);
  if (!s) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}
const IDS_RADAR = RADARES.map((r) => r.id);

function aplicarNovedad(n: Novedad, c: CamposNovedad) {
  if (c.radar !== undefined) n.radar = de(IDS_RADAR, c.radar, n.radar);
  if (c.titulo !== undefined) n.titulo = linea(c.titulo, 160);
  if (c.empresa !== undefined) n.empresa = linea(c.empresa, 80);
  if (c.detalle !== undefined) n.detalle = texto(c.detalle, 3000);
  if (c.monto !== undefined) n.monto = linea(c.monto, 120);
  if (c.fit !== undefined) n.fit = de(FITS, c.fit, n.fit);
  if (c.fecha !== undefined) n.fecha = fechaValida(c.fecha);
  if (c.fuente !== undefined) n.fuente = enlace(c.fuente);
  if (c.texto !== undefined) n.texto = texto(c.texto, 40000);
  if (c.estado !== undefined) n.estado = de(ESTADOS, c.estado, n.estado);
}

function adjuntosValidos(v: unknown): Adjunto[] {
  if (!Array.isArray(v)) return [];
  const r: Adjunto[] = [];
  for (const x of v) {
    const o = (x ?? {}) as Partial<Adjunto>;
    if (typeof o.archivo !== 'string' || !ARCHIVO_ADJUNTO.test(o.archivo) || r.some((y) => y.archivo === o.archivo)) continue;
    r.push({
      archivo: o.archivo,
      nombre: linea(o.nombre, 120) || o.archivo,
      tipo: o.archivo.endsWith('.pdf') ? 'pdf' : 'imagen',
      bytes: typeof o.bytes === 'number' && o.bytes > 0 ? Math.round(o.bytes) : 0,
    });
  }
  return r.slice(0, 12);
}


function aplicarAccion(a: Accion, c: CamposAccion, novedades: Novedad[]) {
  if (c.tipo !== undefined) a.tipo = de(TIPOS_ACCION, c.tipo, a.tipo);
  if (c.texto !== undefined) a.texto = linea(c.texto, 300);
  if (c.quien !== undefined) a.quien = linea(c.quien, 120);
  if (c.vence !== undefined) a.vence = /^\d{4}-\d{2}-\d{2}$/.test(fechaValida(c.vence)) ? fechaValida(c.vence) : '';
  if (c.notas !== undefined) a.notas = texto(c.notas, 8000);
  // `novedad` (una sola) es el formato antiguo; `novedades` manda si vienen los dos.
  const pedidas = c.novedades !== undefined ? c.novedades : c.novedad !== undefined ? (c.novedad ? [c.novedad] : []) : undefined;
  if (pedidas !== undefined) {
    const lista = Array.isArray(pedidas) ? pedidas : [];
    a.novedades = lista.filter((id, i): id is string => typeof id === 'string' && lista.indexOf(id) === i && novedades.some((n) => n.id === id)).slice(0, 30);
  }
  if (c.hecha !== undefined && !!c.hecha !== a.hecha) {
    a.hecha = !!c.hecha;
    a.hechaEn = a.hecha ? new Date().toISOString() : null;
  }
}

const nuevoId = () => crypto.randomBytes(6).toString('base64url');

function novedadVacia(): Novedad {
  return {
    id: nuevoId(),
    radar: 'expansion',
    titulo: '',
    empresa: '',
    detalle: '',
    monto: '',
    fit: 'medio',
    fecha: '',
    fuente: '',
    texto: '',
    adjuntos: [],
    estado: 'nueva',
    creada: new Date().toISOString(),
  };
}

function accionVacia(): Accion {
  return {
    id: nuevoId(),
    tipo: 'Contactar',
    texto: '',
    quien: '',
    vence: '',
    hecha: false,
    hechaEn: null,
    novedades: [],
    notas: '',
    creada: new Date().toISOString(),
  };
}

/** Deja cualquier JSON (la semilla o un archivo editado a mano) con la forma correcta. */
function normalizar(bruto: unknown, otrasNovedades: Novedad[] = []): DatosRadar {
  const b = (bruto && typeof bruto === 'object' ? bruto : {}) as { rev?: unknown; novedades?: unknown; acciones?: unknown; importados?: unknown };
  const novedades: Novedad[] = [];
  for (const x of Array.isArray(b.novedades) ? b.novedades : []) {
    const n = novedadVacia();
    const o = (x ?? {}) as Partial<Novedad>;
    if (typeof o.id === 'string' && /^[\w-]{4,40}$/.test(o.id) && !novedades.some((y) => y.id === o.id)) n.id = o.id;
    if (typeof o.creada === 'string' && !Number.isNaN(Date.parse(o.creada))) n.creada = o.creada;
    aplicarNovedad(n, o);
    n.adjuntos = adjuntosValidos(o.adjuntos);
    novedades.push(n);
  }
  const acciones: Accion[] = [];
  for (const x of Array.isArray(b.acciones) ? b.acciones : []) {
    const a = accionVacia();
    const o = (x ?? {}) as Partial<Accion>;
    if (typeof o.id === 'string' && /^[\w-]{4,40}$/.test(o.id) && !acciones.some((y) => y.id === o.id)) a.id = o.id;
    if (typeof o.creada === 'string' && !Number.isNaN(Date.parse(o.creada))) a.creada = o.creada;
    aplicarAccion(a, o, [...novedades, ...otrasNovedades]);
    if (a.hecha && typeof o.hechaEn === 'string' && !Number.isNaN(Date.parse(o.hechaEn))) a.hechaEn = o.hechaEn;
    acciones.push(a);
  }
  const rev = typeof b.rev === 'number' && Number.isFinite(b.rev) && b.rev > 0 ? Math.floor(b.rev) : 0;
  const importados = Array.isArray(b.importados) ? b.importados.filter((x): x is string => typeof x === 'string').slice(-5000) : [];
  return { version: 1, rev, novedades, acciones, importados };
}

// ------------------------------------------------------------------ lectura y escritura

let cache: { mtime: number; datos: DatosRadar } | null = null;

export function leerRadar(): DatosRadar {
  sembrarSiFalta();
  aplicarAgregados();
  const mtime = fs.statSync(ARCHIVO).mtimeMs;
  if (cache && cache.mtime === mtime) return cache.datos;
  const datos = normalizar(JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')));
  cache = { mtime, datos };
  return datos;
}

function guardarRadar(d: DatosRadar) {
  d.rev = (d.rev || 0) + 1;
  fs.mkdirSync(HISTORIAL, { recursive: true });
  if (fs.existsSync(ARCHIVO)) {
    const marca = new Date().toISOString().replace(/[:.]/g, '-');
    fs.copyFileSync(ARCHIVO, path.join(HISTORIAL, `${marca}.json`));
    const viejos = fs.readdirSync(HISTORIAL).sort();
    for (const f of viejos.slice(0, Math.max(0, viejos.length - MAX_HISTORIAL))) fs.unlinkSync(path.join(HISTORIAL, f));
  }
  const tmp = `${ARCHIVO}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(d, null, 1));
  fs.renameSync(tmp, ARCHIVO); // atómico
  cache = null;
}

function sembrarSiFalta() {
  if (fs.existsSync(ARCHIVO)) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  let datos: DatosRadar = { version: 1, rev: 0, novedades: [], acciones: [], importados: [] };
  const clave = process.env.RADAR_CLAVE?.trim();
  if (clave && fs.existsSync(SEMILLA)) {
    try {
      datos = normalizar(JSON.parse(descifrarSemilla(fs.readFileSync(SEMILLA, 'utf8'), clave)));
      console.log(`Radar inicial cargado: ${datos.novedades.length} novedades y ${datos.acciones.length} acciones.`);
    } catch (e) {
      console.error('No se pudo leer content/radar-semilla.enc con RADAR_CLAVE; el radar parte vacío.', e);
    }
  }
  guardarRadar(datos);
}

// Una vez por arranque del servidor: los archivos de content/ solo cambian con un deploy.
let agregadosRevisados = false;

function aplicarAgregados() {
  if (agregadosRevisados) return;
  agregadosRevisados = true;
  const clave = process.env.RADAR_CLAVE?.trim();
  if (!clave || !fs.existsSync(AGREGAR)) return;
  try {
    const d = fs.existsSync(ARCHIVO) ? normalizar(JSON.parse(fs.readFileSync(ARCHIVO, 'utf8'))) : normalizar({});
    const extra = normalizar(JSON.parse(descifrarSemilla(fs.readFileSync(AGREGAR, 'utf8'), clave)), d.novedades);
    const ya = new Set([...d.importados, ...d.novedades.map((n) => n.id), ...d.acciones.map((a) => a.id)]);
    const novedades = extra.novedades.filter((n) => !ya.has(n.id));
    const acciones = extra.acciones.filter((a) => !ya.has(a.id));
    if (!novedades.length && !acciones.length) return;
    d.novedades.unshift(...novedades);
    d.acciones.push(...acciones);
    d.importados.push(...novedades.map((n) => n.id), ...acciones.map((a) => a.id));
    guardarRadar(d);
    console.log(`Radar: se agregaron ${novedades.length} novedades y ${acciones.length} acciones de content/radar-agregar.enc.`);
  } catch (e) {
    console.error('No se pudo leer content/radar-agregar.enc con RADAR_CLAVE.', e);
  }
}

/** Formato de scripts/radar_semilla.mjs: base64 de [iv 12 bytes][etiqueta 16 bytes][gzip cifrado]. */
function descifrarSemilla(texto64: string, clave64: string): string {
  const b = Buffer.from(texto64.trim(), 'base64');
  const k = Buffer.from(clave64, 'base64url');
  if (k.length !== 32 || b.length < 29) throw new Error('Clave o archivo con largo incorrecto.');
  const d = crypto.createDecipheriv('aes-256-gcm', k, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return zlib.gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])).toString('utf8');
}

// ------------------------------------------------------------------ cambios

function cambiar<T>(fn: (d: DatosRadar) => T): Promise<{ radar: DatosRadar; resultado: T }> {
  return conBloqueo(() => {
    const d = structuredClone(leerRadar());
    const resultado = fn(d);
    guardarRadar(d);
    return { radar: leerRadar(), resultado };
  });
}

function novedadDe(d: DatosRadar, id: string): Novedad {
  const n = d.novedades.find((x) => x.id === id);
  if (!n) throw new ErrorRadar('Esa novedad ya no existe.');
  return n;
}

function accionDe(d: DatosRadar, id: string): Accion {
  const a = d.acciones.find((x) => x.id === id);
  if (!a) throw new ErrorRadar('Esa acción ya no existe.');
  return a;
}

/**
 * Crea una novedad arriba de la lista. Con `accion`, queda vinculada a esa acción (y como ya
 * se está trabajando, entra como revisada).
 */
export function crearNovedad(campos: CamposNovedad = {}, extra: { adjuntos?: Adjunto[]; accion?: string } = {}) {
  return cambiar((d) => {
    const a = extra.accion ? accionDe(d, extra.accion) : null;
    const n = novedadVacia();
    aplicarNovedad(n, campos);
    n.adjuntos = adjuntosValidos(extra.adjuntos);
    d.novedades.unshift(n);
    if (a) {
      a.novedades.push(n.id);
      n.estado = 'revisada';
    }
    return n.id;
  });
}

export function editarNovedad(id: string, campos: CamposNovedad) {
  return cambiar((d) => aplicarNovedad(novedadDe(d, id), campos));
}

/** Borra la novedad y sus adjuntos. Sus acciones se mantienen, sin el vínculo. */
export async function borrarNovedad(id: string) {
  let adjuntos: Adjunto[] = [];
  const r = await cambiar((d) => {
    adjuntos = novedadDe(d, id).adjuntos;
    d.novedades = d.novedades.filter((n) => n.id !== id);
    for (const a of d.acciones) a.novedades = a.novedades.filter((x) => x !== id);
  });
  borrarAdjuntos(adjuntos.map((x) => x.archivo));
  return r;
}

/** Las novedades nuevas que se vinculan a una acción pasan a revisadas. */
function marcarRevisadas(d: DatosRadar, ids: string[]) {
  for (const n of d.novedades) if (ids.includes(n.id) && n.estado === 'nueva') n.estado = 'revisada';
}

/** Crea una acción. */
export function crearAccion(campos: CamposAccion = {}) {
  return cambiar((d) => {
    const a = accionVacia();
    aplicarAccion(a, campos, d.novedades);
    d.acciones.push(a);
    marcarRevisadas(d, a.novedades);
    return a.id;
  });
}

export function editarAccion(id: string, campos: CamposAccion) {
  return cambiar((d) => {
    const a = accionDe(d, id);
    const antes = [...a.novedades];
    aplicarAccion(a, campos, d.novedades);
    marcarRevisadas(d, a.novedades.filter((x) => !antes.includes(x)));
  });
}

/** Para la ruta de adjuntos: el adjunto existe en alguna novedad. */
export function buscarAdjunto(archivo: string): Adjunto | undefined {
  for (const n of leerRadar().novedades) {
    const x = n.adjuntos.find((y) => y.archivo === archivo);
    if (x) return x;
  }
  return undefined;
}

export function borrarAccion(id: string) {
  return cambiar((d) => {
    accionDe(d, id);
    d.acciones = d.acciones.filter((a) => a.id !== id);
  });
}

/** Fecha de hoy en Santiago, AAAA-MM-DD. */
export function hoySantiago(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());
}
