import Link from 'next/link';
import { aproximado } from '@/lib/obras';
import { obrasDeClientesQueRepiten, totales as leerTotales } from '@/lib/contenido';
import { SITIO } from '@/lib/site';

/**
 * Bajo los logos: los años, tres cifras grandes y la frase de los clientes que repiten.
 * Las cifras se redondean hacia abajo (150+, 75.000+, 30+), así nunca dicen más de lo que hay en el registro.
 */
export function Resumen() {
  const t = leerTotales();
  const repiten = obrasDeClientesQueRepiten();
  return (
    <section className="border-t border-linea" aria-labelledby="resumen">
      <div className="pagina seccion text-center">
        <Link href="/quienes-somos/" className="pastilla">
          Quiénes somos
        </Link>
        <h2 id="resumen" className="t-display mx-auto mt-8 max-w-4xl font-semibold">
          {SITIO.trayectoria} años redefiniendo <span className="block text-azul">el estándar constructivo.</span>
        </h2>
        <dl className="cifras-grandes mx-auto mt-14 max-w-5xl md:mt-20">
          <div>
            <dt>Obras entregadas</dt>
            <dd>{aproximado(t.obras, 10)}</dd>
          </div>
          <div>
            <dt>m² habilitados</dt>
            <dd>{aproximado(t.m2, 5000)}</dd>
          </div>
          <div>
            <dt>Clientes</dt>
            <dd>{aproximado(t.clientes, 5)}</dd>
          </div>
        </dl>
        <p className="t-bajada mx-auto mt-14 max-w-2xl text-balance md:mt-16">
          {repiten} de las {t.obras} obras son de clientes que nos han contratado más de una vez.
        </p>
      </div>
    </section>
  );
}
