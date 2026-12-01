'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export type Diapositiva = {
  clave: string;
  src: string;
  srcSet: string;
  w: number;
  h: number;
  alt: string;
  href: string;
  titulo: string;
  detalle: string;
};

const INTERVALO = 6000;

/**
 * Foto grande del inicio. Con dos o más fotos, pasa de una a otra con un fundido cada 6 segundos.
 * Se detiene al pasar el mouse o con el botón de pausa, y no se mueve sola si el sistema pide menos movimiento.
 * Solo carga la foto actual y la siguiente.
 */
export function PortadaRotativa({ fotos, sizes }: { fotos: Diapositiva[]; sizes: string }) {
  const [actual, setActual] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [encima, setEncima] = useState(false);
  const [quieto, setQuieto] = useState(false);
  const [cargadas, setCargadas] = useState(() => new Set([0, 1]));
  const varias = fotos.length > 1;

  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    setQuieto(m.matches);
    const cambio = () => setQuieto(m.matches);
    m.addEventListener('change', cambio);
    return () => m.removeEventListener('change', cambio);
  }, []);

  useEffect(() => {
    setCargadas((c) => (c.has(actual + 1) ? c : new Set([...c, actual, (actual + 1) % fotos.length])));
  }, [actual, fotos.length]);

  useEffect(() => {
    if (!varias || pausa || encima || quieto) return;
    const t = setInterval(() => {
      if (!document.hidden) setActual((i) => (i + 1) % fotos.length);
    }, INTERVALO);
    return () => clearInterval(t);
  }, [varias, pausa, encima, quieto, fotos.length]);

  if (!fotos.length) return null;
  const f = fotos[actual];

  return (
    <figure onMouseEnter={() => setEncima(true)} onMouseLeave={() => setEncima(false)}>
      <div className="relative aspect-[4/5] overflow-hidden bg-niebla">
        {fotos.map((d, i) =>
          cargadas.has(i) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={d.clave}
              src={d.src}
              srcSet={d.srcSet}
              sizes={sizes}
              width={d.w}
              height={d.h}
              alt={i === actual ? d.alt : ''}
              aria-hidden={i === actual ? undefined : true}
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : 'low'}
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
                i === actual ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : null,
        )}
      </div>
      <figcaption className="mt-3 flex items-start justify-between gap-4">
        <span className="min-h-[2.5rem] text-sm text-gris">
          <Link href={f.href} className="enlace">
            {f.titulo}
          </Link>
          . {f.detalle}
        </span>
        {varias && (
          <div className="flex shrink-0 items-center gap-1.5 pt-1">
            {fotos.map((d, i) => (
              <button
                key={d.clave}
                type="button"
                aria-label={`Ver foto ${i + 1} de ${fotos.length}`}
                aria-current={i === actual ? 'true' : undefined}
                onClick={() => setActual(i)}
                className="group flex h-6 items-center"
              >
                <span
                  className={`block h-[3px] rounded-full transition-all duration-300 ${
                    i === actual ? 'w-5 bg-tinta' : 'w-2.5 bg-[#8A919B] group-hover:bg-gris'
                  }`}
                />
              </button>
            ))}
            {!quieto && (
              <button
                type="button"
                onClick={() => setPausa((p) => !p)}
                aria-label={pausa ? 'Seguir pasando las fotos' : 'Pausar las fotos'}
                className="ml-1 flex h-6 w-6 items-center justify-center text-gris hover:text-tinta"
              >
                {pausa ? (
                  <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
                    <path d="M0 0l10 6-10 6z" fill="currentColor" />
                  </svg>
                ) : (
                  <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true">
                    <path d="M0 0h3.5v12H0zM6.5 0H10v12H6.5z" fill="currentColor" />
                  </svg>
                )}
              </button>
            )}
          </div>
        )}
      </figcaption>
    </figure>
  );
}
