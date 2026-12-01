import type { Metadata } from 'next';
import Link from 'next/link';
import { Marca } from '@/components/Header';
import { BotonSalir } from '@/components/intranet/BotonSalir';
import { Menu } from '@/components/intranet/Menu';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Intranet',
  robots: { index: false, follow: false },
};

export default function LayoutIntranet({ children }: { children: React.ReactNode }) {
  const dentro = sesionActiva();
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-linea">
        <div className="pagina flex h-16 items-center justify-between">
          <Link href={dentro ? '/intranet/' : '/'} className="flex items-baseline gap-3">
            <Marca />
            <span className="text-gris">Intranet</span>
          </Link>
          <div className="flex items-center gap-6">
            <a href="/" target="_blank" rel="noreferrer" className="text-[0.9375rem] hover:text-azul">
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
                { href: '/intranet/marketing/', texto: 'Marketing' },
              ]}
            />
          </div>
        )}
      </header>
      <main className="pagina py-10 md:py-12">{children}</main>
    </div>
  );
}
