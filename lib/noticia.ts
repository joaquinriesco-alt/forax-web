// Convierte una noticia pegada (enlace, texto o ambos) en los campos de una novedad.
// Si hay enlace, lee el título, la bajada y la fecha de la página. Lo que no encuentra lo
// deja vacío para completarlo a mano. Solo servidor.
import dns from 'node:dns/promises';
import net from 'node:net';
import type { CamposNovedad, RadarId } from './radar-tipos';

const URL_RE = /https?:\/\/[^\s<>"'`)\]]+/i;
const MAX_HTML = 1_500_000;
const ESPERA_MS = 8000;

type Meta = { titulo?: string; descripcion?: string; fecha?: string; sitio?: string };

export type OpcionesNoticia = {
  /** El texto viene de un PDF o una foto: se limpia más y solo se sigue un enlace si es de un medio. */
  archivo?: boolean;
};

export async function leerNoticia(entrada: string, hoy: string, op: OpcionesNoticia = {}): Promise<CamposNovedad> {
  const bruto = entrada.replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ').trim().slice(0, 60000);
  const url = op.archivo ? enlaceDeMedio(bruto) : primerEnlace(bruto);
  const sinEnlace = url && !op.archivo ? bruto.replace(url, ' ') : bruto;
  const parrafos = parrafosDe(sinEnlace);

  const meta = url ? await metadatos(url).catch(() => ({}) as Meta) : ({} as Meta);
  let titulo = meta.titulo || '';
  let cuerpo = parrafos;
  if (!titulo) {
    // En un archivo el titular puede venir después del nombre de la sección; en un texto pegado,
    // solo cuenta si es el primer párrafo y hay más texto después.
    const i = op.archivo ? parrafos.slice(0, 6).findIndex(esTitular) : parrafos.length > 1 && esTitular(parrafos[0]) && parrafos[0].length <= 140 ? 0 : -1;
    if (i >= 0) {
      titulo = parrafos[i].replace(/[.:]$/, '');
      cuerpo = [...parrafos.slice(0, i).filter((p) => p.length >= 80), ...parrafos.slice(i + 1)];
    } else {
      titulo = primeraFrase(sinEnlace) || tituloDeEnlace(url) || 'Noticia sin título';
    }
  }
  cuerpo = cuerpo.filter((p) => p !== titulo);
  const cuerpoTexto = cuerpo.join('\n\n');

  let detalle: string;
  let texto = '';
  if (cuerpoTexto.length <= 1500) {
    const partes = [meta.descripcion, cuerpoTexto].filter((p): p is string => !!p && p !== titulo);
    detalle = partes.filter((p, i) => !partes.some((q, j) => j !== i && q.length > p.length && q.includes(p))).join('\n\n');
  } else {
    texto = cuerpoTexto;
    detalle = meta.descripcion || resumen(cuerpo);
  }
  const todo = `${titulo}\n${detalle}\n${texto.slice(0, 8000)}`;

  return {
    radar: clasificar(todo),
    titulo: titulo.slice(0, 160),
    empresa: empresaProbable(titulo, todo),
    detalle,
    texto,
    monto: montoProbable(todo),
    fecha: meta.fecha || fechaEnTexto(parrafos.slice(0, 8).join('\n'), hoy) || hoy,
    fuente: url,
    fit: 'medio',
    estado: 'nueva',
  };
}

/**
 * Junta el texto de varias fotos o PDF de la misma nota, en orden. Si una captura repite el
 * final de la anterior (pasa al hacer scroll), no duplica ese pedazo.
 */
export function unirPaginas(textos: string[]): string {
  const salida: string[] = [];
  for (const t of textos) {
    for (const p of parrafosDe(t)) {
      const ult = salida[salida.length - 1];
      if (!ult) {
        salida.push(p);
        continue;
      }
      const recientes = salida.slice(-6);
      if (recientes.some((q) => q.includes(p)) || colaRepetida(p, recientes)) continue;
      const pegado = solapar(ult, p) ?? (p.startsWith(ult) ? p : null);
      if (pegado) salida[salida.length - 1] = pegado;
      else if (!/[.!?:”"»)…]$/.test(ult) && /^\p{Ll}/u.test(p)) salida[salida.length - 1] = `${ult} ${p}`;
      else salida.push(p);
    }
  }
  return salida.join('\n\n');
}

/**
 * La captura siguiente suele partir con una línea cortada por la mitad (sale ilegible) y después
 * repite texto que ya estaba. Si desde la segunda palabra en adelante el párrafo ya está, se omite.
 */
function colaRepetida(p: string, recientes: string[]): boolean {
  const palabras = p.split(' ');
  for (let i = 1; i <= Math.ceil(palabras.length / 2); i++) {
    if (palabras.length - i < 6) break;
    const cola = palabras.slice(i).join(' ');
    if (recientes.some((q) => q.includes(cola))) return true;
  }
  return false;
}

/** Si el final de `a` es el comienzo de `b` (4 palabras o más), los une sin repetir. */
function solapar(a: string, b: string): string | null {
  const pa = a.split(' ');
  const pb = b.split(' ');
  for (let k = Math.min(pa.length, pb.length, 80); k >= 4; k--) {
    if (pa.slice(-k).join(' ') === pb.slice(0, k).join(' ')) return [...pa, ...pb.slice(k)].join(' ');
  }
  return null;
}

// ------------------------------------------------------------------ párrafos

const RUIDO =
  /\b(suscr[ií]bete|suscribirse|inicia(r)? sesi[oó]n|compartir|escuchar (esta )?(nota|noticia)|ver m[aá]s|lee tambi[eé]n|te puede interesar|publicidad|newsletter|descarga la app|aceptar cookies|ir al contenido)\b/i;

function ruido(l: string): boolean {
  const t = l.trim();
  if (t.length < 3) return true;
  if (/^[\d\s%:.,·•|\-–—]+$/.test(t)) return true; // hora, batería, números sueltos
  if (/^(https?:\/\/|www\.)\S+$/i.test(t)) return true;
  return t.length < 60 && RUIDO.test(t);
}

/** Párrafos limpios: une las líneas cortadas de un mismo párrafo y saca el ruido de la pantalla. */
export function parrafosDe(texto: string): string[] {
  const salida: string[] = [];
  for (const bloque of texto.split(/\n\s*\n/)) {
    const lineas = bloque.split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter((l) => l && !ruido(l));
    let actual: string[] = [];
    for (const l of lineas) {
      const prev = actual[actual.length - 1];
      if (prev && /[.!?:;”"»)…]$/.test(prev) && !/^\p{Ll}/u.test(l)) {
        salida.push(unir(actual));
        actual = [];
      }
      actual.push(l);
    }
    if (actual.length) salida.push(unir(actual));
  }
  return salida.filter(Boolean);
}

function esTitular(p: string): boolean {
  const palabras = p.split(/\s+/).length;
  return (
    palabras >= 4 &&
    palabras <= 30 &&
    p.length >= 20 &&
    p.length <= 180 &&
    !/^por\s/i.test(p) &&
    !p.includes('@') &&
    !/^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)?\s*,?\s*\d{1,2}\s+de\s+\p{L}+/iu.test(p)
  );
}

/** Primeros párrafos de la nota, sin la firma, hasta unos 700 caracteres. */
function resumen(parrafos: string[]): string {
  let s = '';
  for (const p of parrafos) {
    if (/^por\s/i.test(p) && p.length < 160) continue;
    s = s ? `${s}\n\n${p}` : p;
    if (s.length >= 450) break;
  }
  if (s.length <= 900) return s;
  const corte = s.slice(0, 900);
  const fin = Math.max(corte.lastIndexOf('. '), corte.lastIndexOf('.\n'));
  return fin > 400 ? corte.slice(0, fin + 1) : `${corte.replace(/\s+\S*$/, '')}…`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** Primera fecha de publicación creíble en el texto (no futura, no de hace más de 3 años). */
export function fechaEnTexto(t: string, hoy: string): string {
  const [ah] = hoy.split('-').map(Number);
  const candidatas: string[] = [];
  const re1 = /(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+(?:de|del)\s+(\d{4,5})|\s+(\d{4,5}))?/gi;
  for (const m of t.matchAll(re1)) {
    const mes = m[2].toLowerCase() === 'setiembre' ? 9 : MESES.indexOf(m[2].toLowerCase()) + 1;
    const leido = m[3] || m[4] || '';
    // Sin año, o un año que el OCR leyó mal ("20726", o uno futuro): el año de hoy, o el anterior
    // si la fecha quedaría en el futuro.
    const dudoso = !leido || leido.length > 4 || Number(leido) > ah;
    let anio = dudoso ? ah : Number(leido);
    let f = iso(anio, mes, Number(m[1]));
    if (dudoso && f > hoy) f = iso(--anio, mes, Number(m[1]));
    candidatas.push(f);
  }
  for (const m of t.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d{2})\b/g)) candidatas.push(iso(Number(m[3]), Number(m[2]), Number(m[1])));
  const limite = iso(ah - 3, 1, 1);
  return candidatas.find((f) => f && f <= hoy && f >= limite) ?? '';
}

function iso(a: number, m: number, d: number): string {
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return '';
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCMonth() === m - 1 ? f.toISOString().slice(0, 10) : '';
}

const MEDIOS = /(^|\.)(df\.cl|emol\.com|latercera\.com|elmercurio\.com|lasegunda\.com|biobiochile\.cl|elmostrador\.cl|ex-ante\.cl|cooperativa\.cl|t13\.cl|24horas\.cl|cnnchile\.com|eldinamo\.cl|diarioestrategia\.cl|americaeconomia\.com|bloomberglinea\.com|reuters\.com|elpais\.com|theclinic\.cl|interferencia\.cl|pulso\.cl)$/i;

function primerEnlace(t: string): string {
  const m = t.match(URL_RE);
  return m ? m[0].replace(/[.,;:!?]+$/, '') : '';
}

/** En un PDF o una foto solo cuenta un enlace a un medio (el pie de página de la nota). */
function enlaceDeMedio(t: string): string {
  for (const m of t.matchAll(new RegExp(URL_RE.source, 'gi'))) {
    const u = m[0].replace(/[.,;:!?]+$/, '');
    try {
      if (MEDIOS.test(new URL(u).hostname)) return u;
    } catch {
      /* sigue */
    }
  }
  return '';
}

// ------------------------------------------------------------------ página

async function metadatos(direccion: string): Promise<Meta> {
  let actual = new URL(direccion);
  for (let saltos = 0; saltos < 4; saltos++) {
    await verificarDestino(actual);
    const control = new AbortController();
    const t = setTimeout(() => control.abort(), ESPERA_MS);
    try {
      const r = await fetch(actual, {
        redirect: 'manual',
        signal: control.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
          'Accept-Language': 'es-CL,es;q=0.9',
        },
      });
      const destino = r.headers.get('location');
      if (r.status >= 300 && r.status < 400 && destino) {
        actual = new URL(destino, actual);
        continue;
      }
      if (!r.ok || !/html/i.test(r.headers.get('content-type') ?? '')) return {};
      return parsearMeta(await leerHasta(r, MAX_HTML));
    } finally {
      clearTimeout(t);
    }
  }
  return {};
}

async function leerHasta(r: Response, max: number): Promise<string> {
  if (!r.body) return '';
  const lector = r.body.getReader();
  const trozos: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done || !value) break;
    trozos.push(value);
    total += value.length;
    if (total >= max) {
      await lector.cancel().catch(() => undefined);
      break;
    }
  }
  return Buffer.concat(trozos).toString('utf8');
}

