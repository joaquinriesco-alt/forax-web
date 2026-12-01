import Link from 'next/link';
import { NAV, SITIO } from '@/lib/site';
import { servicios } from '@/lib/obras';
import { totales as leerTotales } from '@/lib/contenido';
import { Marca } from './Header';

export function Footer() {
  const totales = leerTotales();
  return (
    <footer className="no-print border-t border-linea bg-niebla">
      <div className="pagina grid gap-10 py-14 md:grid-cols-12">
        <div className="md:col-span-5">
          <Marca />
          <p className="mt-4 max-w-sm text-gris">
            Constructora de habilitaciones. {totales.obras} obras entregadas desde {SITIO.fundacion} en oficinas,
            sucursales bancarias y locales comerciales.
          </p>
        </div>

        <nav aria-label="Sitio" className="md:col-span-2">
          <h2 className="text-sm font-medium text-gris">Sitio</h2>
          <ul className="mt-3 space-y-2">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-azul">
                  {item.texto}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/registro/" className="hover:text-azul">
                Registro de obras
              </Link>
            </li>
            <li>
              <Link href="/contacto/" className="hover:text-azul">
                Contacto
              </Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Servicios" className="md:col-span-2">
          <h2 className="text-sm font-medium text-gris">Servicios</h2>
          <ul className="mt-3 space-y-2">
            {servicios.map((s) => (
              <li key={s.slug}>
                <Link href={`/servicios/${s.slug}/`} className="hover:text-azul">
                  {s.nombre}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-3">
          <h2 className="text-sm font-medium text-gris">Contacto</h2>
          <ul className="mt-3 space-y-2">
            <li>
              <a href={SITIO.whatsapp} className="hover:text-azul">
                WhatsApp {SITIO.telefono}
              </a>
            </li>
            <li>
              <a href={`mailto:${SITIO.email}`} className="hover:text-azul">
                {SITIO.email}
              </a>
            </li>
            <li>
              <a href={SITIO.linkedin} className="hover:text-azul">
                LinkedIn
              </a>
            </li>
            <li>
              <a href={SITIO.instagram} className="hover:text-azul">
                Instagram
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-linea">
        <p className="pagina py-5 text-sm text-gris">© {new Date().getFullYear()} FORAX. Santiago de Chile.</p>
      </div>
    </footer>
  );
}
