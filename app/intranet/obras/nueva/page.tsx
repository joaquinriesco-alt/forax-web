import Link from 'next/link';
import { redirect } from 'next/navigation';
import { NuevaObra } from '@/components/intranet/NuevaObra';
import { leerContenido } from '@/lib/contenido';
import { obrasRecientes } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Nueva() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const conPagina = new Set(leerContenido().obras.flatMap((o) => o.registro));
  const filas = obrasRecientes
    .filter((o) => !conPagina.has(o.n))
    .map((o) => ({ n: o.n, anio: o.anio, cliente: o.cliente, trabajo: o.trabajo, m2: o.m2, comuna: o.comuna }));
  return (
    <>
      <h1 className="text-3xl md:text-4xl">Agregar obra</h1>
      <p className="mb-8 mt-2 max-w-2xl text-gris">
        Elige una obra del registro para crearle su página. Después le subes las fotos. Hay {filas.length} obras sin página.
      </p>
      <NuevaObra filas={filas} />
      <Link href="/intranet/" className="enlace mt-10 inline-block">
        Volver a la intranet
      </Link>
    </>
  );
}