/** Solo páginas públicas: nada de direcciones internas del servidor ni de la red local. */
async function verificarDestino(u: URL) {
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('protocolo');
  if (u.port && u.port !== '80' && u.port !== '443' && !permitirLocal()) throw new Error('puerto');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (permitirLocal()) return;
  if (/^localhost$|\.local$|\.internal$/i.test(host)) throw new Error('host');
  const ips = net.isIP(host) ? [host] : (await dns.lookup(host, { all: true })).map((x) => x.address);
  if (!ips.length || ips.some(esPrivada)) throw new Error('host');
}

// Solo para las pruebas locales (scripts/prueba_radar.py). En Railway no existe.
const permitirLocal = () => process.env.RADAR_PERMITIR_LOCAL === '1';

function esPrivada(ip: string): boolean {
  const v4 = ip.startsWith('::ffff:') ? ip.slice(7) : ip;
  if (net.isIPv4(v4)) {
    const [a, b] = v4.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && (b === 168 || b === 0)) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  const x = ip.toLowerCase();
  return x === '::' || x === '::1' || /^f[cd]/.test(x) || /^fe[89ab]/.test(x);
}

function parsearMeta(html: string): Meta {
  const cabeza = html.slice(0, 400_000);
  const metas = new Map<string, string>();
  for (const tag of cabeza.match(/<meta\b[^>]*>/gi) ?? []) {
    const clave = /\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    const valor = /\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i.exec(tag);
    if (clave && valor && !metas.has(clave)) metas.set(clave, entidades(valor[1] ?? valor[2] ?? '').trim());
  }
  const sitio = metas.get('og:site_name') || '';
  let titulo = metas.get('og:title') || metas.get('twitter:title') || entidades(/<title[^>]*>([^<]*)<\/title>/i.exec(cabeza)?.[1] ?? '').trim();
  // "Título de la nota | Diario Financiero" -> "Título de la nota"
  titulo = titulo.replace(/\s+[|–—]\s+[^|–—]{2,40}$/, '').replace(sitio ? new RegExp(`\\s+-\\s+${escapar(sitio)}$`, 'i') : /$^/, '').trim();
  const descripcion = metas.get('og:description') || metas.get('description') || metas.get('twitter:description') || '';
  const iso =
    metas.get('article:published_time') ||
    metas.get('datepublished') ||
    /"datePublished"\s*:\s*"([^"]+)"/.exec(cabeza)?.[1] ||
    '';
  return { titulo: titulo.slice(0, 160), descripcion: descripcion.slice(0, 1500), fecha: fechaSantiago(iso), sitio };
}

