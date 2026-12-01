// Cambios que hace la intranet. Cada función lee el contenido, lo modifica y lo guarda
// dentro de un bloqueo, así dos cambios simultáneos no se pisan. Solo servidor.
import { conBloqueo, guardarContenido, leerContenido, MAX_PORTADAS, type Contenido, type ObraGuardada, type Portada } from './contenido';
import { asegurarOg, borrarFoto, borrarLogo, borrarMarca, guardarFoto, guardarLogo, guardarMarca } from './imagenes';
import { normalizarWhatsapp, SITIO_INICIAL, type Fondo, type Sitio } from './sitio';
import { RUBROS, slugDe, TIPOS, type Obra } from './obras';

export class ErrorIntranet extends Error {}

function obraDe(c: Contenido, slug: string): ObraGuardada {
  const o = c.obras.find((x) => x.slug === slug);
  if (!o) throw new ErrorIntranet('Esa obra ya no existe.');
  return o;
}

function mover<T>(lista: T[], i: number, paso: number) {
  const j = i + paso;
  if (i < 0 || j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
}

function existe(c: Contenido, p: Portada) {
  return c.obras.some((o) => o.slug === p.slug && o.fotos.some((f) => f.id === p.foto));
}

async function cerrar(c: Contenido) {
  // Las fotos de la portada deben existir, sin repetirse y como máximo 10.
  const vistas = new Set<string>();
  c.portadas = c.portadas
    .filter((p) => existe(c, p) && !vistas.has(`${p.slug}/${p.foto}`) && vistas.add(`${p.slug}/${p.foto}`))
    .slice(0, MAX_PORTADAS);
  guardarContenido(c);
  // Imagen para compartir: la portada de cada obra y la primera del inicio.
  for (const o of c.obras) if (o.fotos[0]) await asegurarOg(o.slug, o.fotos[0]);
  const p = c.portadas[0];
  if (p) {
    const o = c.obras.find((x) => x.slug === p.slug);
    const f = o?.fotos.find((x) => x.id === p.foto);
    if (o && f) await asegurarOg(o.slug, f);
  }
}

// ------------------------------------------------------------------ registro

export type CamposFila = {
  cliente: string;
  rubro: string;
  tipo: string;
  trabajo: string;
  anio: number | string;
  mes: number | string;
  m2: number | string | null;
  comuna: string;
  plazoDias: number | string | null;
};

function entero(v: unknown, nombre: string, min: number, max: number, opcional: boolean): number | null {
  const t = String(v ?? '').trim().replace(/\./g, '');
  if (!t) {
    if (opcional) return null;
    throw new ErrorIntranet(`Falta ${nombre}.`);
  }
  const n = Number(t);
  if (!Number.isInteger(n) || n < min || n > max) throw new ErrorIntranet(`Revisa ${nombre}: debe ser un número entre ${min} y ${max}.`);
  return n;
}

function texto(v: unknown, nombre: string, max: number): string {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim();
  if (!t) throw new ErrorIntranet(`Falta ${nombre}.`);
  return t.slice(0, max);
}

/** Valida y limpia los datos de una fila del registro. */
function fila(campos: CamposFila): Omit<Obra, 'n' | 'tipoPlanilla'> {
  const tipo = String(campos.tipo ?? '');
  if (!(TIPOS as readonly string[]).includes(tipo)) throw new ErrorIntranet('Elige el tipo de obra.');
  const rubro = String(campos.rubro ?? '');
  if (!(RUBROS as readonly string[]).includes(rubro)) throw new ErrorIntranet('Elige el rubro del cliente.');
  const cliente = texto(campos.cliente, 'el cliente', 80);
  return {
    cliente,
    clienteSlug: slugDe(cliente),
    rubro,
    tipo,
    trabajo: texto(campos.trabajo, 'el nombre de la obra', 160),
    anio: entero(campos.anio, 'el año', 1980, new Date().getFullYear() + 1, false) as number,
    mes: entero(campos.mes, 'el mes', 1, 12, true) ?? 1,
    m2: entero(campos.m2, 'la superficie', 1, 500000, true),
    comuna: texto(campos.comuna, 'la comuna', 60),
    plazoDias: entero(campos.plazoDias, 'el plazo', 1, 3000, true),
  };
}

/** Agrega una obra al registro. Devuelve su número. */
export function crearFila(campos: CamposFila) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const datos = fila(campos);
    const n = Math.max(0, ...c.registro.map((o) => o.n)) + 1;
    c.registro.push({ n, ...datos, tipoPlanilla: datos.tipo });
    await cerrar(c);
    return n;
  });
}

