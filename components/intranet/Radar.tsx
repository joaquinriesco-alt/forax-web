'use client';

// Radar comercial: novedades arriba, acciones abajo. Todo se edita en la misma página y se
// guarda solo (al dejar de escribir o al salir del campo), como en Notion.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  FITS,
  RADARES,
  TIPOS_ACCION,
  type Accion,
  type CamposAccion,
  type CamposNovedad,
  type DatosRadar,
  type Fit,
  type Novedad,
  type RadarId,
  type TipoAccion,
} from '@/lib/radar-tipos';
import { radar as pedir } from './api';
import { Aviso, BotonConfirmar } from './ui';

const NOMBRE_RADAR = Object.fromEntries(RADARES.map((r) => [r.id, r.nombre])) as Record<RadarId, string>;

const COLOR_RADAR: Record<RadarId, string> = {
  expansion: 'bg-[#E8F0FE] text-[#1E3A8A]',
  brokers: 'bg-[#F1E9FE] text-[#5B21B6]',
  permisos: 'bg-[#FEF3C7] text-[#92400E]',
  arquitectos: 'bg-[#E3F6EC] text-[#065F46]',
};
const COLOR_FIT: Record<Fit, string> = {
  alto: 'bg-[#E3F6EC] text-[#065F46]',
  medio: 'bg-[#FEF3C7] text-[#92400E]',
  bajo: 'bg-niebla text-gris',
};
const COLOR_TIPO: Record<TipoAccion, string> = {
  Llamar: 'bg-[#E3F6EC] text-[#065F46]',
  Escribir: 'bg-[#E8F0FE] text-[#1E3A8A]',
  Contactar: 'bg-[#F1E9FE] text-[#5B21B6]',
  Reunión: 'bg-[#FDEBDD] text-[#9A3412]',
  Buscar: 'bg-[#FEF3C7] text-[#92400E]',
  Revisar: 'bg-niebla text-gris',
};

type FiltroRadar = 'todas' | RadarId;
type Vista = 'activas' | 'nuevas' | 'descartadas';

