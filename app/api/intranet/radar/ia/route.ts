// Pedirle a la IA un borrador sobre una noticia del radar (y su acción, si viene de una).
import { ErrorIA, redactar } from '@/lib/ia';
import { leerRadar } from '@/lib/radar';
import { TAREAS_IA, type TareaIA } from '@/lib/radar-tipos';
import { verificarPedido } from '@/lib/sesion';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const IDS = [...TAREAS_IA.map((t) => t.id), 'libre'] as TareaIA[];

export async function POST(req: Request) {
  const rechazo = verificarPedido(req);
  if (rechazo) return rechazo;
  const p = (await req.json().catch(() => null)) as { tarea?: unknown; pedido?: unknown; novedad?: unknown; accion?: unknown; anterior?: unknown } | null;
  const tarea = IDS.includes(p?.tarea as TareaIA) ? (p!.tarea as TareaIA) : null;
  const pedido = typeof p?.pedido === 'string' ? p.pedido.trim().slice(0, 1500) : '';
  const anterior = typeof p?.anterior === 'string' ? p.anterior.slice(0, 4000) : '';
  if (!tarea || (tarea === 'libre' && !pedido)) return Response.json({ error: 'Elige qué escribir o escribe tu pedido.' }, { status: 400 });
  const d = leerRadar();
  const novedad = d.novedades.find((n) => n.id === p?.novedad);
  if (!novedad) return Response.json({ error: 'Esa noticia ya no existe.' }, { status: 400 });
  const accion = typeof p?.accion === 'string' ? (d.acciones.find((a) => a.id === p.accion) ?? null) : null;
  try {
    const { texto, cortado } = await redactar({ tarea, pedido, novedad, accion, anterior });
    return Response.json({ ok: true, texto, aviso: cortado ? 'La respuesta quedó cortada al final. Pide otra versión o un texto más corto.' : undefined });
  } catch (e) {
    if (e instanceof ErrorIA) return Response.json({ error: e.message }, { status: e.estado });
    console.error(e);
    return Response.json({ error: 'La IA tuvo un problema. Intenta de nuevo.' }, { status: 500 });
  }
}
