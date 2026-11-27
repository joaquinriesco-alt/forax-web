import Link from 'next/link';
import { miles, obras, plazoTexto, resumen, servicios, totales } from '@/lib/obras';
import { destacadas as leerDestacadas, logosVisibles, portada as leerPortada } from '@/lib/contenido';
import { SITIO } from '@/lib/site';
import { Foto } from '@/components/Foto';
import { CintaLogos } from '@/components/Logos';
import { Resumen } from '@/components/Resumen';
import { TarjetaObra } from '@/components/TarjetaObra';
import { BandaRegistro } from '@/components/BandaRegistro';
import { Conversemos } from '@/components/Conversemos';

export default function Inicio() {
  const destacadas = leerDestacadas();
  const logos = logosVisibles();
  const p = leerPortada();

  return (
    <>
      <section className="pagina grid gap-10 pb-14 pt-10 md:grid-cols-12 md:gap-8 md:pb-20 md:pt-16">
        <div className="flex flex-col justify-center md:col-span-7 md:pr-8">
          <h1 className="t-display">Construimos espacios que generan más negocios.</h1>
          <p className="t-bajada mt-6 max-w-xl">
            Habilitamos oficinas, sucursales bancarias y locales comerciales. Desde {SITIO.fundacion} hemos entregado{' '}
            {totales.obras} obras para bancos, estudios de abogados y marcas de retail en Chile.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/contacto/" className="boton">
              Conversemos tu proyecto
            </Link>
            <Link href="/obras/" className="enlace">
              Ver las obras
            </Link>
          </div>
        </div>
        {p && (
          <figure className="md:col-span-5">
            <div className="aspect-[4/5] overflow-hidden bg-niebla">
              <Foto
                slug={p.obra.slug}
                foto={p.foto}
                alt={`${p.obra.titulo}, ${p.obra.cliente}`}
                sizes="(min-width: 1200px) 480px, (min-width: 768px) 40vw, 100vw"
                prioridad
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-3 text-sm text-gris">
              <Link href={`/obras/${p.obra.slug}/`} className="enlace">
                {p.obra.titulo}, {p.obra.cliente.replace(/\.$/, '')}
              </Link>
              . {miles(p.obra.m2)} m²{p.obra.plazoDias ? ` entregados en ${plazoTexto(p.obra.plazoDias)}` : ''}, {p.obra.anio}.
            </figcaption>
          </figure>
        )}
      </section>

      <section className="border-t border-linea" aria-labelledby="clientes">
        <div className="py-12 md:py-16">
          <h2 id="clientes" className="pagina mb-10 text-center text-gris">
            Empresas que han construido con FORAX
          </h2>
          <CintaLogos lista={logos} />
        </div>
      </section>

      <Resumen />

      <section className="border-t border-linea">
        <div className="pagina seccion">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="t-titulo">Obras</h2>
            <Link href="/obras/" className="enlace">
              Ver todas las obras
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-8 lg:grid-cols-3">
            {destacadas.slice(0, 6).map((o) => (
              <TarjetaObra key={o.slug} obra={o} sizes="(min-width: 1024px) 380px, 50vw" />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-niebla">
        <div className="pagina seccion">
          <h2 className="t-titulo">Qué habilitamos</h2>
          <div className="mt-10 grid gap-x-8 gap-y-10 md:grid-cols-3">
            {servicios.map((s) => {
              const r = resumen(obras.filter((o) => o.tipo === s.tipo));
              return (
                <article key={s.slug} className="border-t border-tinta pt-5">
                  <h3 className="text-2xl font-medium tracking-normal">
                    <Link href={`/servicios/${s.slug}/`} className="hover:text-azul">
                      {s.nombre}
                    </Link>
                  </h3>
                  <p className="mt-3 text-gris">{s.bajada}</p>
                  <p className="mt-4 tabular-nums">
                    {r.obras} obras, {miles(r.m2)} m²
                  </p>
                  <Link href={`/servicios/${s.slug}/`} className="enlace mt-3 inline-block">
                    Ver {s.nombre.toLowerCase()}
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <BandaRegistro />
      <Conversemos />
    </>
  );
}
