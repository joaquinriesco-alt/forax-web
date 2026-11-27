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
  ubicacion: string;
  alcance: string[];
  visible: boolean;
  fotos: Foto[];
  enInicio: string | null; // id de la foto usada en la portada del inicio, si es de esta obra
  registro: { cliente: string; anios: string; m2: string; plazo: string; etapas: string[] };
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
      ubicacion: String(d.get('ubicacion') ?? ''),
      alcance: String(d.get('alcance') ?? '').split('\n'),
      visible: d.get('visible') === 'on',
    });
    if (ok) setGuardado('Cambios guardados.');
  }

  async function borrarObra() {
    if (await hacer({ accion: 'borrarObra', slug: p.slug })) router.push('/intranet/');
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
            <p className="mt-1 text-sm text-gris">La primera es la portada de la obra: la que sale en su tarjeta.</p>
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
                    {i === 0 && <span className="etiqueta-foto">Portada de la obra</span>}
                    {p.enInicio === f.id && <span className="etiqueta-foto">En el inicio</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 p-2">
                  {i > 0 && (
                    <button type="button" className="btn-secundario" disabled={ocupado} onClick={() => hacer({ accion: 'foto', slug: p.slug, id: f.id, que: 'portada' })}>
                      Portada
                    </button>
                  )}
                  {p.enInicio !== f.id && (
                    <button type="button" className="btn-secundario" disabled={ocupado} onClick={() => hacer({ accion: 'foto', slug: p.slug, id: f.id, que: 'inicio' })}>
                      Usar en el inicio
                    </button>
                  )}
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
          key={`${p.titulo}|${p.ubicacion}|${p.alcance.join("|")}|${p.visible}`}
          onSubmit={guardar}
          className="space-y-5 md:col-span-7"
        >
          <h2 id="t-datos" className="text-2xl">Textos</h2>
          <label className="block">
            <span className="text-sm text-gris">Título</span>
            <input name="titulo" defaultValue={p.titulo} required maxLength={120} className="campo mt-1" />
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
          <p className="mt-1 text-sm text-gris">Estos datos salen del registro de obras y no se editan acá.</p>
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
            <div>
              <dt className="text-gris">Trabajo</dt>
              {p.registro.etapas.map((e) => (
                <dd key={e} className="mt-1">
                  {e}
                </dd>
              ))}
            </div>
          </dl>
        </div>
      </section>

      <section className="border-t border-linea pt-8">
        <h2 className="text-lg">Borrar la página de esta obra</h2>
        <p className="mt-1 text-sm text-gris">Se borran sus fotos. La obra sigue en el registro y puedes volver a crearla.</p>
        <div className="mt-4">
          <BotonConfirmar texto="Borrar página" confirmar="Sí, borrar página y fotos" disabled={ocupado} onConfirmar={borrarObra} />
        </div>
      </section>

      <Link href="/intranet/" className="enlace inline-block">
        Volver a la intranet
      </Link>
    </div>
  );
}
