'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { accion } from './api';
import { Aviso } from './ui';

export type FilaRegistro = { n: number; anio: number; cliente: string; trabajo: string; m2: number | null; comuna: string };

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function NuevaObra({ filas }: { filas: FilaRegistro[] }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [creando, setCreando] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibles = useMemo(() => {
    const palabras = norm(q).split(/\s+/).filter(Boolean);
    const l = filas.filter((f) => {
      const t = norm(`${f.anio} ${f.cliente} ${f.trabajo} ${f.comuna}`);
      return palabras.every((p) => t.includes(p));
    });
    return l.slice(0, 60);
  }, [q, filas]);

  async function crear(n: number) {
    setCreando(n);
    setError(null);
    const r = await accion({ accion: 'crearObra', n });
    if (r.error || !r.slug) {
      setError(r.error ?? 'No se pudo crear.');
      setCreando(null);
      return;
    }
    router.push(`/intranet/web/fichas/${r.slug}/`);
  }

  return (
    <div className="space-y-6">
      <label className="block max-w-xl">
        <span className="text-sm text-gris">Buscar en el registro</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cliente, comuna, año u obra"
          className="campo mt-1"
          autoFocus
        />
      </label>
      <Aviso texto={error} />
      <ul className="border-t border-tinta">
        {visibles.map((f) => (
          <li key={f.n} className="flex items-center gap-4 border-b border-linea py-3">
            <span className="w-12 shrink-0 text-gris tabular-nums">{f.anio}</span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{f.cliente}</p>
              <p className="text-sm text-gris">
                {f.trabajo}. {f.m2 ? `${f.m2} m², ` : ''}
                {f.comuna}.
              </p>
            </div>
            <button type="button" className="btn-secundario shrink-0" disabled={creando !== null} onClick={() => crear(f.n)}>
              {creando === f.n ? 'Creando…' : 'Crear ficha'}
            </button>
          </li>
        ))}
      </ul>
      {visibles.length === 0 && <p className="text-gris">No hay obras que coincidan con “{q}”.</p>}
      {filas.length > 60 && visibles.length === 60 && (
        <p className="text-sm text-gris">Se muestran las primeras 60. Escribe para buscar las demás.</p>
      )}
    </div>
  );
}
