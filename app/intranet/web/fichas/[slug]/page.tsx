import { notFound, redirect } from 'next/navigation';
import { EditorObra } from '@/components/intranet/EditorObra';
import { completar, leerContenido, MAX_PORTADAS } from '@/lib/contenido';
import { fichaPorN } from '@/lib/intranet-vistas';
import { miles, plazoTexto, recientes, TIPOS, type Obra } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

const texto = (f: Obra) => `${f.anio}: ${f.trabajo}${f.m2 ? `, ${miles(f.m2)} m²` : ''}`;

export default function EditarFicha({ params }: { params: { slug: string } }) {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const o = c.obras.find((x) => x.slug === params.slug);
  if (!o) notFound();
  const d = completar(o, c.registro);
  const fichas = fichaPorN(c);
  const filas = o.registro.map((n) => c.registro.find((f) => f.n === n)).filter((f): f is Obra => !!f);
  const candidatas = recientes(c.registro).filter((f) => f.cliente === d.cliente && !fichas.has(f.n));
  return (
    <EditorObra
      slug={o.slug}
      titulo={o.titulo}
      tipo={o.tipo}
      tipos={TIPOS}
      ubicacion={o.ubicacion}
      alcance={o.alcance}
      visible={o.visible}
      fotos={o.fotos}
      enInicio={c.portadas.filter((p) => p.slug === o.slug).map((p) => p.foto)}
      portadaLlena={c.portadas.length >= MAX_PORTADAS}
      registro={{
        cliente: d.cliente.replace(/\.$/, ''),
        anios: d.anios.length > 1 ? `${d.anios[0]}–${d.anios[d.anios.length - 1]}` : String(d.anio),
        m2: miles(d.m2),
        plazo: plazoTexto(d.plazoDias),
      }}
      filas={filas.map((f) => ({ n: f.n, texto: texto(f) }))}
      candidatas={candidatas.map((f) => ({ n: f.n, texto: texto(f) }))}
    />
  );
}
