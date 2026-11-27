import Link from 'next/link';
import { NAV } from '@/lib/site';

export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <span className={`text-2xl font-extrabold tracking-tight ${claro ? 'text-white' : 'text-marino'}`}>
      FORAX<span className={claro ? 'text-white/60' : 'text-azul'}>.</span>
    </span>
  );
}

export function Header() {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-linea bg-white/95 backdrop-blur">
      <div className="pagina flex h-16 items-center justify-between md:h-20">
        <Link href="/" aria-label="FORAX, inicio">
          <Marca />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-8 md:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-[0.9375rem] hover:text-azul">
              {item.texto}
            </Link>
          ))}
          <Link href="/contacto/" className="boton !px-5 !py-2.5 !text-[0.9375rem]">
            Conversemos
          </Link>
        </nav>

        <details className="menu md:hidden">
          <summary className="rounded-[2px] border border-linea px-3.5 py-2 text-[0.9375rem]">Menú</summary>
          <nav
            aria-label="Principal"
            className="absolute inset-x-0 top-16 border-b border-linea bg-white px-5 pb-6 pt-2 shadow-[0_12px_24px_-12px_rgba(16,20,24,0.18)]"
          >
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} className="block border-b border-linea py-4 text-lg">
                {item.texto}
              </Link>
            ))}
            <Link href="/contacto/" className="boton mt-5 w-full">
              Conversemos
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
