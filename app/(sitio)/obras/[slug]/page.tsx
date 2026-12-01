import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { enumerar, fotoSrc, logoSrc, miles, ogSrc, plazoTexto } from '@/lib/obras';
import { destacada, destacadas, logosVisibles, registro } from '@/lib/contenido';
import { SITIO } from '@/lib/site';
import { Foto } from '@/components/Foto';
import { TarjetaObra } from '@/components/TarjetaObra';
import { Conversemos } from '@/components/Conversemos';

function periodo(anios: number[]) {
  return anios.length > 1 ? `${anios[0]}–${anios[anios.length - 1]}` : String(anios[0]);
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const o = destacada(params.slug);
  if (!o) return {};
  const descripcion = `${o.etapas[0].trabajo} para ${o.cliente}. ${miles(o.m2)} m² en ${o.comuna}, ${periodo(o.anios)}. Obra de FORAX.`;
  return {
    title: `${o.titulo}, ${o.cliente}`,
    description: descripcion,
    alternates: { canonical: `/obras/${o.slug}/` },
    openGraph: {
      title: `${o.titulo}, ${o.cliente}`,
      description: descripcion,
      url: `/obras/${o.slug}/`,
      images: [{ url: ogSrc(o.slug, o.fotos[0].id), width: 1200, height: 630 }],
    },
  };
}

export default function PaginaObra({ params }: { params: { slug: string } }) {
  const o = destacada(params.slug);
  if (!o) notFound();

  const delCliente = registro().filter((f) => f.cliente === o.cliente);
  const logo = logosVisibles().find((l) => l.cliente === o.cliente);
  const otras = destacadas().filter((d) => d.slug !== o.slug && d.tipo === o.tipo).slice(0, 3);
  const url = `${SITIO.url}/obras/${o.slug}/`;

  // Una frase que describe el encargo, en vez de una tabla.
  const encargo =
    o.etapas.length === 1
      ? `${o.etapas[0].trabajo}.`
      : `${o.etapas.length} etapas: ${enumerar(o.etapas.map((e) => `${e.trabajo.split(',')[0]} (${e.anio})`))}.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        name: `${o.titulo}, ${o.cliente}`,
        url,
        dateCreated: String(o.anio),
        about: o.tipo,
        creator: { '@type': 'Organization', name: 'FORAX', url: SITIO.url },
        locationCreated: {
          '@type': 'Place',
          address: { '@type': 'PostalAddress', addressLocality: o.comuna, addressCountry: 'CL' },
        },
        image: o.fotos.map((f) => `${SITIO.url}${fotoSrc(o.slug, f)}`),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Inicio', item: SITIO.url },
          { '@type': 'ListItem', position: 2, name: 'Obras', item: `${SITIO.url}/obras/` },
          { '@type': 'ListItem', position: 3, name: o.titulo, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <article>
        <header className="pagina pb-10 pt-8 md:pb-14 md:pt-12">
          <nav aria-label="Ruta" className="text-sm text-gris">
            <Link href="/obras/" className="enlace">
              Obras
            </Link>
            <span className="mx-2" aria-hidden="true">
              /
            </span>
            <span>{o.tipo}</span>
          </nav>
          <h1 className="t-display mt-6 max-w-4xl">{o.titulo}</h1>
          <p className="t-bajada mt-4 max-w-3xl">
            {o.cliente.replace(/\.$/, '')}. {encargo}
          </p>

          <dl className="ficha mt-10">
            <div>
              <dt>Año</dt>
              <dd>{periodo(o.anios)}</dd>
            </div>
            <div>
              <dt>Superficie</dt>
              <dd>{miles(o.m2)} m²</dd>
            </div>
            <div>
              <dt>{o.plazoDias ? 'Plazo de obra' : 'Etapas'}</dt>
              <dd>{o.plazoDias ? plazoTexto(o.plazoDias) : o.etapas.length}</dd>
            </div>
            <div>
              <dt>Ubicación</dt>
              <dd className="!text-base !font-normal md:!text-lg">{o.ubicacion}</dd>
            </div>
          </dl>

          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Alcance de la obra">
            {o.alcance.map((a) => (
              <li key={a} className="etiqueta">
                {a}
              </li>
            ))}
          </ul>
        </header>

        <div className="pagina grid gap-4 md:grid-cols-2 md:gap-6">
          {o.fotos.map((f, i) => (
            <div
              key={f.id}
              className={`overflow-hidden bg-niebla ${o.fotos.length % 2 === 1 && i === 0 ? 'md:col-span-2 md:aspect-[16/10]' : 'aspect-[4/5]'}`}
            >
              <Foto
                slug={o.slug}
                foto={f}
                alt={`${o.titulo}, ${o.cliente}. Foto ${i + 1} de ${o.fotos.length}`}
                sizes={
                  o.fotos.length % 2 === 1 && i === 0
                    ? '(min-width: 1200px) 1136px, 100vw'
                    : '(min-width: 1200px) 556px, (min-width: 768px) 50vw, 100vw'
                }
                prioridad={i === 0}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>

        {delCliente.length > 1 && (
          <div className="pagina flex flex-col gap-6 py-12 md:flex-row md:items-center md:gap-10 md:py-16">
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoSrc(logo)}
                width={logo.w}
                height={logo.h}
                alt={logo.nombre}
                loading="lazy"
                className="shrink-0"
              />
            )}
            <p className="max-w-2xl text-xl md:text-2xl">
              Una de las {delCliente.length} obras que hemos entregado a {o.cliente.replace(/\.$/, '')} entre{' '}
              {Math.min(...delCliente.map((f) => f.anio))} y {Math.max(...delCliente.map((f) => f.anio))}.{' '}
              <Link href="/registro/" className="enlace">
                Ver el registro
              </Link>
            </p>
          </div>
        )}
      </article>

      {otras.length > 0 && (
        <section className="border-t border-linea">
          <div className="pagina seccion">
            <h2 className="t-titulo">Otras obras de {o.tipo.toLowerCase()}</h2>
            <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-8 lg:grid-cols-3">
              {otras.map((d) => (
                <TarjetaObra key={d.slug} obra={d} sizes="(min-width: 1024px) 380px, 50vw" />
              ))}
            </div>
          </div>
        </section>
      )}

      <Conversemos titulo="¿Tienes una obra parecida?" />
    </>
  );
}
