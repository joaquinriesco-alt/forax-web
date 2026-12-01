import type { Metadata } from 'next';
import Link from 'next/link';
import { logosVisibles, obrasDeClientesQueRepiten, registroReciente, totales as leerTotales } from '@/lib/contenido';
import { SITIO } from '@/lib/site';
import { Proceso } from '@/components/Proceso';
import { CintaLogos } from '@/components/Logos';
import { BandaRegistro } from '@/components/BandaRegistro';
import { Conversemos } from '@/components/Conversemos';

export function generateMetadata(): Metadata {
  return {
  title: 'Quiénes somos',
  description: `FORAX es una constructora chilena de habilitaciones. ${leerTotales().obras} obras entregadas desde ${SITIO.fundacion} para bancos, estudios de abogados, telecomunicaciones y retail.`,
  alternates: { canonical: '/quienes-somos/' },
  };
}

export default function QuienesSomos() {
  const obras = registroReciente();
  const totales = leerTotales();
  const repiten = obrasDeClientesQueRepiten();
  const primera = obras[obras.length - 1];

  return (
    <>
      <section className="pagina pb-12 pt-10 md:pb-16 md:pt-16">
        <h1 className="t-display max-w-4xl">Constructora de habilitaciones desde {SITIO.fundacion}.</h1>
        <p className="t-bajada mt-6 max-w-2xl">
          FORAX es una constructora chilena especializada en habilitación corporativa y retail. Entregamos espacios
          pensados para operar: funcionales, durables y alineados con el estándar de cada marca.
        </p>
      </section>

      <section className="pagina grid gap-12 pb-16 md:grid-cols-12 md:gap-8 md:pb-24">
        <div className="space-y-5 text-lg md:col-span-7">
          <p>
            Partimos en {primera.anio} como una empresa familiar, remodelando oficinas para el {primera.cliente} en{' '}
            {primera.comuna}. Desde entonces hemos entregado {totales.obras} obras en {totales.comunas} comunas, de La
            Serena a Puerto Montt.
          </p>
          <p>
            Trabajamos con una red de más de 80 especialistas en las partidas críticas: tabiquería, climatización,
            electricidad, alfombras, carpintería y vidrios. Cada obra se planifica, controla y documenta con la misma
            disciplina, sea una sucursal bancaria, un piso de oficinas o un local comercial.
          </p>
          <p>Trabajamos solo para empresas. No hacemos vivienda.</p>
        </div>

        <div className="md:col-span-5">
          <dl className="cifras">
            <div>
              <dt>Bancos y servicios financieros</dt>
              <dd>{obras.filter((o) => o.rubro === 'Bancos y servicios financieros').length}</dd>
            </div>
            <div>
              <dt>Telecomunicaciones</dt>
              <dd>{obras.filter((o) => o.rubro === 'Telecomunicaciones y tecnología').length}</dd>
            </div>
            <div>
              <dt>Servicios profesionales</dt>
              <dd>{obras.filter((o) => o.rubro === 'Servicios profesionales').length}</dd>
            </div>
            <div>
              <dt>Educación y retail</dt>
              <dd>{obras.filter((o) => o.rubro === 'Educación' || o.rubro === 'Retail y consumo').length}</dd>
            </div>
          </dl>
          <p className="mt-6 text-sm text-gris">Obras según el rubro del cliente.</p>
        </div>
      </section>

      <section className="border-t border-linea" aria-labelledby="clientes">
        <div className="pagina pb-10 pt-16 md:pt-24">
          <h2 id="clientes" className="t-titulo">
            Clientes
          </h2>
        </div>
        <CintaLogos lista={logosVisibles()} />
        <div className="pb-16 md:pb-24" />
      </section>

      <section className="bg-niebla">
        <div className="pagina seccion">
          <h2 className="t-titulo">Por qué FORAX</h2>
          <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-t border-tinta pt-4">
              <h3 className="text-xl font-medium tracking-normal">40 años de obras documentadas</h3>
              <p className="mt-2 text-gris">
                Cada obra está en el{' '}
                <Link href="/obras/#registro" className="enlace">
                  registro
                </Link>
                , con cliente, superficie y plazo.
              </p>
            </div>
            <div className="border-t border-tinta pt-4">
              <h3 className="text-xl font-medium tracking-normal">Clientes que vuelven</h3>
              <p className="mt-2 text-gris">
                {repiten} de las {totales.obras} obras son de clientes que nos han contratado más
                de una vez.
              </p>
            </div>
            <div className="border-t border-tinta pt-4">
              <h3 className="text-xl font-medium tracking-normal">Plazos cortos</h3>
              <p className="mt-2 text-gris">
                El plazo mediano de nuestras obras es de {totales.plazoMediano} días. El tiempo es crítico para tu
                operación.
              </p>
            </div>
            <div className="border-t border-tinta pt-4">
              <h3 className="text-xl font-medium tracking-normal">Un solo responsable</h3>
              <p className="mt-2 text-gris">Gestión completa de la obra y de todas las especialidades.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="pagina seccion">
        <h2 className="t-titulo">Cómo trabajamos</h2>
        <div className="mt-10">
          <Proceso />
        </div>
      </section>

      <BandaRegistro />
      <Conversemos />
    </>
  );
}
