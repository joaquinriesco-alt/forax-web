import Link from 'next/link';
import { redirect } from 'next/navigation';
import { EditorFila } from '@/components/intranet/EditorFila';
import { leerContenido } from '@/lib/contenido';
import { clientesConRubro, comunasDe } from '@/lib/intranet-vistas';
import { RUBROS, TIPOS } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function NuevaFila() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  return (
    <>
      <Link href="/intranet/web/registro/" className="enlace text-sm">
        Registro de obras
      </Link>
      <h1 className="mt-3 text-3xl md:text-4xl">Agregar obra al registro</h1>
      <p className="mb-10 mt-2 max-w-2xl text-gris">Si tiene fotos, después de agregarla le creas su ficha.</p>
      <EditorFila fila={null} rubros={RUBROS} tipos={TIPOS} clientes={clientesConRubro(c.registro)} comunas={comunasDe(c.registro)} ficha={null} />
    </>
  );
}
