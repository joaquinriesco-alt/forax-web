import { miles, obrasDeClientesQueRepiten, totales } from '@/lib/obras';

/** La frase de los clientes que repiten y las cuatro cifras de la empresa. */
export function Resumen() {
  return (
    <section className="border-t border-linea" aria-labelledby="resumen">
      <div className="pagina seccion grid gap-12 md:grid-cols-12 md:gap-8">
        <h2 id="resumen" className="t-titulo md:col-span-7 lg:col-span-6">
          {obrasDeClientesQueRepiten} de las {totales.obras} obras son de clientes que nos han contratado más de una
          vez.
        </h2>
        <dl className="cifras md:col-span-5 lg:col-start-8">
          <div>
            <dt>Obras entregadas</dt>
            <dd>{totales.obras}</dd>
          </div>
          <div>
            <dt>m² habilitados</dt>
            <dd>{miles(totales.m2)}</dd>
          </div>
          <div>
            <dt>Clientes</dt>
            <dd>{totales.clientes}</dd>
          </div>
          <div>
            <dt>Años de trayectoria</dt>
            <dd>{totales.hasta - totales.desde}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