function fechaSantiago(iso: string): string {
  const t = Date.parse(iso);
  if (!iso || Number.isNaN(t)) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date(t));
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function entidades(s: string): string {
  const nombres: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', iquest: '¿', iexcl: '¡', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', ndash: '–', mdash: '—', hellip: '…' };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m0, e: string) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m0;
    }
    return nombres[e] ?? m0;
  });
}

// ------------------------------------------------------------------ texto

function primeraFrase(t: string): string {
  const linea = t.split('\n').map((l) => l.trim()).find((l) => l.length >= 12) ?? '';
  if (!linea) return '';
  if (linea.length <= 140) return linea;
  const frase = /^(.{30,140}?[.!?])\s/.exec(linea)?.[1];
  return frase ?? `${linea.slice(0, 137).replace(/\s+\S*$/, '')}…`;
}

function tituloDeEnlace(url: string): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    const tramo = u.pathname.split('/').filter(Boolean).pop() ?? '';
    const palabras = decodeURIComponent(tramo).replace(/\.\w{2,5}$/, '').replace(/[-_]+/g, ' ').replace(/\b\d{5,}\b/g, '').trim();
    if (palabras.length < 6) return u.hostname.replace(/^www\./, '');
    return palabras.charAt(0).toUpperCase() + palabras.slice(1);
  } catch {
    return '';
  }
}

