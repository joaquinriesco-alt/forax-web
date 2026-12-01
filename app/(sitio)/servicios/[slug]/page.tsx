import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { clientesDe, enumerar, miles, resumen, servicios } from '@/lib/obras';
import { destacadas, logosVisibles, registroReciente } from '@/lib/contenido';
import { TarjetaObra } from '@/components/TarjetaObra';
import { Logos } from '@/components/Logos';
import { BandaRegistro } from '@/components/BandaRegistro';
import { Proceso } from '@/components/Proceso';
import { Conversemos } from '@/components/Conversemos';

// Se arma en cada visita: las cifras, fichas y logos cambian desde la intranet.
export const dynamic = 'force-dynamic';

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const s = servicios.find((x) => x.slug === params.slug);
  if (!s) return {};
  const r = resumen(registroReciente().filter((o) => o.tipo === s.tipo));
  return {
    title: s.titular,
    description: `${s.titular} en Chile. ${r.obras} obras entregadas por FORAX entre ${r.desde} y ${r.hasta}, ${miles(r.m2)} m².`,
    alternates: { canonical: `/servicios/${s.slug}/` },
  };
}

export default function PaginaServicio({ params }: { params: { slug: string } }) {
  const s = servicios.find((x) => x.slug === params.slug);
  if (!s) notFound();

  const filas = registroReciente().filter((o) => o.tipo === s.tipo);
  const r = resumen(filas);
  const conFotos = destacadas().filter((d) => d.tipo === s.tipo);
  const cl = clientesDe(filas);
  const logos = logosVisibles();
  const conLogo = new Set(logos.map((l) => l.cliente));
  const logosServicio = cl.flatMap((c) => logos.filter((l) => l.cliente === c.cliente));
  const sinLogo = cl.filter((c) => !conLogo.has(c.cliente)).map((c) => c.cliente);

  return (
    <>
      <section className="pagina pb-10 pt-8 md:pb-14 md:pt-12">
        <nav aria-label="Ruta" className="text-sm text-gris">
          <Link href="/servicios/" className="enlace">
            Servicios
          </Link>
        </nav>
        <h1 className="t-display mt-6 max-w-4xl">{s.titular}</h1>
        <p className="t-bajada mt-6 max-w-2xl">{s.bajada}</p>

        <dl className="ficha mt-10">
          <div>
            <dt>Obras entregadas</dt>
            <dd>{r.obras}</dd>
          </div>
          <div>
            <dt>Superficie</dt>
            <dd>{miles(r.m2)} m²</dd>
          </div>
          <div>
            <dt>Clientes</dt>
            <dd>{r.clientes}</dd>
          </div>
          <div>
            <dt>Plazo mediano</dt>
            <dd>{r.plazoMediano} días</dd>
          </div>
        </dl>
      </section>

      <section className="pagina grid gap-12 pb-16 md:grid-cols-12 md:gap-8 md:pb-24">
        <div className="md:col-span-5">
          <h2 className="text-2xl">Qué incluye</h2>
          <ul className="mt-5 border-t border-tinta">
            {s.incluye.map((i) => (
              <li key={i} className="border-b border-linea py-3">
                {i}
              </li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-7">
          <h2 className="text-2xl">Para quién hemos trabajado</h2>
          <div className="mt-8">
            <Logos lista={logosServicio} angosto />
          </div>
          {sinLogo.length > 0 && <p className="mt-8 text-gris">También {enumerar(sinLogo)}.</p>}
        </div>
      </section>

      {conFotos.length > 0 && (
        <section className="border-t border-linea">
          <div className="pagina seccion">
            <h2 className="t-titulo">Obras con fotos</h2>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-8 lg:grid-cols-3">
              {conFotos.map((d) => (
                <TarjetaObra key={d.slug} obra={d} sizes="(min-width: 1024px) 380px, 50vw" />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-niebla">
        <div className="pagina seccion">
          <h2 className="t-titulo">Cómo trabajamos</h2>
          <div className="mt-10">
            <Proceso />
          </div>
        </div>
      </section>

      <BandaRegistro />
      <Conversemos />
    </>
  );
}
