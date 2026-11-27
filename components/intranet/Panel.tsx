'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { logoSrc } from '@/lib/rutas';
import type { Logo } from '@/lib/tipos';
import { accion, subir } from './api';
import { Aviso, BotonConfirmar } from './ui';

export type ObraPanel = {
  slug: string;
  titulo: string;
  cliente: string;
  anio: number;
  nFotos: number;
  visible: boolean;
  miniatura: string | null;
};

type Props = {
  obras: ObraPanel[];
  logos: Logo[];
  portada: { src: string; titulo: string; slug: string } | null;
  clientes: string[];
};

export function Panel({ obras, logos, portada, clientes }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [, refrescar] = useTransition();

  async function hacer(cuerpo: Record<string, unknown>) {
    setOcupado(true);
    setError(null);
    const r = await accion(cuerpo);
    if (r.error) setError(r.error);
    refrescar(() => router.refresh());
    setOcupado(false);
  }

  const enWeb = obras.filter((o) => o.visible && o.nFotos > 0).length;

  return (
    <div className="space-y-16">
      <Aviso texto={error} />

      <section aria-labelledby="t-portada">
        <h2 id="t-portada" className="text-2xl">Portada del inicio</h2>
        {portada ? (
          <div className="mt-5 flex items-center gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={portada.src} alt="" className="h-28 w-24 shrink-0 object-cover" />
            <p className="text-gris">
              Foto de{' '}
              <Link href={`/intranet/obras/${portada.slug}/`} className="enlace text-tinta">
                {portada.titulo}
              </Link>
              . Para cambiarla, entra a cualquier obra y toca <strong className="font-medium text-tinta">Usar en el inicio</strong> en la foto que quieras.
            </p>
          </div>
        ) : (
          <p className="mt-5 text-gris">Todavía no hay fotos. Sube fotos a una obra para elegir la portada.</p>
        )}
      </section>

      <section aria-labelledby="t-obras">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="t-obras" className="text-2xl">Obras con página</h2>
            <p className="mt-1 text-sm text-gris">
              {enWeb} se ven en la web. Las 6 primeras salen en el inicio.
            </p>
          </div>
          <Link href="/intranet/obras/nueva/" className="boton">
            Agregar obra
          </Link>
        </div>
        <ul className="mt-6 border-t border-tinta">
          {obras.map((o, i) => (
            <li key={o.slug} className="flex items-center gap-4 border-b border-linea py-3">
              {o.miniatura ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={o.miniatura} alt="" className="h-16 w-14 shrink-0 object-cover" />
              ) : (
                <span className="flex h-16 w-14 shrink-0 items-center justify-center bg-niebla text-xs text-gris">Sin foto</span>
              )}
              <div className="min-w-0 flex-1">
                <Link href={`/intranet/obras/${o.slug}/`} className="font-medium hover:text-azul">
                  {o.titulo}
                </Link>
                <p className="truncate text-sm text-gris">
                  {o.cliente}, {o.anio}. {o.nFotos === 1 ? '1 foto' : `${o.nFotos} fotos`}
                  {!o.visible && <span className="ml-2 text-[#B42318]">Oculta</span>}
                  {o.visible && o.nFotos === 0 && <span className="ml-2 text-[#B42318]">No se ve hasta tener fotos</span>}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button type="button" className="btn-icono" aria-label={`Subir ${o.titulo}`} disabled={ocupado || i === 0} onClick={() => hacer({ accion: 'moverObra', slug: o.slug, paso: -1 })}>
                  ↑
                </button>
                <button type="button" className="btn-icono" aria-label={`Bajar ${o.titulo}`} disabled={ocupado || i === obras.length - 1} onClick={() => hacer({ accion: 'moverObra', slug: o.slug, paso: 1 })}>
                  ↓
                </button>
              </div>
              <Link href={`/intranet/obras/${o.slug}/`} className="btn-secundario hidden sm:inline-flex">
                Editar
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <SeccionLogos logos={logos} clientes={clientes} ocupado={ocupado} hacer={hacer} />
    </div>
  );
}

function SeccionLogos({
  logos,
  clientes,
  ocupado,
  hacer,
}: {
  logos: Logo[];
  clientes: string[];
  ocupado: boolean;
  hacer: (c: Record<string, unknown>) => Promise<void>;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [mensaje, setMensaje] = useState<{ texto: string; tipo: 'error' | 'ok' } | null>(null);

  async function subirLogo(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const archivo = datos.get('archivo');
    if (!(archivo instanceof File) || !archivo.size) {
      setMensaje({ texto: 'Elige la imagen del logo.', tipo: 'error' });
      return;
    }
    setSubiendo(true);
    setMensaje(null);
    const r = await subir({
      tipo: 'logo',
      nombre: String(datos.get('nombre') ?? ''),
      cliente: String(datos.get('cliente') ?? ''),
      archivo,
    });
    setSubiendo(false);
    if (r.error) {
      setMensaje({ texto: r.error, tipo: 'error' });
      return;
    }
    form.current?.reset();
    setMensaje({ texto: 'Logo subido. Quedó primero en la fila.', tipo: 'ok' });
    router.refresh();
  }

  const visibles = logos.filter((l) => l.visible).length;

  return (
    <section aria-labelledby="t-logos">
      <h2 id="t-logos" className="text-2xl">Logos de clientes</h2>
      <p className="mt-1 text-sm text-gris">
        {visibles} se ven en la cinta del inicio, en este orden. Se convierten solos a gris.
      </p>

      <form ref={form} onSubmit={subirLogo} className="mt-6 grid gap-4 border border-linea p-5 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end">
        <label className="block">
          <span className="text-sm text-gris">Empresa</span>
          <input name="nombre" required maxLength={60} className="campo mt-1" placeholder="Ej: Entel" />
        </label>
        <label className="block">
          <span className="text-sm text-gris">Cliente en el registro (opcional)</span>
          <select name="cliente" className="campo mt-1" defaultValue="">
            <option value="">Ninguno</option>
            {clientes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm text-gris">Imagen (PNG sin fondo es lo mejor)</span>
          <input name="archivo" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="campo-archivo mt-1" />
        </label>
        <button type="submit" className="boton" disabled={subiendo}>
          {subiendo ? 'Subiendo…' : 'Subir logo'}
        </button>
        <div className="md:col-span-4">
          <Aviso texto={mensaje?.texto ?? null} tipo={mensaje?.tipo} />
        </div>
      </form>

      <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {logos.map((l, i) => (
          <li key={l.slug} className={`border border-linea p-4 ${l.visible ? '' : 'bg-niebla'}`}>
            <div className={`flex h-16 items-center justify-center ${l.visible ? '' : 'opacity-40'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoSrc(l)} width={l.w} height={l.h} alt={l.nombre} />
            </div>
            <p className="mt-3 truncate text-sm font-medium">{l.nombre}</p>
            <p className="truncate text-xs text-gris">{l.visible ? (l.cliente ?? 'Sin cliente del registro') : 'Oculto'}</p>
            <div className="mt-3 flex flex-wrap gap-1">
              <button type="button" className="btn-icono" aria-label={`Mover ${l.nombre} antes`} disabled={ocupado || i === 0} onClick={() => hacer({ accion: 'logo', slug: l.slug, que: 'izq' })}>
                ←
              </button>
              <button type="button" className="btn-icono" aria-label={`Mover ${l.nombre} después`} disabled={ocupado || i === logos.length - 1} onClick={() => hacer({ accion: 'logo', slug: l.slug, que: 'der' })}>
                →
              </button>
              <button type="button" className="btn-secundario" disabled={ocupado} onClick={() => hacer({ accion: 'logo', slug: l.slug, que: l.visible ? 'ocultar' : 'mostrar' })}>
                {l.visible ? 'Ocultar' : 'Mostrar'}
              </button>
              <BotonConfirmar texto="Borrar" confirmar="¿Borrar?" disabled={ocupado} onConfirmar={() => hacer({ accion: 'logo', slug: l.slug, que: 'borrar' })} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
