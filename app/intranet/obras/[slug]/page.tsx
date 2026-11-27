import { notFound, redirect } from 'next/navigation';
import { EditorObra } from '@/components/intranet/EditorObra';
import { completar, leerContenido } from '@/lib/contenido';
import { miles, plazoTexto } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function EditarObra({ params }: { params: { slug: string } }) {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const o = c.obras.find((x) => x.slug === params.slug);
  if (!o) notFound();
  const d = completar(o);
  return (
    <EditorObra
      slug={o.slug}
      titulo={o.titulo}
      ubicacion={o.ubicacion}
      alcance={o.alcance}
      visible={o.visible}
      fotos={o.fotos}
      enInicio={c.portada?.slug === o.slug ? c.portada.foto : null}
      registro={{
        cliente: o.cliente.replace(/\.$/, ''),
        anios: d.anios.length > 1 ? `${d.anios[0]}–${d.anios[d.anios.length - 1]}` : String(d.anio),
        m2: miles(d.m2),
        plazo: plazoTexto(d.plazoDias),
        etapas: d.etapas.map((e) => `${e.anio}: ${e.trabajo}`),
      }}
    />
  );
}
