// Cambios del radar comercial. Cada respuesta devuelve el radar completo, ya guardado.
import { verificarPedido } from '@/lib/sesion';
import { leerNoticia } from '@/lib/noticia';
import { borrarAccion, borrarNovedad, crearAccion, crearNovedad, editarAccion, editarNovedad, ErrorRadar, hoySantiago } from '@/lib/radar';
import type { CamposAccion, CamposNovedad } from '@/lib/radar-tipos';

export const dynamic = 'force-dynamic';

type Pedido =
  | { op: 'crearNovedad'; campos?: CamposNovedad }
  | { op: 'pegarNoticia'; texto: string; accion?: string }
  | { op: 'editarNovedad'; id: string; campos: CamposNovedad }
  | { op: 'borrarNovedad'; id: string }
  | { op: 'crearAccion'; campos?: CamposAccion }
  | { op: 'editarAccion'; id: string; campos: CamposAccion }
  | { op: 'borrarAccion'; id: string };

export async function POST(req: Request) {
  const rechazo = verificarPedido(req);
  if (rechazo) return rechazo;
  const p = (await req.json().catch(() => null)) as Pedido | null;
  const campos = p && 'campos' in p && p.campos && typeof p.campos === 'object' ? p.campos : {};
  const id = p && 'id' in p ? String(p.id) : '';
  try {
    let r;
    switch (p?.op) {
      case 'crearNovedad':
        r = await crearNovedad(campos as CamposNovedad);
        break;
      case 'pegarNoticia': {
        const texto = typeof p.texto === 'string' ? p.texto.trim() : '';
        if (!texto) throw new ErrorRadar('Pega el enlace o el texto de la noticia.');
        r = await crearNovedad(await leerNoticia(texto, hoySantiago()), { accion: typeof p.accion === 'string' && p.accion ? p.accion : undefined });
        break;
      }
      case 'editarNovedad':
        r = await editarNovedad(id, campos as CamposNovedad);
        break;
      case 'borrarNovedad':
        r = await borrarNovedad(id);
        break;
      case 'crearAccion':
        r = await crearAccion(campos as CamposAccion);
        break;
      case 'editarAccion':
        r = await editarAccion(id, campos as CamposAccion);
        break;
      case 'borrarAccion':
        r = await borrarAccion(id);
        break;
      default:
        return Response.json({ error: 'Acción desconocida.' }, { status: 400 });
    }
    return Response.json({ ok: true, radar: r.radar, id: typeof r.resultado === 'string' ? r.resultado : undefined });
  } catch (e) {
    if (e instanceof ErrorRadar) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: 'Algo falló al guardar. Intenta de nuevo.' }, { status: 500 });
  }
}
