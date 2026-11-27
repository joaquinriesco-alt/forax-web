// Cambios que hace la intranet. Cada función lee el contenido, lo modifica y lo guarda
// dentro de un bloqueo, así dos cambios simultáneos no se pisan. Solo servidor.
import { conBloqueo, guardarContenido, leerContenido, type Contenido, type ObraGuardada } from './contenido';
import { asegurarOg, borrarFoto, borrarLogo, guardarFoto, guardarLogo } from './imagenes';
import { obras as registro, slugDe } from './obras';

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

async function cerrar(c: Contenido) {
  // La portada debe apuntar a una foto que exista.
  if (c.portada) {
    const o = c.obras.find((x) => x.slug === c.portada!.slug);
    if (!o || !o.fotos.some((f) => f.id === c.portada!.foto)) c.portada = null;
  }
  guardarContenido(c);
  // Imagen para compartir: la portada de cada obra y la del inicio.
  for (const o of c.obras) if (o.fotos[0]) await asegurarOg(o.slug, o.fotos[0]);
  if (c.portada) {
    const o = c.obras.find((x) => x.slug === c.portada!.slug);
    const f = o?.fotos.find((x) => x.id === c.portada!.foto);
    if (o && f) await asegurarOg(o.slug, f);
  }
}

// ------------------------------------------------------------------ obras

/** Crea la página de una obra del registro, todavía sin fotos (no se ve hasta tener una). */
export function crearObra(n: number) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const fila = registro.find((o) => o.n === n);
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

export function editarObra(slug: string, campos: { titulo?: string; ubicacion?: string; alcance?: string[]; visible?: boolean }) {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = obraDe(c, slug);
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

/** accion: 'portada' la deja primera (es la que se ve en la tarjeta), 'izq'/'der' la mueven, 'inicio' la usa en el inicio. */
export function cambiarFoto(slug: string, id: string, accion: 'portada' | 'izq' | 'der' | 'inicio' | 'borrar') {
  return conBloqueo(async () => {
    const c = leerContenido();
    const o = obraDe(c, slug);
    const i = o.fotos.findIndex((f) => f.id === id);
    if (i < 0) throw new ErrorIntranet('Esa foto ya no existe.');
    if (accion === 'portada') o.fotos.unshift(...o.fotos.splice(i, 1));
    if (accion === 'izq') mover(o.fotos, i, -1);
    if (accion === 'der') mover(o.fotos, i, 1);
    if (accion === 'inicio') c.portada = { slug, foto: id };
    if (accion === 'borrar') {
      const [f] = o.fotos.splice(i, 1);
      borrarFoto(slug, f);
    }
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
    const cl = cliente && registro.some((o) => o.cliente === cliente) ? cliente : null;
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
