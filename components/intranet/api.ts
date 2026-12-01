'use client';

export type Respuesta = { ok?: boolean; error?: string; slug?: string; n?: number };

async function leer(r: Response): Promise<Respuesta> {
  const j = (await r.json().catch(() => ({}))) as Respuesta;
  if (r.status === 401) {
    window.location.href = '/intranet/entrar/';
    return { error: j.error ?? 'Tu sesión expiró.' };
  }
  if (!r.ok) return { error: j.error ?? 'Algo falló. Intenta de nuevo.' };
  return j;
}

export async function accion(cuerpo: Record<string, unknown>): Promise<Respuesta> {
  try {
    const r = await fetch('/api/intranet/accion/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
    return leer(r);
  } catch {
    return { error: 'Sin conexión. Revisa internet e intenta de nuevo.' };
  }
}

export type RespuestaRadar = { ok?: boolean; error?: string; id?: string; aviso?: string; radar?: import('@/lib/radar-tipos').DatosRadar };

export async function radar(cuerpo: Record<string, unknown>): Promise<RespuestaRadar> {
  try {
    const r = await fetch('/api/intranet/radar/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
    return (await leer(r)) as RespuestaRadar;
  } catch {
    return { error: 'Sin conexión. Revisa internet e intenta de nuevo.' };
  }
}

/** Borrador de la IA sobre una noticia (y su acción, si viene de una). */
export async function pedirIA(cuerpo: { tarea: string; novedad: string; accion?: string; pedido?: string; anterior?: string }): Promise<{ texto?: string; error?: string; aviso?: string }> {
  try {
    const r = await fetch('/api/intranet/radar/ia/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
    return (await leer(r)) as { texto?: string; error?: string; aviso?: string };
  } catch {
    return { error: 'Sin conexión. Revisa internet e intenta de nuevo.' };
  }
}

/** Noticia en PDF o foto (una o varias capturas), con texto o enlace opcional. */
export async function subirNoticia(archivos: File[], texto: string, accion?: string): Promise<RespuestaRadar> {
  const form = new FormData();
  for (const f of archivos) form.append('archivo', f);
  if (texto) form.append('texto', texto);
  if (accion) form.append('accion', accion);
  try {
    const r = await fetch('/api/intranet/radar/noticia/', { method: 'POST', body: form });
    return (await leer(r)) as RespuestaRadar;
  } catch {
    return { error: 'Sin conexión. Revisa internet e intenta de nuevo.' };
  }
}

export async function subir(campos: Record<string, string | File>): Promise<Respuesta> {
  const form = new FormData();
  for (const [k, v] of Object.entries(campos)) form.append(k, v);
  try {
    const r = await fetch('/api/intranet/subir/', { method: 'POST', body: form });
    return leer(r);
  } catch {
    return { error: 'Sin conexión. Revisa internet e intenta de nuevo.' };
  }
}
