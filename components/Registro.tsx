import Link from 'next/link';
import { miles, plazoTexto, TIPOS, type Obra } from '@/lib/obras';
import { paginaPorRegistro } from '@/lib/contenido';

type Props = {
  filas: Obra[];
  /** Muestra los filtros por tipo y el buscador. */
  filtros?: boolean;
  /** Oculta la columna cliente (cuando todas las filas son del mismo). */
  sinCliente?: boolean;
  id?: string;
};

const NOMBRE_TIPO: Record<string, string> = {
  'Sucursales bancarias': 'Sucursales bancarias',
  'Oficinas corporativas': 'Oficinas',
  'Educación / institucional': 'Educación',
  'Retail y tiendas': 'Locales comerciales',
};

// Filtro sin dependencias: funciona aunque no cargue el resto del JavaScript.
const SCRIPT = `
(function () {
  document.querySelectorAll('[data-registro]').forEach(function (raiz) {
    var filas = [].slice.call(raiz.querySelectorAll('tbody tr'));
    var botones = [].slice.call(raiz.querySelectorAll('[data-tipo]'));
    var buscar = raiz.querySelector('[data-buscar]');
    var cuenta = raiz.querySelector('[data-cuenta]');
    var tipo = '';
    function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); }
    function aplicar() {
      var palabras = buscar ? norm(buscar.value).split(/\\s+/).filter(Boolean) : [];
      var n = 0;
      filas.forEach(function (tr) {
        var t = norm(tr.textContent);
        var ok = (!tipo || tr.getAttribute('data-t') === tipo) && palabras.every(function (p) { return t.indexOf(p) > -1; });
        tr.hidden = !ok;
        if (ok) n++;
      });
      if (cuenta) cuenta.textContent = n === 1 ? '1 obra' : n + ' obras';
    }
    botones.forEach(function (b) {
      b.addEventListener('click', function () {
        tipo = b.getAttribute('data-tipo');
        botones.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        aplicar();
      });
    });
    if (buscar) buscar.addEventListener('input', aplicar);
  });
})();
`;

export function Registro({ filas, filtros = false, sinCliente = false, id }: Props) {
  const paginas = paginaPorRegistro();
  const porTipo = TIPOS.map((t) => ({ tipo: t, n: filas.filter((f) => f.tipo === t).length })).filter((t) => t.n > 0);

  return (
    <div className="tabla registro" data-registro id={id}>
      {filtros && (
        <div className="no-print mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Filtrar por tipo de obra" className="flex flex-wrap gap-2">
            <button type="button" className="filtro" data-tipo="" aria-pressed="true">
              Todas
            </button>
            {porTipo.map((t) => (
              <button key={t.tipo} type="button" className="filtro" data-tipo={t.tipo} aria-pressed="false">
                {NOMBRE_TIPO[t.tipo] ?? t.tipo} <span className="opacity-60">{t.n}</span>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-3 text-sm text-gris">
            <span>Buscar</span>
            <input
              type="search"
              data-buscar
              placeholder="Cliente, comuna u obra"
              className="w-full rounded-[2px] border border-linea px-3.5 py-2 text-base text-tinta placeholder:text-gris/70 lg:w-72"
            />
          </label>
        </div>
      )}

      {filtros && (
        <p data-cuenta aria-live="polite" className="no-print mb-2 text-sm text-gris">
          {filas.length} obras
        </p>
      )}

      <table>
        <thead>
          <tr>
            <th scope="col">Año</th>
            {!sinCliente && <th scope="col">Cliente</th>}
            <th scope="col">Obra</th>
            <th scope="col" className="num">
              Superficie
            </th>
            <th scope="col">Comuna</th>
            <th scope="col" className="num">
              Plazo
            </th>
          </tr>
        </thead>
        <tbody>
          {filas.map((o) => {
            const pagina = paginas.get(o.n);
            return (
              <tr key={o.n} data-t={o.tipo}>
                <td className="c-anio">{o.anio}</td>
                {!sinCliente && <td className="c-cliente">{o.cliente}</td>}
                <td className={sinCliente ? 'c-cliente' : 'c-obra'}>
                  {pagina ? <Link href={`/obras/${pagina}/`}>{o.trabajo}</Link> : o.trabajo}
                </td>
                <td className="c-m2 num">{o.m2 ? `${miles(o.m2)} m²` : ''}</td>
                <td className="c-comuna">{o.comuna}</td>
                <td className="c-plazo num">{plazoTexto(o.plazoDias)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {filtros && <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />}
    </div>
  );
}
