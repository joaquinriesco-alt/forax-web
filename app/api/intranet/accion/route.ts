// Todos los cambios de la intranet que no suben archivos.
import { verificarPedido } from '@/lib/sesion';
import { borrarObra, cambiarFoto, cambiarLogo, crearObra, editarObra, ErrorIntranet, moverObra } from '@/lib/intranet';

export const dynamic = 'force-dynamic';

type Pedido =
  | { accion: 'crearObra'; n: number }
  | { accion: 'editarObra'; slug: string; titulo?: string; ubicacion?: string; alcance?: string[]; visible?: boolean }
  | { accion: 'moverObra'; slug: string; paso: 1 | -1 }
  | { accion: 'borrarObra'; slug: string }
  | { accion: 'foto'; slug: string; id: string; que: 'portada' | 'izq' | 'der' | 'inicio' | 'borrar' }
  | { accion: 'logo'; slug: string; que: 'izq' | 'der' | 'ocultar' | 'mostrar' | 'borrar' };

export async function POST(req: Request) {
  const rechazo = verificarPedido(req);
  if (rechazo) return rechazo;
  const p = (await req.json().catch(() => null)) as Pedido | null;
  try {
    switch (p?.accion) {
      case 'crearObra':
        return Response.json({ ok: true, slug: await crearObra(Number(p.n)) });
      case 'editarObra':
        await editarObra(p.slug, p);
        break;
      case 'moverObra':
        await moverObra(p.slug, p.paso === -1 ? -1 : 1);
        break;
      case 'borrarObra':
        await borrarObra(p.slug);
        break;
      case 'foto':
        await cambiarFoto(p.slug, p.id, p.que);
        break;
      case 'logo':
        await cambiarLogo(p.slug, p.que);
        break;
      default:
        return Response.json({ error: 'Acción desconocida.' }, { status: 400 });
    }
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof ErrorIntranet) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: 'Algo falló al guardar. Intenta de nuevo.' }, { status: 500 });
  }
}
