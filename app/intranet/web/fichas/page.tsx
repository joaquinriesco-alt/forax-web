import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ListaFichas } from '@/components/intranet/ListaFichas';
import { completar, leerContenido } from '@/lib/contenido';
import { miniatura } from '@/lib/intranet-vistas';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Fichas() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const enWeb = c.obras.filter((o) => o.visible && o.fotos.length > 0).length;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl">Fichas con fotos</h1>
          <p className="mt-2 max-w-2xl text-gris">
            Cada ficha es la carpeta de fotos de una obra del registro y su página en la web. {enWeb} se ven en la web, en este
            orden. Las 6 primeras salen en el inicio.
          </p>
        </div>
        <Link href="/intranet/web/fichas/nueva/" className="boton">
          Crear ficha
        </Link>
      </div>
      <ListaFichas
        fichas={c.obras.map((o) => {
          const d = completar(o, c.registro);
          return {
            slug: o.slug,
            titulo: o.titulo,
            cliente: d.cliente.replace(/\.$/, ''),
            anio: d.anio,
            nFotos: o.fotos.length,
            visible: o.visible,
            miniatura: miniatura(o),
          };
        })}
      />
    </>
  );
}
