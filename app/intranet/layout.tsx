import type { Metadata } from 'next';
import Link from 'next/link';
import { Marca } from '@/components/Header';
import { BotonSalir } from '@/components/intranet/BotonSalir';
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
            <span className="hidden text-gris sm:inline">Intranet</span>
          </Link>
          <nav className="flex items-center gap-4 sm:gap-6">
            {dentro && (
              <>
                <Link href="/intranet/" className="text-[0.9375rem] hover:text-azul">
                  Obras
                </Link>
                <Link href="/intranet/radar/" className="text-[0.9375rem] hover:text-azul">
                  Radar
                </Link>
              </>
            )}
            <a href="/" target="_blank" rel="noreferrer" className="hidden text-[0.9375rem] hover:text-azul sm:inline">
              Ver sitio
            </a>
            {dentro && <BotonSalir />}
          </nav>
        </div>
      </header>
      <main className="pagina py-10 md:py-14">{children}</main>
    </div>
  );
}
