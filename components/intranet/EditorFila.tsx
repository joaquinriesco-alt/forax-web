'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { accion } from './api';
import { Aviso, BotonConfirmar } from './ui';

export type DatosFila = {
  n: number;
  cliente: string;
  rubro: string;
  tipo: string;
  trabajo: string;
  anio: number;
  mes: number;
  m2: number | null;
  comuna: string;
  plazoDias: number | null;
};

type Props = {
  fila: DatosFila | null; // null = obra nueva
  rubros: readonly string[];
  tipos: readonly string[];
  clientes: { nombre: string; rubro: string }[];
  comunas: string[];
  ficha: { slug: string; titulo: string; nFotos: number; miniatura: string | null; otras: number } | null;
};

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

export function EditorFila({ fila, rubros, tipos, clientes, comunas, ficha }: Props) {
  const router = useRouter();
  const [, refrescar] = useTransition();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [rubro, setRubro] = useState(fila?.rubro ?? '');
  const nueva = !fila;

  function alCambiarCliente(nombre: string) {
    const c = clientes.find((x) => x.nombre.toLowerCase() === nombre.trim().toLowerCase());
    if (c) setRubro(c.rubro);
  }

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const campos = {
      cliente: String(d.get('cliente') ?? ''),
      rubro,
      tipo: String(d.get('tipo') ?? ''),
      trabajo: String(d.get('trabajo') ?? ''),
      anio: String(d.get('anio') ?? ''),
      mes: String(d.get('mes') ?? ''),
      m2: String(d.get('m2') ?? ''),
      comuna: String(d.get('comuna') ?? ''),
      plazoDias: String(d.get('plazoDias') ?? ''),
    };
    setOcupado(true);
    setError(null);
    setOk(null);
    const r = await accion(nueva ? { accion: 'crearFila', ...campos } : { accion: 'editarFila', n: fila.n, ...campos });
    setOcupado(false);
    if (r.error) {
      setError(r.error);
      return;
    }
    if (nueva && r.n) {
      router.push(`/intranet/web/registro/${r.n}/?nueva=1`);
      return;
    }
    setOk('Cambios guardados. Ya se ven en la web y en el PDF.');
    refrescar(() => router.refresh());
  }

  async function crearFicha() {
    if (!fila) return;
    setOcupado(true);
    setError(null);
    const r = await accion({ accion: 'crearObra', n: fila.n });
    if (r.error || !r.slug) {
      setError(r.error ?? 'No se pudo crear la ficha.');
      setOcupado(false);
      return;
    }
    router.push(`/intranet/web/fichas/${r.slug}/`);
  }

  async function borrar() {
    if (!fila) return;
    setOcupado(true);
    setError(null);
    const r = await accion({ accion: 'borrarFila', n: fila.n });
    if (r.error) {
      setError(r.error);
      setOcupado(false);
      return;
    }
    router.push('/intranet/web/registro/');
    refrescar(() => router.refresh());
  }

  return (
    <div className="grid gap-12 md:grid-cols-12">
      <form onSubmit={guardar} className="space-y-5 md:col-span-7">
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="text-sm text-gris">Cliente</span>
            <input
              name="cliente"
              defaultValue={fila?.cliente}
              required
              maxLength={80}
              list="lista-clientes"
              onChange={(e) => alCambiarCliente(e.target.value)}
              className="campo mt-1"
              placeholder="Escribe o elige uno que ya existe"
            />
            <datalist id="lista-clientes">
              {clientes.map((c) => (
                <option key={c.nombre} value={c.nombre} />
              ))}
            </datalist>
          </label>
          <label className="block">
            <span className="text-sm text-gris">Rubro del cliente</span>
            <select name="rubro" value={rubro} onChange={(e) => setRubro(e.target.value)} required className="campo mt-1">
              <option value="" disabled>
                Elige
              </option>
              {rubros.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-gris">Tipo de obra</span>
            <select name="tipo" defaultValue={fila?.tipo ?? ''} required className="campo mt-1">
              <option value="" disabled>
                Elige
              </option>
              {tipos.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="text-sm text-gris">Obra</span>
            <input name="trabajo" defaultValue={fila?.trabajo} required maxLength={160} className="campo mt-1" placeholder="Ej: Habilitación Oficinas Piso 12, Torre Titanium" />
          </label>
          <label className="block">
            <span className="text-sm text-gris">Año de entrega</span>
            <input name="anio" type="number" inputMode="numeric" min={1980} max={2100} defaultValue={fila?.anio ?? new Date().getFullYear()} required className="campo mt-1" />
          </label>
          <label className="block">
            <span className="text-sm text-gris">Mes</span>
            <select name="mes" defaultValue={fila?.mes ?? new Date().getMonth() + 1} className="campo mt-1">
              {MESES.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-gris">Superficie en m²</span>
            <input name="m2" type="number" inputMode="numeric" min={1} defaultValue={fila?.m2 ?? ''} className="campo mt-1" />
          </label>
          <label className="block">
            <span className="text-sm text-gris">Plazo en obra, en días</span>
            <input name="plazoDias" type="number" inputMode="numeric" min={1} defaultValue={fila?.plazoDias ?? ''} className="campo mt-1" />
          </label>
          <label className="block sm:col-span-2">
            <span className="text-sm text-gris">Comuna</span>
            <input name="comuna" defaultValue={fila?.comuna} required maxLength={60} list="lista-comunas" className="campo mt-1" />
            <datalist id="lista-comunas">
              {comunas.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </label>
        </div>

        <div className="space-y-3">
          <Aviso texto={error} />
          <Aviso texto={ok} tipo="ok" />
        </div>
        <button type="submit" className="boton" disabled={ocupado}>
          {ocupado ? 'Guardando…' : nueva ? 'Agregar al registro' : 'Guardar cambios'}
        </button>
      </form>

      {fila && (
        <aside className="space-y-10 md:col-span-5">
          <section aria-labelledby="t-ficha">
            <h2 id="t-ficha" className="text-2xl">
              Fotos
            </h2>
            {ficha ? (
              <div className="mt-4 flex items-center gap-4 border-t border-tinta pt-4">
                {ficha.miniatura ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ficha.miniatura} alt="" className="h-20 w-16 shrink-0 object-cover" />
                ) : (
                  <span className="flex h-20 w-16 shrink-0 items-center justify-center bg-niebla text-xs text-gris">Sin foto</span>
                )}
                <div>
                  <p className="font-medium">{ficha.titulo}</p>
                  <p className="text-sm text-gris">
                    {ficha.nFotos === 1 ? '1 foto' : `${ficha.nFotos} fotos`}
                    {ficha.otras > 0 && `. La ficha incluye ${ficha.otras === 1 ? 'otra obra' : `${ficha.otras} obras más`} del registro.`}
                  </p>
                  <Link href={`/intranet/web/fichas/${ficha.slug}/`} className="btn-secundario mt-3">
                    Abrir ficha y fotos
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-4 border-t border-tinta pt-4">
                <p className="text-gris">Esta obra no tiene fotos. Si las tienes, crea su ficha: es la carpeta de fotos y la página de la obra en la web.</p>
                <button type="button" className="boton mt-4" disabled={ocupado} onClick={crearFicha}>
                  Crear ficha y subir fotos
                </button>
              </div>
            )}
          </section>

          <section className="border-t border-linea pt-6">
            <h2 className="text-lg">Sacar del registro</h2>
            {ficha ? (
              <p className="mt-1 text-sm text-gris">No se puede mientras tenga ficha. Borra la ficha primero o sácala de ella.</p>
            ) : (
              <>
                <p className="mt-1 text-sm text-gris">Deja de contar en la web, en las cifras y en el PDF.</p>
                <div className="mt-3">
                  <BotonConfirmar texto="Sacar del registro" confirmar="Sí, sacarla" disabled={ocupado} onConfirmar={borrar} />
                </div>
              </>
            )}
          </section>
        </aside>
      )}
    </div>
  );
}
