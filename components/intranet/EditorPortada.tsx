'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { accion } from './api';
import { Aviso } from './ui';

type FotoElegible = { slug: string; foto: string; src: string; titulo: string };
export type FichaPortada = { slug: string; titulo: string; cliente: string; fotos: { id: string; src: string }[] };

type Props = {
  seleccion: FotoElegible[];
  fichas: FichaPortada[];
  max: number;
  ocultas: number; // fichas con fotos que no se ven en la web
};

const clave = (slug: string, foto: string) => `${slug}/${foto}`;

export function EditorPortada({ seleccion, fichas, max, ocultas }: Props) {
  const router = useRouter();
  const [, refrescar] = useTransition();
  const [lista, setLista] = useState(seleccion);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const elegidas = new Set(lista.map((p) => clave(p.slug, p.foto)));

  async function guardar(nueva: FotoElegible[]) {
    const antes = lista;
    setLista(nueva);
    setOcupado(true);
    setError(null);
    const r = await accion({ accion: 'portadas', lista: nueva.map(({ slug, foto }) => ({ slug, foto })) });
    setOcupado(false);
    if (r.error) {
      setError(r.error);
      setLista(antes);
      return;
    }
    refrescar(() => router.refresh());
  }

  function mover(i: number, paso: number) {
    const j = i + paso;
    if (j < 0 || j >= lista.length) return;
    const n = [...lista];
    [n[i], n[j]] = [n[j], n[i]];
    guardar(n);
  }

  function alternar(f: FichaPortada, id: string, src: string) {
    const k = clave(f.slug, id);
    if (elegidas.has(k)) guardar(lista.filter((p) => clave(p.slug, p.foto) !== k));
    else if (lista.length < max) guardar([...lista, { slug: f.slug, foto: id, src, titulo: f.titulo }]);
  }

  return (
    <div className="space-y-14">
      <section aria-labelledby="t-elegidas">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="t-elegidas" className="text-2xl">
              En la portada{' '}
              <span className="text-gris">
                {lista.length} de {max}
              </span>
            </h2>
            <p className="mt-1 text-sm text-gris">Pasan en este orden, una cada 6 segundos. La primera es la que se ve al compartir el link del sitio.</p>
          </div>
        </div>
        <div className="mt-4 space-y-2">
          <Aviso texto={error} />
          {lista.length === 1 && <Aviso texto="Con una sola foto la portada no rota. Elige al menos dos." />}
          {lista.length === 0 && <Aviso texto="No hay fotos elegidas. El inicio muestra la primera foto de la primera ficha." />}
        </div>
        {lista.length > 0 && (
          <ol className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {lista.map((p, i) => (
              <li key={clave(p.slug, p.foto)} className="border border-linea">
                <div className="relative aspect-[4/5] bg-niebla">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={`Foto ${i + 1}: ${p.titulo}`} className="h-full w-full object-cover" />
                  <span className="etiqueta-foto absolute left-2 top-2">{i + 1}</span>
                </div>
                <p className="truncate px-2 pt-2 text-sm">{p.titulo}</p>
                <div className="flex flex-wrap gap-1 p-2">
                  <button type="button" className="btn-icono" aria-label={`Mover foto ${i + 1} antes`} disabled={ocupado || i === 0} onClick={() => mover(i, -1)}>
                    ←
                  </button>
                  <button type="button" className="btn-icono" aria-label={`Mover foto ${i + 1} después`} disabled={ocupado || i === lista.length - 1} onClick={() => mover(i, 1)}>
                    →
                  </button>
                  <button type="button" className="btn-secundario" disabled={ocupado} onClick={() => guardar(lista.filter((_, k) => k !== i))}>
                    Sacar
                  </button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="t-fotos">
        <h2 id="t-fotos" className="text-2xl">
          Fotos de las fichas
        </h2>
        <p className="mt-1 text-sm text-gris">
          Toca una foto para sumarla o sacarla. {lista.length >= max ? `Ya hay ${max}: saca una para sumar otra.` : ''}
          {ocultas > 0 && ` No aparecen las fichas ocultas (${ocultas}).`}
        </p>
        <div className="mt-6 space-y-10">
          {fichas.map((f) => (
            <div key={f.slug}>
              <h3 className="font-medium">
                {f.titulo} <span className="font-normal text-gris">{f.cliente}</span>
              </h3>
              <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
                {f.fotos.map((foto, i) => {
                  const dentro = elegidas.has(clave(f.slug, foto.id));
                  const pos = lista.findIndex((p) => p.slug === f.slug && p.foto === foto.id);
                  return (
                    <li key={foto.id}>
                      <button
                        type="button"
                        aria-pressed={dentro}
                        aria-label={`${dentro ? 'Sacar de' : 'Sumar a'} la portada: ${f.titulo}, foto ${i + 1}`}
                        disabled={ocupado || (!dentro && lista.length >= max)}
                        onClick={() => alternar(f, foto.id, foto.src)}
                        className={`relative block aspect-[4/5] w-full overflow-hidden bg-niebla outline-offset-2 disabled:cursor-not-allowed ${
                          dentro ? 'ring-[3px] ring-azul' : 'opacity-90 hover:opacity-100'
                        } ${!dentro && lista.length >= max ? 'opacity-40' : ''}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={foto.src} alt="" loading="lazy" className="h-full w-full object-cover" />
                        {dentro && <span className="etiqueta-foto absolute left-1.5 top-1.5 bg-azul">{pos + 1}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {fichas.length === 0 && <p className="text-gris">Todavía no hay fichas con fotos.</p>}
        </div>
      </section>
    </div>
  );
}
