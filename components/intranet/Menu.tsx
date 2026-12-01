'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = { href: string; texto: string; aviso?: { n: number; texto: string } };

/** Menú con la sección actual marcada. `clase` decide el estilo: principal (Web, Marketing) o secundario. */
export function Menu({ items, etiqueta, clase }: { items: Item[]; etiqueta: string; clase: 'menu-principal' | 'menu-secundario' }) {
  const ruta = usePathname() ?? '';
  return (
    <nav aria-label={etiqueta} className={clase}>
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={ruta.startsWith(i.href) ? 'page' : undefined}>
          {i.texto}
          {i.aviso && i.aviso.n > 0 && (
            <span className="aviso-menu" title={i.aviso.texto}>
              {i.aviso.n}
              <span className="sr-only"> {i.aviso.texto}</span>
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
