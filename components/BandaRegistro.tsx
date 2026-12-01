import Link from 'next/link';
import { totales as leerTotales } from '@/lib/contenido';
import { SITIO } from '@/lib/site';

/** Franja que lleva al registro completo (el currículum de obras) y a su PDF. */
export function BandaRegistro() {
  const totales = leerTotales();
  return (
    <section className="border-t border-linea" aria-label="Registro de obras">
      <div className="pagina flex flex-col gap-5 py-10 md:flex-row md:items-center md:justify-between md:py-12">
        <p className="max-w-xl text-xl font-medium md:text-2xl">
          Nuestro currículum: las {totales.obras} obras, una por una, desde {totales.desde}.
        </p>
        <div className="flex flex-wrap gap-x-7 gap-y-3">
          <Link href="/registro/" className="enlace">
            Ver el registro de obras
          </Link>
          <a href={SITIO.pdfRegistro} className="enlace" download>
            Descargar PDF
          </a>
        </div>
      </div>
    </section>
  );
}
