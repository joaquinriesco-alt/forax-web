import type { Metadata } from 'next';
import { miles } from '@/lib/obras';
import { datosSitio, registroReciente, totales as leerTotales } from '@/lib/contenido';
import { SITIO } from '@/lib/site';
import { Registro } from '@/components/Registro';
import { Conversemos } from '@/components/Conversemos';

export function generateMetadata(): Metadata {
  const totales = leerTotales();
  return {
  title: `Registro de obras ${totales.desde}–${totales.hasta}`,
  description: `Las ${totales.obras} obras de habilitación entregadas por FORAX entre ${totales.desde} y ${totales.hasta}, con cliente, superficie, comuna y plazo. Se puede descargar en PDF.`,
  alternates: { canonical: '/registro/' },
  };
}

export default function PaginaRegistro() {
  const totales = leerTotales();
  const s = datosSitio();
  return (
    <>
      <section className="pagina pb-10 pt-10 md:pb-14 md:pt-16 print:pb-6 print:pt-0">
        <p className="solo-print mb-8 text-2xl font-extrabold tracking-tight text-marino">
          FORAX<span className="text-azul">.</span>
        </p>
        <h1 className="t-display max-w-4xl">
          Registro de obras, {totales.desde}–{totales.hasta}
        </h1>
        <p className="t-bajada mt-6 max-w-2xl">
          Nuestro currículum: {totales.obras} obras, {miles(totales.m2)} m² y {totales.clientes} clientes. De la más
          reciente a la más antigua. El plazo es el de ejecución en obra.
        </p>
        <a href={SITIO.pdfRegistro} className="no-print boton mt-8" download>
          Descargar en PDF
        </a>
      </section>

      <section className="pagina pb-16 md:pb-24">
        <Registro filas={registroReciente()} filtros id="registro" />
        <p className="solo-print mt-8 text-gris">
          FORAX · {s.telefono} · {s.email} · forax.cl
        </p>
      </section>

      <Conversemos />
    </>
  );
}
