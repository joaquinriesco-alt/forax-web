import Link from 'next/link';
import { datosSitio } from '@/lib/contenido';
import { NAV } from '@/lib/site';

type Logo = { src: string; w: number; h: number } | null;

/** El logo que se sube en la intranet o, si no hay, la marca de texto "FORAX.". */
export function Marca({ logo = null, claro = false }: { logo?: Logo; claro?: boolean }) {
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo.src} alt="FORAX" width={logo.w} height={logo.h} className="block h-7 w-auto max-w-[180px] object-contain object-left md:h-8" />
    );
  }
  return (
    <span className={`text-2xl font-extrabold tracking-tight ${claro ? 'text-white' : 'text-marino'}`}>
      FORAX<span className={claro ? 'text-white/60' : 'text-azul'}>.</span>
    </span>
  );
}

/** Logo actual del sitio para ese fondo, listo para <Marca logo={...} />. Solo servidor. */
export function logoActual(fondo: 'claro' | 'oscuro' = 'claro'): Logo {
  const s = datosSitio();
  if (fondo === 'oscuro') return s.logoOscuro && s.logoOscuroSrc ? { src: s.logoOscuroSrc, w: s.logoOscuro.w, h: s.logoOscuro.h } : null;
  return s.logo && s.logoSrc ? { src: s.logoSrc, w: s.logo.w, h: s.logo.h } : null;
}

export function Header() {
  const logo = logoActual();
  return (
    <header className="no-print sticky top-0 z-40 border-b border-linea bg-white/95 backdrop-blur">
      <div className="pagina flex h-16 items-center justify-between md:h-20">
        <Link href="/" aria-label="FORAX, inicio">
          <Marca logo={logo} />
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