export function Radar({ inicial, hoy }: { inicial: DatosRadar; hoy: string }) {
  const [datos, setDatos] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [foco, setFoco] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroRadar>('todas');
  const [vista, setVista] = useState<Vista>('activas');
  // Mientras hay pedidos en vuelo se muestra el cambio al tiro; al terminar todos, la página
  // se queda con la versión más nueva que devolvió el servidor.
  const enVuelo = useRef(0);
  const mejor = useRef(inicial);

  async function enviar(cuerpo: Record<string, unknown>, optimista?: (d: DatosRadar) => DatosRadar) {
    if (optimista) setDatos(optimista);
    enVuelo.current += 1;
    setGuardando(true);
    const r = await pedir(cuerpo);
    if (r.radar && r.radar.rev > mejor.current.rev) mejor.current = r.radar;
    setError(r.error ?? null);
    enVuelo.current -= 1;
    if (enVuelo.current === 0) {
      setDatos(mejor.current);
      setGuardando(false);
    }
    return r;
  }

  const editarNovedad = (id: string, campos: CamposNovedad) =>
    enviar({ op: 'editarNovedad', id, campos }, (d) => ({
      ...d,
      novedades: d.novedades.map((n) => (n.id === id ? { ...n, ...campos } : n)),
    }));

  const editarAccion = (id: string, campos: CamposAccion) =>
    enviar({ op: 'editarAccion', id, campos }, (d) => ({
      ...d,
      acciones: d.acciones.map((a) =>
        a.id === id
          ? { ...a, ...campos, ...(campos.hecha !== undefined ? { hechaEn: campos.hecha ? new Date().toISOString() : null } : {}) }
          : a,
      ),
    }));

  async function nuevaNovedad() {
    const campos: CamposNovedad = filtro === 'todas' ? {} : { radar: filtro };
    if (vista === 'descartadas') setVista('activas');
    const r = await enviar({ op: 'crearNovedad', campos });
    if (r.id) setFoco(`titulo-${r.id}`);
  }

  async function pegarNoticia(texto: string) {
    setFiltro('todas');
    setVista('activas');
    const r = await enviar({ op: 'pegarNoticia', texto });
    if (r.id) setFoco(`titulo-${r.id}`);
    return r;
  }

  async function nuevaAccion(campos: CamposAccion) {
    const r = await enviar({ op: 'crearAccion', campos });
    if (r.id) setFoco(`accion-${r.id}`);
    return r;
  }

  function irANovedad(n: Novedad) {
    setFiltro('todas');
    setVista(n.estado === 'descartada' ? 'descartadas' : 'activas');
    setTimeout(() => document.getElementById(`n-${n.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }

  // ---------------------------------------------------------------- derivados
  const nuevas = datos.novedades.filter((n) => n.estado === 'nueva').length;
  const pendientes = datos.acciones
    .filter((a) => !a.hecha)
    .sort((a, b) => (a.vence || '9999').localeCompare(b.vence || '9999') || a.creada.localeCompare(b.creada));
  const hechas = datos.acciones.filter((a) => a.hecha).sort((a, b) => (b.hechaEn ?? '').localeCompare(a.hechaEn ?? ''));
  const vencidas = pendientes.filter((a) => a.vence && a.vence < hoy).length;
  const enVista = (n: Novedad) =>
    vista === 'activas' ? n.estado !== 'descartada' : vista === 'nuevas' ? n.estado === 'nueva' : n.estado === 'descartada';
  const visibles = datos.novedades.filter((n) => (filtro === 'todas' || n.radar === filtro) && enVista(n));
  const porRadar = (id: FiltroRadar) => datos.novedades.filter((n) => (id === 'todas' || n.radar === id) && enVista(n)).length;
  const accionesDe = (id: string) => datos.acciones.filter((a) => a.novedad === id);
  const novedadPorId = new Map(datos.novedades.map((n) => [n.id, n]));

  const enfocado = (clave: string) => (foco === clave ? () => setFoco(null) : undefined);

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl">Radar comercial</h1>
          <p className="mt-2 text-gris">
            {nuevas === 1 ? '1 novedad por revisar' : `${nuevas} novedades por revisar`} · {pendientes.length}{' '}
            {pendientes.length === 1 ? 'acción pendiente' : 'acciones pendientes'}
            {vencidas > 0 && <span className="text-[#B42318]"> · {vencidas === 1 ? '1 vencida' : `${vencidas} vencidas`}</span>}
          </p>
        </div>
        <p className="text-sm text-gris" role="status" aria-live="polite">
          {guardando ? 'Guardando…' : error ? 'No se guardó' : 'Guardado'}
        </p>
      </div>

      <div className="mt-4">
        <Aviso texto={error} />
      </div>

      {/* ---------------------------------------------------------- novedades */}
      <section aria-labelledby="t-novedades" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tinta pb-3">
          <h2 id="t-novedades" className="text-2xl">Novedades</h2>
          <button type="button" className="btn-secundario" onClick={nuevaNovedad}>
            + Nueva novedad
          </button>
        </div>

        <PegarNoticia pegar={pegarNoticia} />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar por radar">
            {(['todas', ...RADARES.map((r) => r.id)] as FiltroRadar[]).map((id) => (
              <button key={id} type="button" className="chip" aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
                {id === 'todas' ? 'Todas' : NOMBRE_RADAR[id]} <span className="opacity-60">{porRadar(id)}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-1" role="group" aria-label="Estado">
            {(
              [
                ['activas', 'Activas'],
                ['nuevas', 'Por revisar'],
                ['descartadas', 'Descartadas'],
              ] as [Vista, string][]
            ).map(([v, t]) => (
              <button key={v} type="button" className="chip" aria-pressed={vista === v} onClick={() => setVista(v)}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {visibles.length === 0 ? (
          <p className="py-8 text-gris">No hay novedades en esta vista.</p>
        ) : (
          <ul className="mt-2">
            {visibles.map((n) => (
              <ItemNovedad
                key={n.id}
                n={n}
                nAcciones={accionesDe(n.id).length}
                autoFoco={enfocado(`titulo-${n.id}`)}
                editar={(c) => editarNovedad(n.id, c)}
                borrar={() => enviar({ op: 'borrarNovedad', id: n.id }, (d) => ({ ...d, novedades: d.novedades.filter((x) => x.id !== n.id) }))}
                crearAccion={() =>
                  nuevaAccion({ tipo: 'Contactar', texto: n.empresa ? `Contactar a ${n.empresa}` : '', quien: n.empresa, novedad: n.id })
                }
              />
            ))}
          </ul>
        )}
      </section>

      {/* ---------------------------------------------------------- acciones */}
      <section aria-labelledby="t-acciones" id="acciones" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-tinta pb-3">
          <h2 id="t-acciones" className="text-2xl">Acciones</h2>
          <p className="text-sm text-gris">Ordenadas por fecha. Marca el cuadro cuando la hagas.</p>
        </div>

        <div className="hidden grid-cols-[1.5rem_6.5rem_1fr_12rem_10rem_4.5rem] gap-x-3 border-b border-linea py-2 text-xs text-gris md:grid">
          <span />
          <span>Tipo</span>
          <span className="px-1.5">Qué hacer</span>
          <span className="px-1.5">Con quién</span>
          <span className="px-1.5">Para cuándo</span>
          <span />
        </div>

        {pendientes.length === 0 && <p className="py-6 text-gris">Sin acciones pendientes.</p>}
        <ul>
          {pendientes.map((a) => (
            <FilaAccion
              key={a.id}
              a={a}
              hoy={hoy}
              novedad={a.novedad ? novedadPorId.get(a.novedad) : undefined}
              autoFoco={enfocado(`accion-${a.id}`)}
              editar={(c) => editarAccion(a.id, c)}
              borrar={() => enviar({ op: 'borrarAccion', id: a.id }, (d) => ({ ...d, acciones: d.acciones.filter((x) => x.id !== a.id) }))}
              irANovedad={irANovedad}
            />
          ))}
        </ul>

        <NuevaAccion crear={(tipo, texto) => nuevaAccion({ tipo, texto })} />

        {hechas.length > 0 && (
          <details className="mt-6">
            <summary className="cursor-pointer select-none py-2 text-sm text-gris hover:text-tinta">
              {hechas.length === 1 ? '1 acción hecha' : `${hechas.length} acciones hechas`}
            </summary>
            <ul className="mt-1">
              {hechas.map((a) => (
                <FilaAccion
                  key={a.id}
                  a={a}
                  hoy={hoy}
                  novedad={a.novedad ? novedadPorId.get(a.novedad) : undefined}
                  editar={(c) => editarAccion(a.id, c)}
                  borrar={() => enviar({ op: 'borrarAccion', id: a.id }, (d) => ({ ...d, acciones: d.acciones.filter((x) => x.id !== a.id) }))}
                  irANovedad={irANovedad}
                />
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ novedad

function ItemNovedad({
  n,
  nAcciones,
  autoFoco,
  editar,
  borrar,
  crearAccion,
}: {
  n: Novedad;
  nAcciones: number;
  autoFoco?: () => void;
  editar: (c: CamposNovedad) => void;
  borrar: () => void;
  crearAccion: () => void;
}) {
  return (
    <li id={`n-${n.id}`} className={`group scroll-mt-24 border-b border-linea py-5 ${n.estado === 'descartada' ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-center gap-2">
        {n.estado === 'nueva' && <span className="pildora bg-azul px-2 text-white">Nueva</span>}
        <Pildora
          etiqueta="Radar"
          valor={n.radar}
          opciones={RADARES.map((r) => [r.id, r.nombre] as [RadarId, string])}
          color={COLOR_RADAR[n.radar]}
          cambiar={(v) => editar({ radar: v })}
        />
        <Pildora
          etiqueta="Fit con Forax"
          valor={n.fit}
          opciones={FITS.map((f) => [f, `Fit ${f}`] as [Fit, string])}
          color={COLOR_FIT[n.fit]}
          cambiar={(v) => editar({ fit: v })}
        />
        <div className="w-28">
          <Campo valor={n.fecha} guardar={(v) => editar({ fecha: v })} placeholder="Fecha" etiqueta="Fecha de la señal" className="text-sm text-gris" />
        </div>
      </div>

      <div className="mt-2">
        <Campo
          valor={n.titulo}
          guardar={(v) => editar({ titulo: v })}
          placeholder="Sin título"
          etiqueta="Título"
          className="text-lg font-medium leading-snug"
          envolver
          autoFoco={autoFoco}
        />
      </div>

      <dl className="mt-1 grid gap-x-6 sm:grid-cols-2">
        <Prop etiqueta="Empresa">
          <Campo valor={n.empresa} guardar={(v) => editar({ empresa: v })} placeholder="Vacío" etiqueta="Empresa" />
        </Prop>
        <Prop etiqueta="Ticket">
          <Campo valor={n.monto} guardar={(v) => editar({ monto: v })} placeholder="Vacío" etiqueta="Ticket" />
        </Prop>
      </dl>

      <div className="mt-1">
        <Campo valor={n.detalle} guardar={(v) => editar({ detalle: v })} placeholder="Agrega un detalle…" etiqueta="Detalle" multilinea className="text-[0.9375rem] text-gris" />
      </div>

      <dl className="mt-1">
        <Prop etiqueta="Fuente">
          <div className="flex min-w-0 items-center gap-2">
            <div className="min-w-0 flex-1">
              <Campo valor={n.fuente} guardar={(v) => editar({ fuente: v })} placeholder="Pega el enlace" etiqueta="Fuente" className="truncate text-sm text-gris" />
            </div>
            {n.fuente && (
              <a href={n.fuente} target="_blank" rel="noreferrer" className="shrink-0 text-sm text-azul hover:underline">
                Abrir ↗
              </a>
            )}
          </div>
        </Prop>
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-2 md:opacity-0 md:transition-opacity md:focus-within:opacity-100 md:group-hover:opacity-100">
        <button type="button" className="btn-secundario" onClick={crearAccion}>
          + Acción
        </button>
        {n.estado !== 'descartada' && (
          <button type="button" className="btn-secundario" onClick={() => editar({ estado: n.estado === 'nueva' ? 'revisada' : 'nueva' })}>
            {n.estado === 'nueva' ? 'Marcar revisada' : 'Marcar nueva'}
          </button>
        )}
        <button type="button" className="btn-secundario" onClick={() => editar({ estado: n.estado === 'descartada' ? 'revisada' : 'descartada' })}>
          {n.estado === 'descartada' ? 'Recuperar' : 'Descartar'}
        </button>
        <BotonConfirmar texto="Borrar" confirmar="¿Borrar?" onConfirmar={borrar} className="btn-borrar" />
        {nAcciones > 0 && (
          <a href="#acciones" className="ml-auto text-sm text-gris hover:text-azul">
            {nAcciones === 1 ? '1 acción' : `${nAcciones} acciones`}
          </a>
        )}
      </div>
    </li>
  );
}

function Prop({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <dt className="w-16 shrink-0 text-sm text-gris">{etiqueta}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}

// ------------------------------------------------------------------ acción

function FilaAccion({
  a,
  hoy,
  novedad,
  autoFoco,
  editar,
  borrar,
  irANovedad,
}: {
  a: Accion;
  hoy: string;
  novedad?: Novedad;
  autoFoco?: () => void;
  editar: (c: CamposAccion) => void;
  borrar: () => void;
  irANovedad: (n: Novedad) => void;
}) {
  const vencida = !a.hecha && !!a.vence && a.vence < hoy;
  const esHoy = !a.hecha && a.vence === hoy;
  return (
    <li
      className="group grid grid-cols-[1.5rem_1fr] items-start gap-x-3 gap-y-0.5 border-b border-linea py-2 md:grid-cols-[1.5rem_6.5rem_1fr_12rem_10rem_4.5rem] md:items-center md:py-1.5"
      data-accion={a.id}
    >
      <input
        type="checkbox"
        checked={a.hecha}
        onChange={(e) => editar({ hecha: e.target.checked })}
        className="mt-2 h-4 w-4 cursor-pointer accent-azul md:mt-0"
        aria-label={a.hecha ? `Desmarcar: ${a.texto}` : `Marcar hecha: ${a.texto}`}
      />
      <div className="min-w-0 md:order-2">
        <Campo
          valor={a.texto}
          guardar={(v) => editar({ texto: v })}
          placeholder="Qué hay que hacer"
          etiqueta="Qué hacer"
          className={`leading-snug ${a.hecha ? 'text-gris line-through' : ''}`}
          envolver
          autoFoco={autoFoco}
        />
        {novedad && (
          <button
            type="button"
            onClick={() => irANovedad(novedad)}
            className="block max-w-full truncate px-1.5 text-left text-xs text-gris hover:text-azul"
          >
            ↳ {novedad.titulo || novedad.empresa || 'Novedad sin título'}
          </button>
        )}
      </div>
      {/* En el teléfono: una línea con tipo, con quién y fecha. En pantalla grande, columnas. */}
      <div className="col-start-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 md:contents">
        <div className="md:order-1">
          <Pildora
            etiqueta="Tipo"
            valor={a.tipo}
            opciones={TIPOS_ACCION.map((t) => [t, t] as [TipoAccion, string])}
            color={COLOR_TIPO[a.tipo]}
            cambiar={(v) => editar({ tipo: v })}
          />
        </div>
        <div className="min-w-[7rem] flex-1 md:order-3 md:min-w-0">
          <Campo valor={a.quien} guardar={(v) => editar({ quien: v })} placeholder="Con quién" etiqueta="Con quién" className="text-[0.9375rem]" />
        </div>
        <div className="flex items-center gap-1 md:order-4">
          <input
            type="date"
            value={a.vence}
            onChange={(e) => editar({ vence: e.target.value })}
            aria-label="Para cuándo"
            className={`campo-linea w-[9.5rem] text-sm ${vencida ? 'text-[#B42318]' : esHoy ? 'font-medium text-[#9A3412]' : 'text-gris'}`}
          />
          {vencida && <span className="text-xs text-[#B42318] md:hidden">Vencida</span>}
          {esHoy && <span className="text-xs text-[#9A3412] md:hidden">Hoy</span>}
        </div>
        <div className="md:order-5 md:justify-self-end md:opacity-0 md:transition-opacity md:focus-within:opacity-100 md:group-hover:opacity-100">
          <BotonConfirmar texto="Borrar" confirmar="¿Borrar?" onConfirmar={borrar} className="btn-borrar" />
        </div>
      </div>
    </li>
  );
}

/** Caja para pegar una noticia (enlace, texto o ambos). Se convierte en una novedad nueva. */
function PegarNoticia({ pegar }: { pegar: (texto: string) => Promise<{ error?: string; id?: string }> }) {
  const [texto, setTexto] = useState('');
  const [leyendo, setLeyendo] = useState(false);
  const [listo, setListo] = useState<string | null>(null);
  async function enviar() {
    const t = texto.trim();
    if (!t || leyendo) return;
    setLeyendo(true);
    setListo(null);
    const r = await pegar(t);
    setLeyendo(false);
    if (!r.error) {
      setTexto('');
      setListo('Quedó arriba como novedad nueva. Revisa empresa, ticket y fit.');
    }
  }
  return (
    <form
      className="mt-4 border border-dashed border-linea bg-niebla/40 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
    >
      <label htmlFor="pegar-noticia" className="text-sm font-medium">
        Pegar noticia
      </label>
      <textarea
        id="pegar-noticia"
        rows={2}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setListo(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            enviar();
          }
        }}
        maxLength={20000}
        placeholder="Pega el enlace de la noticia, el texto o ambos"
        className="campo mt-1 resize-y text-[0.9375rem]"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-gris" role="status">
          {leyendo ? 'Leyendo la noticia…' : listo ?? 'Toma el título, la fecha y las cifras. Lo demás lo completas tú.'}
        </p>
        <button type="submit" className="boton !px-4 !py-2 !text-sm" disabled={leyendo || !texto.trim()}>
          {leyendo ? 'Leyendo…' : 'Agregar al radar'}
        </button>
      </div>
    </form>
  );
}

function NuevaAccion({ crear }: { crear: (tipo: TipoAccion, texto: string) => Promise<unknown> }) {
  const [tipo, setTipo] = useState<TipoAccion>('Contactar');
  const [texto, setTexto] = useState('');
  return (
    <form
      className="flex items-center gap-3 border-b border-linea py-2.5"
      onSubmit={async (e) => {
        e.preventDefault();
        const t = texto.trim();
        if (!t) return;
        setTexto('');
        await crear(tipo, t);
      }}
    >
      <span className="w-6 text-center text-gris" aria-hidden>
        +
      </span>
      <Pildora
        etiqueta="Tipo de la nueva acción"
        valor={tipo}
        opciones={TIPOS_ACCION.map((t) => [t, t] as [TipoAccion, string])}
        color={COLOR_TIPO[tipo]}
        cambiar={setTipo}
      />
      <input
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        maxLength={300}
        placeholder="Nueva acción: escribe y presiona Enter"
        aria-label="Nueva acción"
        className="campo-linea min-w-0 flex-1"
      />
      <button type="submit" className="btn-secundario" disabled={!texto.trim()}>
        Agregar
      </button>
    </form>
  );
}

// ------------------------------------------------------------------ piezas

function Pildora<T extends string>({
  etiqueta,
  valor,
  opciones,
  color,
  cambiar,
}: {
  etiqueta: string;
  valor: T;
  opciones: [T, string][];
  color: string;
  cambiar: (v: T) => void;
}) {
  return (
    <label className={`pildora ${color}`}>
      <span className="sr-only">{etiqueta}</span>
      <select value={valor} onChange={(e) => cambiar(e.target.value as T)}>
        {opciones.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Texto que se edita en el lugar. Guarda al dejar de escribir (0,9 s), al salir del campo o con
 * Enter. Escape deshace lo que no se ha guardado.
 */
function Campo({
  valor,
  guardar,
  placeholder,
  etiqueta,
  className = '',
  multilinea,
  envolver,
  autoFoco,
}: {
  valor: string;
  guardar: (v: string) => void;
  placeholder: string;
  etiqueta: string;
  className?: string;
  /** Varias líneas: Enter hace salto de línea (Cmd/Ctrl+Enter guarda). */
  multilinea?: boolean;
  /** Una línea que se envuelve si es larga: Enter guarda. */
  envolver?: boolean;
  autoFoco?: () => void;
}) {
  const area = multilinea || envolver;
  const [borrador, setBorrador] = useState(valor);
  const enFoco = useRef(false);
  const cancelar = useRef(false);
  const espera = useRef<ReturnType<typeof setTimeout>>();
  const actual = useRef(valor);
  actual.current = valor;
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!enFoco.current) setBorrador(valor);
  }, [valor]);

  useEffect(() => () => clearTimeout(espera.current), []);

  useEffect(() => {
    if (!autoFoco || !ref.current) return;
    ref.current.focus();
    ref.current.select();
    ref.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
    autoFoco();
  }, [autoFoco]);

  // El área de texto crece con su contenido.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!area || !el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [borrador, area]);

  function confirmar(v: string) {
    clearTimeout(espera.current);
    if (v.trim() !== actual.current.trim()) guardar(v);
  }

  const comunes = {
    ref,
    value: borrador,
    placeholder,
    'aria-label': etiqueta,
    className: `campo-linea ${className}`,
    onFocus: () => {
      enFoco.current = true;
    },
    onBlur: () => {
      enFoco.current = false;
      if (cancelar.current) {
        cancelar.current = false;
        clearTimeout(espera.current);
        setBorrador(actual.current);
        return;
      }
      confirmar(borrador);
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const v = envolver ? e.target.value.replace(/\n/g, ' ') : e.target.value;
      setBorrador(v);
      clearTimeout(espera.current);
      espera.current = setTimeout(() => confirmar(v), 900);
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (e.key === 'Escape') {
        cancelar.current = true;
        e.currentTarget.blur();
      } else if (e.key === 'Enter' && (!multilinea || e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        e.currentTarget.blur();
      }
    },
  };

  return area ? <textarea rows={1} {...comunes} /> : <input type="text" {...comunes} />;
}