export function editarFila(n: number, campos: CamposFila) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = c.registro.find((x) => x.n === n);
    if (!o) throw new ErrorIntranet('Esa obra ya no está en el registro.');
    const datos = fila(campos);
    Object.assign(o, datos, datos.tipo !== o.tipo ? { tipoPlanilla: datos.tipo } : {});
    // La ficha toma el nombre del cliente desde el registro.
    for (const f of c.obras) if (f.registro[0] === n) f.cliente = datos.cliente;
    await cerrar(c);
  });
}

/** Saca una obra del registro. No se puede si tiene ficha: primero hay que borrar la ficha o sacarla de ella. */
export function borrarFila(n: number) {
  return conBloqueo(async () => {
    const c = leerContenido();
    if (!c.registro.some((x) => x.n === n)) throw new ErrorIntranet('Esa obra ya no está en el registro.');
    const ficha = c.obras.find((o) => o.registro.includes(n));
    if (ficha) throw new ErrorIntranet(`Esta obra es parte de la ficha "${ficha.titulo}". Sácala de la ficha o borra la ficha primero.`);
    c.registro = c.registro.filter((x) => x.n !== n);
    await cerrar(c);
  });
}

// ------------------------------------------------------------------ obras

/** Crea la ficha de una obra del registro, todavía sin fotos (no se ve hasta tener una). */
export function crearObra(n: number) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const fila = c.registro.find((o) => o.n === n);
    if (!fila) throw new ErrorIntranet('Esa obra no está en el registro.');
    const ya = c.obras.find((o) => o.registro.includes(n));
    if (ya) return ya.slug;
    const base = slugDe(`${fila.cliente.replace(/\b(S\.?A\.?|Ltda\.?|Ltda)\b/gi, '')} ${fila.trabajo}`).slice(0, 70).replace(/-$/, '');
    let slug = base;
    for (let k = 2; c.obras.some((o) => o.slug === slug); k++) slug = `${base}-${k}`;
    c.obras.push({
      slug,
      titulo: fila.trabajo,
      cliente: fila.cliente,
      tipo: fila.tipo,
      ubicacion: fila.comuna,
      alcance: [],
      registro: [n],
      fotos: [],
      visible: true,
    });
    await cerrar(c);
    return slug;
  });
}

export function editarObra(
  slug: string,
  campos: { titulo?: string; ubicacion?: string; alcance?: string[]; visible?: boolean; tipo?: string },
) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = obraDe(c, slug);
    if (campos.tipo !== undefined) {
      if (!(TIPOS as readonly string[]).includes(campos.tipo)) throw new ErrorIntranet('Elige el tipo de obra.');
      o.tipo = campos.tipo;
    }
    if (campos.titulo !== undefined) {
      const t = campos.titulo.trim();
      if (!t) throw new ErrorIntranet('El título no puede quedar vacío.');
      o.titulo = t.slice(0, 120);
    }
    if (campos.ubicacion !== undefined) o.ubicacion = campos.ubicacion.trim().slice(0, 120);
    if (campos.alcance !== undefined) o.alcance = campos.alcance.map((a) => a.trim()).filter(Boolean).slice(0, 12);
    if (campos.visible !== undefined) o.visible = !!campos.visible;
    await cerrar(c);
  });
}

/** Suma a la ficha otra obra del registro (por ejemplo, una segunda etapa del mismo cliente). */
export function ligarFila(slug: string, n: number) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = obraDe(c, slug);
    if (!c.registro.some((x) => x.n === n)) throw new ErrorIntranet('Esa obra no está en el registro.');
    const otra = c.obras.find((x) => x.registro.includes(n));
    if (otra && otra.slug !== slug) throw new ErrorIntranet(`Esa obra ya está en la ficha "${otra.titulo}".`);
    if (!o.registro.includes(n)) o.registro.push(n);
    await cerrar(c);
  });
}

export function desligarFila(slug: string, n: number) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = obraDe(c, slug);
    if (o.registro.length <= 1) throw new ErrorIntranet('La ficha necesita al menos una obra del registro.');
    o.registro = o.registro.filter((x) => x !== n);
    const primera = c.registro.find((x) => x.n === o.registro[0]);
    if (primera) o.cliente = primera.cliente;
    await cerrar(c);
  });
}