function clasificar(t: string): RadarId {
  const x = t.toLowerCase();
  if (/permiso de (edificaci|obra)|direcci[oó]n de obras|anteproyecto/.test(x)) return 'permisos';
  if (/\barquitect|interiorismo|estudio de dise[nñ]o/.test(x)) return 'arquitectos';
  if (/vacancia|absorci[oó]n|arriendo de oficinas|oficinas clase|\bcbre\b|colliers|gps property|\bjll\b|cushman/.test(x)) return 'brokers';
  return 'expansion';
}

function montoProbable(t: string): string {
  const hallazgos: string[] = [];
  const dinero = /(US\$|USD|\$|UF)\s?\d[\d.,]*(?:\s?(?:mil millones|millones|millón|MM))?/i.exec(t)?.[0];
  if (dinero) hallazgos.push(dinero.replace(/\s+/g, ' '));
  const m2 = /\d[\d.,]*\s?(?:m²|m2|metros cuadrados)/i.exec(t)?.[0];
  if (m2) hallazgos.push(m2.replace(/\s?(m2|metros cuadrados)$/i, ' m²').replace(/\s+/g, ' '));
  const unidades = /\b\d[\d.]*\s(?:tiendas|sucursales|locales|centros médicos|clínicas|oficinas|aperturas)\b/i.exec(t)?.[0];
  if (unidades) hallazgos.push(unidades);
  return hallazgos.slice(0, 2).join(' · ');
}

