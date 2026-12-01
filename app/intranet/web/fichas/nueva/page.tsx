import Link from 'next/link';
import { redirect } from 'next/navigation';
import { NuevaObra } from '@/components/intranet/NuevaObra';
import { leerContenido } from '@/lib/contenido';
import { recientes } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function NuevaFicha() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const conFicha = new Set(c.obras.flatMap((o) => o.registro));
  const filas = recientes(c.registro)
    .filter((o) => !conFicha.has(o.n))
    .map((o) => ({ n: o.n, anio: o.anio, cliente: o.cliente, trabajo: o.trabajo, m2: o.m2, comuna: o.comuna }));
  return (
    <>
      <Link href="/intranet/web/fichas/" className="enlace text-sm">
        Fichas con fotos
      </Link>
      <h1 className="mt-3 text-3xl md:text-4xl">Crear ficha</h1>
      <p className="mb-8 mt-2 max-w-2xl text-gris">
        Elige la obra del registro. Después le subes las fotos. Hay {filas.length} obras sin ficha. Si la obra no está, primero{' '}
        <Link href="/intranet/web/registro/nueva/" className="enlace text-tinta">
          agrégala al registro
        </Link>
        .
      </p>
      <NuevaObra filas={filas} />
    </>
  );
}
