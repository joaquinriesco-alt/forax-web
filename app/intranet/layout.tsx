import type { Metadata } from 'next';
import Link from 'next/link';
import { logoActual, Marca } from '@/components/Header';
import { BotonSalir } from '@/components/intranet/BotonSalir';
import { Menu } from '@/components/intranet/Menu';
import { hoySantiago, leerRadar } from '@/lib/radar';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Intranet',
  robots: { index: false, follow: false },
};

export default function LayoutIntranet({ children }: { children: React.ReactNode }) {
  const dentro = sesionActiva();
  // Acciones del radar para hoy o atrasadas: se marcan en el menú Marketing.
  let vencidas = 0;
  if (dentro) {
    const hoy = hoySantiago();
    vencidas = leerRadar().acciones.filter((a) => !a.hecha && a.vence && a.vence <= hoy).length;
  }
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-linea">
        <div className="pagina flex h-16 items-center justify-between">
          <Link href={dentro ? '/intranet/' : '/'} className="flex items-center gap-3">
            <Marca logo={logoActual()} />
            <span className="hidden text-gris sm:inline">Intranet</span>
          </Link>
          <div className="flex items-center gap-6">
            <a href="/" target="_blank" rel="noreferrer" className="hidden text-[0.9375rem] hover:text-azul sm:inline">
              Ver sitio
            </a>
            {dentro && <BotonSalir />}
          </div>
        </div>
        {dentro && (
          <div className="pagina">
            <Menu
              etiqueta="Intranet"
              clase="menu-principal"
              items={[
                { href: '/intranet/web/', texto: 'Web' },
                {
                  href: '/intranet/radar/',
                  texto: 'Marketing',
                  aviso: { n: vencidas, texto: vencidas === 1 ? 'acción para hoy o atrasada' : 'acciones para hoy o atrasadas' },
                },
              ]}
            />
          </div>
        )}
      </header>
      <main className="pagina py-10 md:py-12">{children}</main>
    </div>
  );
}
