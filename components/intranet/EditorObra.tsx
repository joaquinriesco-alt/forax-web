'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { fotoSrc } from '@/lib/rutas';
import type { Foto } from '@/lib/tipos';
import { accion, subir } from './api';
import { Aviso, BotonConfirmar } from './ui';

type Props = {
  slug: string;
  titulo: string;
  tipo: string;
  tipos: readonly string[];
  ubicacion: string;
  alcance: string[];
  visible: boolean;
  fotos: Foto[];
  enInicio: string[]; // ids de las fotos de esta ficha que rotan en la portada del inicio
  portadaLlena: boolean;
  registro: { cliente: string; anios: string; m2: string; plazo: string };
  filas: { n: number; texto: string }[]; // obras del registro en esta ficha
  candidatas: { n: number; texto: string }[]; // otras obras del mismo cliente, sin ficha
};

export function EditorObra(p: Props) {
  const router = useRouter();
  const [, refrescar] = useTransition();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progreso, setProgreso] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function hacer(cuerpo: Record<string, unknown>) {
    setOcupado(true);
    setError(null);
    setGuardado(null);
    const r = await accion(cuerpo);
    if (r.error) setError(r.error);
    refrescar(() => router.refresh());
    setOcupado(false);
    return !r.error;
  }

  async function subirFotos(lista: FileList | null) {
    if (!lista?.length) return;
    const archivos = [...lista];
    setOcupado(true);
    setError(null);
    const fallas: string[] = [];
    for (let i = 0; i < archivos.length; i++) {
      setProgreso(`Subiendo ${i + 1} de ${archivos.length}…`);
      const r = await subir({ tipo: 'foto', slug: p.slug, archivo: archivos[i] });
      if (r.error) fallas.push(r.error);
      refrescar(() => router.refresh());
    }
    const ok = archivos.length - fallas.length;
    setProgreso(ok ? (ok === 1 ? '1 foto subida.' : `${ok} fotos subidas.`) : null);
    if (fallas.length) setError(fallas.join(' '));
    if (input.current) input.current.value = '';
    setOcupado(false);
  }

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const ok = await hacer({
      accion: 'editarObra',
      slug: p.slug,
      titulo: String(d.get('titulo') ?? ''),
      tipo: String(d.get('tipo') ?? ''),
      ubicacion: String(d.get('ubicacion') ?? ''),
      alcance: String(d.get('alcance') ?? '').split('\n'),
      visible: d.get('visible') === 'on',
    });
    if (ok) setGuardado('Cambios guardados.');
  }

  async function borrarObra() {
    if (await hacer({ accion: 'borrarObra', slug: p.slug })) router.push('/intranet/web/fichas/');
  }

  const seVe = p.visible && p.fotos.length > 0;

  return (
    <div className="space-y-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl">{p.titulo}</h1>
          <p className="mt-2 text-gris">
            {p.registro.cliente}. {seVe ? 'Se ve en la web.' : p.visible ? 'No se ve en la web hasta que tenga una foto.' : 'Oculta: no se ve en la web.'}
          </p>
        </div>
        {seVe && (
          <a href={`/obras/${p.slug}/`} target="_blank" rel="noreferrer" className="btn-secundario">
            Ver en la web
          </a>
        )}
      </div>

      <section aria-labelledby="t-fotos">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="t-fotos" className="text-2xl">Fotos</h2>
            <p className="mt-1 text-sm text-gris">La primera es la portada de la ficha: la que sale en su tarjeta. Desde aquí también eliges cuáles rotan en el inicio.</p>
          </div>
          <label className={`boton cursor-pointer ${ocupado ? 'pointer-events-none opacity-60' : ''}`}>
            Subir fotos
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => subirFotos(e.target.files)}
            />
          </label>
        </div>
        <div className="mt-4 space-y-2">
          <Aviso texto={progreso} tipo="ok" />
          <Aviso texto={error} />
        </div>

        {p.fotos.length === 0 ? (
          <p className="mt-6 border border-dashed border-linea p-10 text-center text-gris">Esta obra todavía no tiene fotos.</p>
        ) : (
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {p.fotos.map((f, i) => (
              <li key={f.id} className="border border-linea">
                <div className="relative aspect-[4/5] bg-niebla">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fotoSrc(p.slug, f, 480)} alt={`Foto ${i + 1}`} className="h-full w-full object-cover" />
                  <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
                    {i === 0 && <span className="etiqueta-foto">Portada de la ficha</span>}
                    {p.enInicio.includes(f.id) && <span className="etiqueta-foto">En la portada del inicio</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 p-2">
                  {i > 0 && (
                    <button type="button" className="btn-secundario" title="Dejarla como portada de la ficha" disabled={ocupado} onClick={() => hacer({ accion: 'foto', slug: p.slug, id: f.id, que: 'portada' })}>
                      Primera
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secundario"
                    disabled={ocupado || (!p.enInicio.includes(f.id) && p.portadaLlena)}
                    title={!p.enInicio.includes(f.id) && p.portadaLlena ? 'La portada ya tiene 10 fotos' : undefined}
                    onClick={() => hacer({ accion: 'foto', slug: p.slug, id: f.id, que: 'inicio' })}
                  >
                    {p.enInicio.includes(f.id) ? 'Sacar del inicio' : 'Al inicio'}
                  </button>
                  <button type="button" className="btn-icono" aria-label="Mover antes" disabled={ocupado || i === 0} onClick={() => hacer({ accion: 'foto', slug: p.slug, id: f.id, que: 'izq' })}>
                    ←
                  </button>
                  <button type="button" className="btn-icono" aria-label="Mover después" disabled={ocupado || i === p.fotos.length - 1} onClick={() => hacer({ accion: 'foto', slug: p.slug, id: f.id, que: 'der' })}>
                    →
                  </button>
                  <BotonConfirmar texto="Borrar" confirmar="¿Borrar foto?" disabled={ocupado} onConfirmar={() => hacer({ accion: 'foto', slug: p.slug, id: f.id, que: 'borrar' })} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="t-datos" className="grid gap-10 md:grid-cols-12">
        <form
          key={`${p.titulo}|${p.tipo}|${p.ubicacion}|${p.alcance.join('|')}|${p.visible}`}
          onSubmit={guardar}
          className="space-y-5 md:col-span-7"
        >
          <h2 id="t-datos" className="text-2xl">Textos</h2>
          <label className="block">
            <span className="text-sm text-gris">Título</span>
            <input name="titulo" defaultValue={p.titulo} required maxLength={120} className="campo mt-1" />
          </label>
          <label className="block">
            <span className="text-sm text-gris">Tipo de obra (define en qué servicio aparece)</span>
            <select name="tipo" defaultValue={p.tipo} className="campo mt-1">
              {p.tipos.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-gris">Ubicación</span>
            <input name="ubicacion" defaultValue={p.ubicacion} maxLength={120} className="campo mt-1" />
          </label>
          <label className="block">
            <span className="text-sm text-gris">Alcance, uno por línea</span>
            <textarea name="alcance" defaultValue={p.alcance.join('\n')} rows={5} className="campo mt-1" />
          </label>
          <label className="flex items-center gap-3">
            <input name="visible" type="checkbox" defaultChecked={p.visible} className="h-5 w-5 accent-[#2563EB]" />
            <span>Mostrar en la web</span>
          </label>
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" className="boton" disabled={ocupado}>
              Guardar cambios
            </button>
            <Aviso texto={guardado} tipo="ok" />
          </div>
        </form>

        <div className="md:col-span-5">
          <h2 className="text-2xl">Del registro</h2>
          <p className="mt-1 text-sm text-gris">Año, m² y plazo salen del registro. Para corregirlos, abre la obra en el registro.</p>
          <dl className="mt-5 space-y-3 border-t border-tinta pt-4 text-[0.9375rem]">
            <div className="flex justify-between gap-4">
              <dt className="text-gris">Año</dt>
              <dd>{p.registro.anios}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-gris">Superficie</dt>
              <dd>{p.registro.m2} m²</dd>
            </div>
            {p.registro.plazo && (
              <div className="flex justify-between gap-4">
                <dt className="text-gris">Plazo</dt>
                <dd>{p.registro.plazo}</dd>
              </div>
            )}
          </dl>
          <h3 className="mt-8 text-sm text-gris">{p.filas.length === 1 ? 'Obra del registro en esta ficha' : 'Obras del registro en esta ficha'}</h3>
          <ul className="mt-2 border-t border-linea">
            {p.filas.map((f) => (
              <li key={f.n} className="flex items-start justify-between gap-3 border-b border-linea py-2.5 text-[0.9375rem]">
                <Link href={`/intranet/web/registro/${f.n}/`} className="hover:text-azul hover:underline">
                  {f.texto}
                </Link>
                {p.filas.length > 1 && (
                  <button
                    type="button"
                    className="btn-secundario shrink-0"
                    aria-label={`Sacar de la ficha: ${f.texto}`}
                    disabled={ocupado}
                    onClick={() => hacer({ accion: 'desligarFila', slug: p.slug, n: f.n })}
                  >
                    Sacar
                  </button>
                )}
              </li>
            ))}
          </ul>
          {p.candidatas.length > 0 && (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(new FormData(e.currentTarget).get('n'));
                if (n) hacer({ accion: 'ligarFila', slug: p.slug, n });
              }}
            >
              <label className="sr-only" htmlFor="sumar-fila">
                Sumar otra obra del mismo cliente
              </label>
              <select id="sumar-fila" name="n" className="campo" defaultValue="">
                <option value="" disabled>
                  Sumar otra etapa del mismo cliente
                </option>
                {p.candidatas.map((c) => (
                  <option key={c.n} value={c.n}>
                    {c.texto}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-secundario shrink-0" disabled={ocupado}>
                Sumar
              </button>
            </form>
          )}
        </div>
      </section>

      <section className="border-t border-linea pt-8">
        <h2 className="text-lg">Borrar esta ficha</h2>
        <p className="mt-1 text-sm text-gris">Se borran sus fotos y su página. La obra sigue en el registro y puedes volver a crearle ficha.</p>
        <div className="mt-4">
          <BotonConfirmar texto="Borrar ficha" confirmar="Sí, borrar ficha y fotos" disabled={ocupado} onConfirmar={borrarObra} />
        </div>
      </section>

      <Link href="/intranet/web/fichas/" className="enlace inline-block">
        Volver a las fichas
      </Link>
    </div>
  );
}
