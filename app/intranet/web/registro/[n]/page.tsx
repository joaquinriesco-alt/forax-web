import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { EditorFila } from '@/components/intranet/EditorFila';
import { Aviso } from '@/components/intranet/ui';
import { leerContenido } from '@/lib/contenido';
import { clientesConRubro, comunasDe, fichaPorN, miniatura } from '@/lib/intranet-vistas';
import { RUBROS, TIPOS } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function EditarFila({ params, searchParams }: { params: { n: string }; searchParams: { nueva?: string } }) {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const fila = c.registro.find((o) => o.n === Number(params.n));
  if (!fila) notFound();
  const f = fichaPorN(c).get(fila.n);
  return (
    <>
      <Link href="/intranet/web/registro/" className="enlace text-sm">
        Registro de obras
      </Link>
      <h1 className="mt-3 text-3xl md:text-4xl">{fila.trabajo}</h1>
      <p className="mb-10 mt-2 text-gris">
        {fila.cliente.replace(/\.$/, '')}, {fila.anio}. Obra N° {fila.n} del registro.
      </p>
      {searchParams.nueva && (
        <div className="mb-8 max-w-2xl">
          <Aviso texto="Obra agregada al registro. Si tiene fotos, crea su ficha." tipo="ok" />
        </div>
      )}
      <EditorFila
        key={fila.n}
        fila={fila}
        rubros={RUBROS}
        tipos={TIPOS}
        clientes={clientesConRubro(c.registro)}
        comunas={comunasDe(c.registro)}
        ficha={f ? { slug: f.slug, titulo: f.titulo, nFotos: f.fotos.length, miniatura: miniatura(f), otras: f.registro.length - 1 } : null}
      />
    </>
  );
}
