'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { accion } from './api';
import { Aviso } from './ui';

export type FichaLista = {
  slug: string;
  titulo: string;
  cliente: string;
  anio: number;
  nFotos: number;
  visible: boolean;
  miniatura: string | null;
};

export function ListaFichas({ fichas }: { fichas: FichaLista[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [, refrescar] = useTransition();

  async function mover(slug: string, paso: number) {
    setOcupado(true);
    setError(null);
    const r = await accion({ accion: 'moverObra', slug, paso });
    if (r.error) setError(r.error);
    refrescar(() => router.refresh());
    setOcupado(false);
  }

  return (
    <>
      <Aviso texto={error} />
      <ul className="mt-6 border-t border-tinta">
        {fichas.map((o, i) => (
          <li key={o.slug} className="flex items-center gap-4 border-b border-linea py-3">
            {o.miniatura ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={o.miniatura} alt="" className="h-16 w-14 shrink-0 object-cover" />
            ) : (
              <span className="flex h-16 w-14 shrink-0 items-center justify-center bg-niebla text-xs text-gris">Sin foto</span>
            )}
            <div className="min-w-0 flex-1">
              <Link href={`/intranet/web/fichas/${o.slug}/`} className="font-medium hover:text-azul">
                {o.titulo}
              </Link>
              <p className="truncate text-sm text-gris">
                {o.cliente}, {o.anio}. {o.nFotos === 1 ? '1 foto' : `${o.nFotos} fotos`}
                {!o.visible && <span className="ml-2 text-[#B42318]">Oculta</span>}
                {o.visible && o.nFotos === 0 && <span className="ml-2 text-[#B42318]">No se ve hasta tener fotos</span>}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" className="btn-icono" aria-label={`Subir ${o.titulo}`} disabled={ocupado || i === 0} onClick={() => mover(o.slug, -1)}>
                ↑
              </button>
              <button type="button" className="btn-icono" aria-label={`Bajar ${o.titulo}`} disabled={ocupado || i === fichas.length - 1} onClick={() => mover(o.slug, 1)}>
                ↓
              </button>
            </div>
            <Link href={`/intranet/web/fichas/${o.slug}/`} className="btn-secundario hidden sm:inline-flex">
              Editar
            </Link>
          </li>
        ))}
      </ul>
      {fichas.length === 0 && <p className="mt-6 text-gris">Todavía no hay fichas. Crea una desde el registro.</p>}
    </>
  );
}