export function moverObra(slug: string, paso: number) {
  return conBloqueo(async () => {
    const c = leerContenido();
    mover(c.obras, c.obras.findIndex((o) => o.slug === slug), paso);
    await cerrar(c);
  });
}

/** Borra la página y sus fotos. La obra sigue en el registro. */
export function borrarObra(slug: string) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = obraDe(c, slug);
    for (const f of o.fotos) borrarFoto(slug, f);
    c.obras = c.obras.filter((x) => x.slug !== slug);
    await cerrar(c);
  });
}

// ------------------------------------------------------------------ fotos

export async function subirFoto(slug: string, archivo: Buffer) {
  // El procesamiento (lento) va fuera del bloqueo; solo el guardado va dentro.
  if (!leerContenido().obras.some((o) => o.slug === slug)) throw new ErrorIntranet('Esa obra ya no existe.');
  let foto;
  try {
    foto = await guardarFoto(slug, archivo);
  } catch (e) {
    throw new ErrorIntranet(e instanceof Error && e.message.startsWith('La foto') ? e.message : 'No se pudo leer la imagen. Usa JPG, PNG o WebP.');
  }
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = c.obras.find((x) => x.slug === slug);
    if (!o) {
      borrarFoto(slug, foto);
      throw new ErrorIntranet('Esa obra ya no existe.');
    }
    o.fotos.push(foto);
    await cerrar(c);
    return foto;
  });
}

/** accion: 'portada' la deja primera (es la que se ve en la tarjeta), 'izq'/'der' la mueven, 'inicio' la agrega o saca de la portada del inicio. */
export function cambiarFoto(slug: string, id: string, accion: 'portada' | 'izq' | 'der' | 'inicio' | 'borrar') {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = obraDe(c, slug);
    const i = o.fotos.findIndex((f) => f.id === id);
    if (i < 0) throw new ErrorIntranet('Esa foto ya no existe.');
    if (accion === 'portada') o.fotos.unshift(...o.fotos.splice(i, 1));
    if (accion === 'izq') mover(o.fotos, i, -1);
    if (accion === 'der') mover(o.fotos, i, 1);
    if (accion === 'inicio') {
      const k = c.portadas.findIndex((p) => p.slug === slug && p.foto === id);
      if (k >= 0) c.portadas.splice(k, 1);
      else if (c.portadas.length >= MAX_PORTADAS) throw new ErrorIntranet(`La portada ya tiene ${MAX_PORTADAS} fotos. Saca una antes de agregar otra.`);
      else c.portadas.push({ slug, foto: id });
    }
    if (accion === 'borrar') {
      const [f] = o.fotos.splice(i, 1);
      borrarFoto(slug, f);
    }
    await cerrar(c);
  });
}

// ------------------------------------------------------------------ portada del inicio

/** Reemplaza la lista de fotos que rotan en el inicio (en ese orden). */
export function cambiarPortadas(lista: Portada[]) {
  return conBloqueo(async () => {
    const c = leerContenido();
    if (!Array.isArray(lista)) throw new ErrorIntranet('Lista de fotos inválida.');
    const limpia = lista.map((p) => ({ slug: String(p?.slug ?? ''), foto: String(p?.foto ?? '') }));
    if (limpia.length > MAX_PORTADAS) throw new ErrorIntranet(`La portada admite hasta ${MAX_PORTADAS} fotos.`);
    if (limpia.some((p) => !existe(c, p))) throw new ErrorIntranet('Una de las fotos ya no existe. Recarga la página.');
    c.portadas = limpia;
    await cerrar(c);
  });
}

// ------------------------------------------------------------------ logos

export async function subirLogo(nombre: string, cliente: string | null, archivo: Buffer) {
  const n = nombre.trim().slice(0, 60);
  if (!n) throw new ErrorIntranet('Escribe el nombre de la empresa.');
  const s = slugDe(n) || 'logo';
  let guardado;
  try {
    guardado = await guardarLogo(s, archivo);
  } catch (e) {
    throw new ErrorIntranet(e instanceof Error && e.message.startsWith('No se encontró') ? e.message : 'No se pudo leer la imagen. Usa PNG, JPG, WebP o SVG.');
  }
  return conBloqueo(async () => {
    const c = leerContenido();
    const cl = cliente && c.registro.some((o) => o.cliente === cliente) ? cliente : null;
    const existente = c.logos.find((l) => l.slug === s);
    if (existente) {
      // Mismo nombre: reemplaza la imagen y conserva su lugar en la fila.
      borrarLogo(existente.archivo);
      Object.assign(existente, { nombre: n, cliente: cl ?? existente.cliente, ...guardado, visible: true });
    } else {
      c.logos.unshift({ slug: s, nombre: n, cliente: cl, ...guardado, visible: true });
    }
    await cerrar(c);
  });
}

