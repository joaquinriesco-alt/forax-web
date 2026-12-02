import type { Metadata } from 'next';
import { miles } from '@/lib/obras';
import { destacadas as leerDestacadas, totales as leerTotales } from '@/lib/contenido';
import { GrillaObras } from '@/components/GrillaObras';
import { BandaRegistro } from '@/components/BandaRegistro';
import { Conversemos } from '@/components/Conversemos';

export function generateMetadata(): Metadata {
  const totales = leerTotales();
  return {
  title: 'Obras',
  description: `Obras de habilitación de FORAX: oficinas corporativas, sucursales bancarias y locales comerciales. ${totales.obras} obras entregadas entre ${totales.desde} y ${totales.hasta}.`,
  alternates: { canonical: '/obras/' },
  };
}

export default function Obras() {
  const destacadas = leerDestacadas();
  const totales = leerTotales();
  return (
    <>
      <section className="pagina pb-12 pt-10 md:pb-16 md:pt-16">
        <h1 className="t-display">Obras</h1>
        <p className="t-bajada mt-6 max-w-2xl">
          {totales.obras} obras entregadas entre {totales.desde} y {totales.hasta}: {miles(totales.m2)} m² en{' '}
          {totales.comunas} comunas. Estas {destacadas.length} tienen registro fotográfico.
        </p>
      </section>

      <section className="pagina pb-16 md:pb-24">
        <GrillaObras obras={destacadas} />
      </section>

      <BandaRegistro />
      <Conversemos />
    </>
  );
}
