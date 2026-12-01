import Link from 'next/link';
import { redirect } from 'next/navigation';
import { TablaRegistro } from '@/components/intranet/TablaRegistro';
import { leerContenido } from '@/lib/contenido';
import { fichaPorN } from '@/lib/intranet-vistas';
import { miles, recientes, resumen, TIPOS } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';
import { SITIO } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default function PaginaRegistro() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const fichas = fichaPorN(c);
  const t = resumen(c.registro);
  const filas = recientes(c.registro).map((o) => {
    const f = fichas.get(o.n);
    return {
      n: o.n,
      anio: o.anio,
      cliente: o.cliente.replace(/\.$/, ''),
      trabajo: o.trabajo,
      comuna: o.comuna,
      m2: o.m2,
      tipo: o.tipo,
      ficha: f ? { slug: f.slug, nFotos: f.fotos.length } : null,
    };
  });
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl">Registro de obras</h1>
          <p className="mt-2 max-w-2xl text-gris">
            La base que manda: {t.obras} obras, {miles(t.m2)} m² y {t.clientes} clientes. De aquí salen las cifras de la web, el
            registro público y el PDF. Las obras con fotos tienen ficha.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <a href={SITIO.pdfRegistro} target="_blank" rel="noreferrer" className="btn-secundario">
            Ver PDF
          </a>
          <Link href="/intranet/web/registro/nueva/" className="boton">
            Agregar obra
          </Link>
        </div>
      </div>
      <div className="mt-8">
        <TablaRegistro filas={filas} tipos={TIPOS} />
      </div>
    </>
  );
}
