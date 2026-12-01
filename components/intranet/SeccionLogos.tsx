'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { logoSrc } from '@/lib/rutas';
import type { Logo } from '@/lib/tipos';
import { accion, subir } from './api';
import { Aviso, BotonConfirmar } from './ui';

export function SeccionLogos({ logos, clientes }: { logos: Logo[]; clientes: string[] }) {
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
      <h1 id="t-logos" className="text-3xl md:text-4xl">Logos de clientes</h1>
      <p className="mt-2 text-gris">
        {visibles} se ven en la cinta del inicio, en este orden. Se convierten solos a gris.
      </p>
      <div className="mt-4">
        <Aviso texto={error} />
      </div>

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
