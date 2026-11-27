import { redirect } from 'next/navigation';
import { Panel } from '@/components/intranet/Panel';
import { completar, leerContenido, portada } from '@/lib/contenido';
import { clientes, fotoSrc } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Intranet() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const p = portada();
  return (
    <>
      <h1 className="mb-10 text-3xl md:text-4xl">Intranet</h1>
      <Panel
        obras={c.obras.map((o) => {
          const d = completar(o);
          return {
            slug: o.slug,
            titulo: o.titulo,
            cliente: o.cliente.replace(/\.$/, ''),
            anio: d.anio,
            nFotos: o.fotos.length,
            visible: o.visible,
            miniatura: o.fotos[0] ? fotoSrc(o.slug, o.fotos[0], 480) : null,
          };
        })}
        logos={c.logos}
        portada={p ? { src: fotoSrc(p.obra.slug, p.foto, 480), titulo: p.obra.titulo, slug: p.obra.slug } : null}
        clientes={clientes.map((x) => x.cliente).sort((a, b) => a.localeCompare(b, 'es'))}
      />
    </>
  );
}
