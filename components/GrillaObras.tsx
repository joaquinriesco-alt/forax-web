import type { Destacada } from '@/lib/obras';
import { TarjetaObra } from './TarjetaObra';

/**
 * Obras con foto. En computador, grilla de 2 o 3 columnas. En celular, `carrusel` las pone en una fila
 * que se desliza con el dedo (se asoma la siguiente); `grilla` las deja en 2 columnas.
 */
export function GrillaObras({ obras, carrusel = false }: { obras: Destacada[]; carrusel?: boolean }) {
  const sizes = carrusel ? '(min-width: 1024px) 380px, (min-width: 768px) 50vw, 80vw' : '(min-width: 1024px) 380px, 50vw';
  if (!carrusel) {
    return (
      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-8 md:gap-y-10 lg:grid-cols-3">
        {obras.map((o) => (
          <TarjetaObra key={o.slug} obra={o} sizes={sizes} />
        ))}
      </div>
    );
  }
  return (
    <div className="sin-barra -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-1 md:mx-0 md:grid md:grid-cols-2 md:gap-x-8 md:gap-y-10 md:overflow-visible md:px-0 lg:grid-cols-3">
      {obras.map((o) => (
        <div key={o.slug} className="w-[78%] shrink-0 snap-start md:w-auto">
          <TarjetaObra obra={o} sizes={sizes} />
        </div>
      ))}
    </div>
  );
}
