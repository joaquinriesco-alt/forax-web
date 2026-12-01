import type { Metadata } from 'next';
import Link from 'next/link';
import { miles, resumen, servicios } from '@/lib/obras';
import { registro } from '@/lib/contenido';
import { Proceso } from '@/components/Proceso';
import { Conversemos } from '@/components/Conversemos';

export const metadata: Metadata = {
  title: 'Servicios',
  description:
    'Habilitación y remodelación de oficinas corporativas, sucursales bancarias y locales comerciales en Chile. Presupuesto cerrado, Carta Gantt y entrega con planos as-built.',
  alternates: { canonical: '/servicios/' },
};

export default function Servicios() {
  return (
    <>
      <section className="pagina pb-12 pt-10 md:pb-16 md:pt-16">
        <h1 className="t-display max-w-4xl">Habilitación y remodelación de interiores.</h1>
        <p className="t-bajada mt-6 max-w-2xl">
          Hacemos una sola cosa: dejar un espacio listo para operar. Trabajamos para empresas; no hacemos vivienda.
        </p>
      </section>

      <section className="pagina pb-16 md:pb-24">
        <div className="border-t border-tinta">
          {servicios.map((s) => {
            const r = resumen(registro().filter((o) => o.tipo === s.tipo));
            return (
              <article key={s.slug} className="grid gap-4 border-b border-linea py-8 md:grid-cols-12 md:gap-8 md:py-10">
                <h2 className="text-2xl md:col-span-4 md:text-3xl">
                  <Link href={`/servicios/${s.slug}/`} className="hover:text-azul">
                    {s.nombre}
                  </Link>
                </h2>
                <div className="md:col-span-5">
                  <p className="text-gris">{s.bajada}</p>
                  <Link href={`/servicios/${s.slug}/`} className="enlace mt-4 inline-block">
                    Ver {s.nombre.toLowerCase()}
                  </Link>
                </div>
                <p className="tabular-nums md:col-span-3 md:text-right">
                  {r.obras} obras
                  <br />
                  <span className="text-gris">
                    {miles(r.m2)} m², {r.desde}–{r.hasta}
                  </span>
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="bg-niebla">
        <div className="pagina seccion">
          <h2 className="t-titulo">Cómo trabajamos</h2>
          <div className="mt-10">
            <Proceso />
          </div>
        </div>
      </section>

      <Conversemos />
    </>
  );
}
