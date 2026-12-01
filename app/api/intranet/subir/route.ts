// Subida de una foto de obra, un logo de cliente o el logo de FORAX (un archivo por pedido).
import { verificarPedido } from '@/lib/sesion';
import { ErrorIntranet, subirFoto, subirLogo, subirMarca } from '@/lib/intranet';

export const dynamic = 'force-dynamic';

const MAX_MB = 25;

export async function POST(req: Request) {
  const rechazo = verificarPedido(req);
  if (rechazo) return rechazo;
  const form = await req.formData().catch(() => null);
  const archivo = form?.get('archivo');
  if (!form || !(archivo instanceof File) || archivo.size === 0) {
    return Response.json({ error: 'No llegó ningún archivo.' }, { status: 400 });
  }
  if (archivo.size > MAX_MB * 1024 * 1024) {
    return Response.json({ error: `${archivo.name} pesa más de ${MAX_MB} MB.` }, { status: 400 });
  }
  const buffer = Buffer.from(await archivo.arrayBuffer());
  try {
    if (form.get('tipo') === 'marca') {
      await subirMarca(buffer, form.get('fondo') === 'oscuro' ? 'oscuro' : 'claro');
      return Response.json({ ok: true });
    }
    if (form.get('tipo') === 'logo') {
      await subirLogo(String(form.get('nombre') ?? ''), (form.get('cliente') as string) || null, buffer);
      return Response.json({ ok: true });
    }
    const foto = await subirFoto(String(form.get('slug') ?? ''), buffer);
    return Response.json({ ok: true, foto });
  } catch (e) {
    if (e instanceof ErrorIntranet) return Response.json({ error: `${archivo.name}: ${e.message}` }, { status: 400 });
    console.error(e);
    return Response.json({ error: `${archivo.name}: no se pudo guardar.` }, { status: 500 });
  }
}