export function cambiarLogo(slug: string, accion: 'izq' | 'der' | 'ocultar' | 'mostrar' | 'borrar') {
  return conBloqueo(async () => {
    const c = leerContenido();
    const i = c.logos.findIndex((l) => l.slug === slug);
    if (i < 0) throw new ErrorIntranet('Ese logo ya no existe.');
    if (accion === 'izq') mover(c.logos, i, -1);
    if (accion === 'der') mover(c.logos, i, 1);
    if (accion === 'ocultar') c.logos[i].visible = false;
    if (accion === 'mostrar') c.logos[i].visible = true;
    if (accion === 'borrar') {
      borrarLogo(c.logos[i].archivo);
      c.logos.splice(i, 1);
    }
    await cerrar(c);
  });
}

// ------------------------------------------------------------------ logo y contacto del sitio

export type CamposSitio = { email: string; whatsapp: string; agenda: string; linkedin: string; instagram: string };

function enlace(v: unknown, nombre: string): string {
  const t = String(v ?? '').trim();
  if (!t) return '';
  let u: URL;
  try {
    u = new URL(t.startsWith('http') ? t : `https://${t}`);
  } catch {
    throw new ErrorIntranet(`Revisa el enlace de ${nombre}.`);
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new ErrorIntranet(`Revisa el enlace de ${nombre}.`);
  return u.toString().slice(0, 300);
}

/** Cambia el correo, el WhatsApp y los enlaces. Se ven al instante en toda la web y en el PDF. */
export function cambiarSitio(campos: CamposSitio) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const email = String(campos.email ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) throw new ErrorIntranet('Revisa el correo.');
    const whatsapp = normalizarWhatsapp(String(campos.whatsapp ?? ''));
    if (!/^\d{10,15}$/.test(whatsapp)) throw new ErrorIntranet('Revisa el WhatsApp: escribe el número con código de país, por ejemplo +56 9 9218 0727.');
    const actual = { ...SITIO_INICIAL, ...(c.sitio ?? {}) };
    c.sitio = {
      ...actual,
      email,
      whatsapp,
      agenda: enlace(campos.agenda, 'la agenda'),
      linkedin: enlace(campos.linkedin, 'LinkedIn'),
      instagram: enlace(campos.instagram, 'Instagram'),
    };
    await cerrar(c);
  });
}

/** Reemplaza una versión del logo de FORAX: la de fondo claro (encabezado, pie, intranet, PDF) o la de fondo oscuro. */
export async function subirMarca(archivo: Buffer, fondo: Fondo) {
  let logo: Sitio['logo'];
  try {
    logo = await guardarMarca(archivo, fondo);
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    throw new ErrorIntranet(/^(No se encontró|La imagen es muy chica|El logo tiene)/.test(m) ? m : 'No se pudo leer la imagen. Usa SVG, PNG, JPG o WebP.');
  }
  const campo = fondo === 'oscuro' ? 'logoOscuro' : 'logo';
  return conBloqueo(async () => {
    const c = leerContenido();
    const actual = { ...SITIO_INICIAL, ...(c.sitio ?? {}) };
    const viejo = actual[campo];
    if (viejo) borrarMarca(viejo.archivo);
    c.sitio = { ...actual, [campo]: logo };
    await cerrar(c);
  });
}

/** Saca una versión del logo: vuelve la marca de texto "FORAX." (en blanco sobre fondo oscuro). */
export function quitarMarca(fondo: Fondo) {
  const campo = fondo === 'oscuro' ? 'logoOscuro' : 'logo';
  return conBloqueo(async () => {
    const c = leerContenido();
    const actual = { ...SITIO_INICIAL, ...(c.sitio ?? {}) };
    const viejo = actual[campo];
    if (viejo) borrarMarca(viejo.archivo);
    c.sitio = { ...actual, [campo]: null };
    await cerrar(c);
  });
}
