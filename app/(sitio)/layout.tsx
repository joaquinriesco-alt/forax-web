import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

// Las páginas leen el contenido en cada visita: lo que cambias en la intranet se ve al instante.
export const dynamic = 'force-dynamic';

export default function LayoutSitio({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#contenido"
        className="no-print sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <Header />
      <main id="contenido">{children}</main>
      <Footer />
    </>
  );
}
