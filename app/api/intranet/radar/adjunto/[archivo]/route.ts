// Abre un PDF o una foto de una noticia del radar. Solo con sesión y solo archivos que
// pertenecen a alguna novedad.
import fs from 'node:fs';
import { buscarAdjunto } from '@/lib/radar';
import { rutaAdjunto } from '@/lib/radar-adjuntos';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { archivo: string } }) {
  if (!sesionActiva()) return new Response('Tu sesión expiró. Vuelve a entrar.', { status: 401 });
  const adjunto = buscarAdjunto(params.archivo);
  const ruta = adjunto ? rutaAdjunto(adjunto.archivo) : null;
  if (!adjunto || !ruta) return new Response('No existe.', { status: 404 });
  const nombre = encodeURIComponent(adjunto.nombre.replace(/[\r\n"]/g, ''));
  return new Response(fs.readFileSync(ruta), {
    headers: {
      'Content-Type': adjunto.tipo === 'pdf' ? 'application/pdf' : 'image/jpeg',
      'Content-Disposition': `inline; filename*=UTF-8''${nombre}`,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
