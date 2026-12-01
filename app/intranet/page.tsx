import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Panel } from '@/components/intranet/Panel';
import { completar, leerContenido, portada } from '@/lib/contenido';
import { hoySantiago, leerRadar } from '@/lib/radar';
import { clientes, fotoSrc } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Intranet() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const p = portada();
  const r = leerRadar();
  const hoy = hoySantiago();
  const porRevisar = r.novedades.filter((n) => n.estado === 'nueva').length;
  const pendientes = r.acciones.filter((a) => !a.hecha);
  const vencidas = pendientes.filter((a) => a.vence && a.vence <= hoy).length;
  return (
    <>
      <h1 className="mb-6 text-3xl md:text-4xl">Intranet</h1>
      <Link href="/intranet/radar/" className="mb-12 flex flex-wrap items-center justify-between gap-3 border border-linea px-5 py-4 transition-colors hover:border-tinta">
        <span>
          <span className="font-medium">Radar comercial</span>
          <span className="ml-3 text-gris">
            {porRevisar} por revisar · {pendientes.length} acciones pendientes
            {vencidas > 0 && <span className="text-[#B42318]"> · {vencidas} para hoy o vencidas</span>}
          </span>
        </span>
        <span className="text-azul">Abrir →</span>
      </Link>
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
