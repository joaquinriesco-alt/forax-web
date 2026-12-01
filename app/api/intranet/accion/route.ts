// Todos los cambios de la intranet que no suben archivos.
import { verificarPedido } from '@/lib/sesion';
import {
  borrarFila,
  borrarObra,
  cambiarFoto,
  cambiarLogo,
  cambiarPortadas,
  crearFila,
  crearObra,
  desligarFila,
  editarFila,
  editarObra,
  ErrorIntranet,
  cambiarSitio,
  ligarFila,
  moverObra,
  quitarMarca,
  type CamposFila,
  type CamposSitio,
} from '@/lib/intranet';
import type { Portada } from '@/lib/contenido';

export const dynamic = 'force-dynamic';

type Pedido =
  | ({ accion: 'crearFila' } & CamposFila)
  | ({ accion: 'editarFila'; n: number } & CamposFila)
  | { accion: 'borrarFila'; n: number }
  | { accion: 'crearObra'; n: number }
  | { accion: 'editarObra'; slug: string; titulo?: string; ubicacion?: string; alcance?: string[]; visible?: boolean; tipo?: string }
  | { accion: 'ligarFila'; slug: string; n: number }
  | { accion: 'desligarFila'; slug: string; n: number }
  | { accion: 'moverObra'; slug: string; paso: 1 | -1 }
  | { accion: 'borrarObra'; slug: string }
  | { accion: 'foto'; slug: string; id: string; que: 'portada' | 'izq' | 'der' | 'inicio' | 'borrar' }
  | { accion: 'portadas'; lista: Portada[] }
  | { accion: 'logo'; slug: string; que: 'izq' | 'der' | 'ocultar' | 'mostrar' | 'borrar' }
  | ({ accion: 'sitio' } & CamposSitio)
  | { accion: 'quitarMarca'; fondo: 'claro' | 'oscuro' };

export async function POST(req: Request) {
  const rechazo = verificarPedido(req);
  if (rechazo) return rechazo;
  const p = (await req.json().catch(() => null)) as Pedido | null;
  try {
    switch (p?.accion) {
      case 'crearFila':
        return Response.json({ ok: true, n: await crearFila(p) });
      case 'editarFila':
        await editarFila(Number(p.n), p);
        break;
      case 'borrarFila':
        await borrarFila(Number(p.n));
        break;
      case 'crearObra':
        return Response.json({ ok: true, slug: await crearObra(Number(p.n)) });
      case 'editarObra':
        await editarObra(p.slug, p);
        break;
      case 'ligarFila':
        await ligarFila(p.slug, Number(p.n));
        break;
      case 'desligarFila':
        await desligarFila(p.slug, Number(p.n));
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
      case 'portadas':
        await cambiarPortadas(p.lista);
        break;
      case 'logo':
        await cambiarLogo(p.slug, p.que);
        break;
      case 'sitio':
        await cambiarSitio(p);
        break;
      case 'quitarMarca':
        await quitarMarca(p.fondo === 'oscuro' ? 'oscuro' : 'claro');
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
