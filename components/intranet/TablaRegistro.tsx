'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export type FilaTabla = {
  n: number;
  anio: number;
  cliente: string;
  trabajo: string;
  comuna: string;
  m2: number | null;
  tipo: string;
  ficha: { slug: string; nFotos: number } | null;
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function TablaRegistro({ filas, tipos }: { filas: FilaTabla[]; tipos: readonly string[] }) {
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('');
  const [soloFotos, setSoloFotos] = useState(false);

  const visibles = useMemo(() => {
    // Cada palabra tiene que aparecer, en cualquier orden.
    const palabras = norm(q).split(/\s+/).filter(Boolean);
    return filas.filter((f) => {
      if (tipo && f.tipo !== tipo) return false;
      if (soloFotos && !(f.ficha && f.ficha.nFotos > 0)) return false;
      const t = norm(`${f.anio} ${f.cliente} ${f.trabajo} ${f.comuna}`);
      return palabras.every((p) => t.includes(p));
    });
  }, [q, tipo, soloFotos, filas]);

  return (
    <div>
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <label className="block md:w-80">
          <span className="text-sm text-gris">Buscar</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cliente, comuna, año u obra" className="campo mt-1" />
        </label>
        <label className="block md:w-60">
          <span className="text-sm text-gris">Tipo</span>
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} className="campo mt-1">
            <option value="">Todos</option>
            {tipos.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 py-2.5 md:ml-2">
          <input type="checkbox" checked={soloFotos} onChange={(e) => setSoloFotos(e.target.checked)} className="h-5 w-5 accent-[#2563EB]" />
          <span>Solo con fotos</span>
        </label>
      </div>

      <p aria-live="polite" className="mt-5 text-sm text-gris">
        {visibles.length === 1 ? '1 obra' : `${visibles.length} obras`}
      </p>

      <div className="mt-2 overflow-x-auto border-t border-tinta">
        <table className="w-full min-w-[720px] text-left text-[0.9375rem]">
          <thead className="text-sm text-gris">
            <tr className="border-b border-linea">
              <th scope="col" className="py-2.5 pr-3 font-normal">Año</th>
              <th scope="col" className="py-2.5 pr-3 font-normal">Cliente</th>
              <th scope="col" className="py-2.5 pr-3 font-normal">Obra</th>
              <th scope="col" className="py-2.5 pr-3 text-right font-normal">m²</th>
              <th scope="col" className="py-2.5 pr-3 font-normal">Comuna</th>
              <th scope="col" className="py-2.5 font-normal">Fotos</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((f) => (
              <tr key={f.n} className="border-b border-linea align-top hover:bg-niebla">
                <td className="py-2.5 pr-3 tabular-nums text-gris">{f.anio}</td>
                <td className="py-2.5 pr-3">{f.cliente}</td>
                <td className="py-2.5 pr-3">
                  <Link href={`/intranet/web/registro/${f.n}/`} className="hover:text-azul hover:underline">
                    {f.trabajo}
                  </Link>
                </td>
                <td className="py-2.5 pr-3 text-right tabular-nums">{f.m2 ? miles(f.m2) : ''}</td>
                <td className="py-2.5 pr-3">{f.comuna}</td>
                <td className="py-2.5 whitespace-nowrap">
                  {f.ficha ? (
                    <Link href={`/intranet/web/fichas/${f.ficha.slug}/`} className="enlace">
                      {f.ficha.nFotos === 1 ? '1 foto' : `${f.ficha.nFotos} fotos`}
                    </Link>
                  ) : (
                    <span className="text-gris">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {visibles.length === 0 && <p className="mt-6 text-gris">No hay obras que coincidan.</p>}
    </div>
  );
}