const VACIAS = new Set(
  'el la los las un una unos unas de del en con por para este esta estos estas ese esa cómo como qué que así según si pero y o a al lo su sus entre hoy ayer también además chile santiago rm región metropolitana gobierno estado df emol enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre lunes martes miércoles jueves viernes sábado domingo'.split(' '),
);

/** Empresa más probable: nombres con mayúscula que se repiten o están en el título. Si no hay una clara, vacío. */
function empresaProbable(titulo: string, todo: string): string {
  const puntaje = new Map<string, number>();
  const re = /(^|[\s(«“"'])((?:[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñü&.'-]*)(?:\s(?:de\s|del\s)?[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñü&.'-]*){0,3})/g;
  for (const linea of todo.split('\n')) {
    for (const m of linea.matchAll(re)) {
      const antes = linea.slice(0, m.index! + m[1].length).trimEnd();
      const inicioDeFrase = antes === '' || /[.!?:;«“"]$/.test(antes);
      let palabras = m[2].replace(/[.'-]+$/, '').split(/\s+/);
      while (palabras.length && VACIAS.has(palabras[0].toLowerCase())) palabras = palabras.slice(1);
      while (palabras.length && /^(de|del)$/i.test(palabras[palabras.length - 1])) palabras = palabras.slice(0, -1);
      if (!palabras.length) continue;
      const nombre = palabras.join(' ');
      const varias = palabras.length > 1;
      if (!varias && (inicioDeFrase || VACIAS.has(nombre.toLowerCase()) || nombre.length < 3)) continue;
      puntaje.set(nombre, (puntaje.get(nombre) ?? 0) + 1);
    }
  }
  let mejor = '';
  let max = 0;
  for (const [nombre, n] of puntaje) {
    const p = n + (nombre.includes(' ') ? 2 : 0) + (titulo.includes(nombre) ? 3 : 0);
    if (p > max) [mejor, max] = [nombre, p];
  }
  return max >= 3 ? mejor.slice(0, 80) : '';
}

/** Une líneas de un párrafo; "expan-" + "sión" queda "expansión". */
export function unir(lineas: string[]): string {
  let s = '';
  for (const l of lineas) {
    if (!s) s = l;
    else if (/\p{Ll}-$/u.test(s) && /^\p{Ll}/u.test(l)) s = s.slice(0, -1) + l;
    else s += ` ${l}`;
  }
  return s.trim();
}
