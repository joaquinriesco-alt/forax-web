'use client';

// Radar comercial. Arriba, las acciones: al tocar una se abre su ficha con mis notas y las
// noticias o reportajes vinculados, para llamar informado. Abajo, las novedades (las señales
// de los radares). Todo se edita en la misma página y se guarda solo, como en Notion.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  FITS,
  RADARES,
  TAREAS_IA,
  TIPOS_ACCION,
  urlAdjunto,
  type Accion,
  type CamposAccion,
  type CamposNovedad,
  type DatosRadar,
  type Fit,
  type Novedad,
  type RadarId,
  type TareaIA,
  type TipoAccion,
} from '@/lib/radar-tipos';
import { pedirIA, radar as pedir, subirNoticia, type RespuestaRadar } from './api';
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
type Agregar = (texto: string, archivos: File[]) => Promise<RespuestaRadar>;

const plural = (n: number, uno: string, varios: string) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

/** "lun 7 dic" para AAAA-MM-DD; "dic 2026" para AAAA-MM. */
function fechaCorta(f: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(f)) {
    return new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${f}T12:00:00Z`)).replace(/\./g, '').replace(',', '');
  }
  if (/^\d{4}-\d{2}$/.test(f)) {
    return new Intl.DateTimeFormat('es-CL', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${f}-15T12:00:00Z`)).replace(/\./g, '');
  }
  return f;
}

export function Radar({ inicial, hoy, ia }: { inicial: DatosRadar; hoy: string; ia: boolean }) {
  const [datos, setDatos] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [foco, setFoco] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<FiltroRadar>('todas');
  const [vista, setVista] = useState<Vista>('activas');
  // Mientras hay pedidos en vuelo se muestra el cambio al tiro; al terminar todos, la página
  // se queda con la versión más nueva que devolvió el servidor.
  const enVuelo = useRef(0);
  const mejor = useRef(inicial);

  async function ejecutar(pedido: () => Promise<RespuestaRadar>, optimista?: (d: DatosRadar) => DatosRadar) {
    if (optimista) setDatos(optimista);
    enVuelo.current += 1;
    setGuardando(true);
    const r = await pedido();
    if (r.radar && r.radar.rev > mejor.current.rev) mejor.current = r.radar;
    setError(r.error ?? null);
    enVuelo.current -= 1;
    if (enVuelo.current === 0) {
      setDatos(mejor.current);
      setGuardando(false);
    }
    return r;
  }
  const enviar = (cuerpo: Record<string, unknown>, optimista?: (d: DatosRadar) => DatosRadar) => ejecutar(() => pedir(cuerpo), optimista);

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

  const borrarAccion = (id: string) => {
    if (abierta === id) setAbierta(null);
    return enviar({ op: 'borrarAccion', id }, (d) => ({ ...d, acciones: d.acciones.filter((x) => x.id !== id) }));
  };

  async function nuevaNovedad() {
    const campos: CamposNovedad = filtro === 'todas' ? {} : { radar: filtro };
    if (vista === 'descartadas') setVista('activas');
    const r = await enviar({ op: 'crearNovedad', campos });
    if (r.id) setFoco(`titulo-${r.id}`);
  }

  /** Noticia pegada o subida. Desde una acción queda vinculada a ella; si no, arriba en novedades. */
  async function agregarNoticia(texto: string, archivos: File[], accion?: string) {
    if (!accion) {
      setFiltro('todas');
      setVista('activas');
    }
    const r = archivos.length ? await ejecutar(() => subirNoticia(archivos, texto, accion)) : await enviar({ op: 'pegarNoticia', texto, accion });
    if (r.id && !accion) setFoco(`titulo-${r.id}`);
    return r;
  }

  function abrirAccion(id: string, enfocar = false) {
    setAbierta(id);
    if (enfocar) setFoco(`accion-${id}`);
    setTimeout(() => document.getElementById(`a-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  async function nuevaAccion(campos: CamposAccion, enfocar = true) {
    const r = await enviar({ op: 'crearAccion', campos });
    if (r.id) abrirAccion(r.id, enfocar);
    return r;
  }

  function irANovedad(n: Novedad) {
    setFiltro('todas');
    setVista(n.estado === 'descartada' ? 'descartadas' : 'activas');
    setTimeout(() => document.getElementById(`n-${n.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  }

  /** Agrega un borrador de la IA al final de las notas de la acción. */
  const guardarEnNotas = (a: Accion, titulo: string, texto: string) =>
    editarAccion(a.id, { notas: [a.notas.trim(), `${titulo} (${fechaCorta(hoy)}):\n${texto.trim()}`].filter(Boolean).join('\n\n') });

  const accionConBorrador = (n: Novedad, tarea: TareaIA, titulo: string, texto: string) =>
    nuevaAccion(
      {
        tipo: tarea === 'llamada' ? 'Llamar' : tarea === 'preguntas' ? 'Reunión' : 'Escribir',
        texto: `${titulo}: ${n.empresa || n.titulo}`.slice(0, 300),
        quien: n.empresa,
        novedades: [n.id],
        notas: `${titulo} (${fechaCorta(hoy)}):\n${texto.trim()}`,
      },
      false,
    );

  const vincular = (a: Accion, id: string) => editarAccion(a.id, { novedades: [...a.novedades.filter((x) => x !== id), id] });
  const desvincular = (a: Accion, id: string) => editarAccion(a.id, { novedades: a.novedades.filter((x) => x !== id) });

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
  const accionesDe = (id: string) => datos.acciones.filter((a) => a.novedades.includes(id));
  const novedadPorId = new Map(datos.novedades.map((n) => [n.id, n]));
  const activas = datos.novedades.filter((n) => n.estado !== 'descartada');

  const enfocado = (clave: string) => (foco === clave ? () => setFoco(null) : undefined);

  const fila = (a: Accion) => (
    <FilaAccion
      key={a.id}
      a={a}
      hoy={hoy}
      abierta={abierta === a.id}
      alternar={() => setAbierta(abierta === a.id ? null : a.id)}
      vinculadas={a.novedades.map((id) => novedadPorId.get(id)).filter((n): n is Novedad => !!n)}
      paraVincular={activas.filter((n) => !a.novedades.includes(n.id))}
      autoFoco={enfocado(`accion-${a.id}`)}
      editar={(c) => editarAccion(a.id, c)}
      borrar={() => borrarAccion(a.id)}
      vincular={(id) => vincular(a, id)}
      desvincular={(id) => desvincular(a, id)}
      agregar={(texto, archivos) => agregarNoticia(texto, archivos, a.id)}
      irANovedad={irANovedad}
      ia={ia}
      guardarEnNotas={(titulo, texto) => guardarEnNotas(a, titulo, texto)}
    />
  );

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl md:text-4xl">Radar comercial</h1>
          <p className="mt-2 text-gris">
            {plural(pendientes.length, 'acción pendiente', 'acciones pendientes')}
            {vencidas > 0 && <span className="text-[#B42318]"> · {plural(vencidas, 'vencida', 'vencidas')}</span>} ·{' '}
            {plural(nuevas, 'novedad por revisar', 'novedades por revisar')}
          </p>
        </div>
        <p className="text-sm text-gris" role="status" aria-live="polite">
          {guardando ? 'Guardando…' : error ? 'No se guardó' : 'Guardado'}
        </p>
      </div>

      <div className="mt-4">
        <Aviso texto={error} />
      </div>

      {/* ---------------------------------------------------------- acciones */}
      <section aria-labelledby="t-acciones" id="acciones" className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-tinta pb-3">
          <h2 id="t-acciones" className="text-2xl">Acciones</h2>
          <p className="text-sm text-gris">Toca una para ver sus noticias y tus notas.</p>
        </div>

        {pendientes.length === 0 && <p className="py-6 text-gris">Sin acciones pendientes.</p>}
        <ul>{pendientes.map(fila)}</ul>

        <NuevaAccion novedades={activas} crear={(tipo, texto, novedad) => nuevaAccion({ tipo, texto, novedades: novedad ? [novedad] : [] }, false)} />

        {hechas.length > 0 && (
          <details className="mt-6">
            <summary className="cursor-pointer select-none py-2 text-sm text-gris hover:text-tinta">{plural(hechas.length, 'acción hecha', 'acciones hechas')}</summary>
            <ul className="mt-1">{hechas.map(fila)}</ul>
          </details>
        )}
      </section>

      {/* ---------------------------------------------------------- novedades */}
      <section aria-labelledby="t-novedades" className="mt-16">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-tinta pb-3">
          <h2 id="t-novedades" className="text-2xl">Novedades</h2>
          <button type="button" className="btn-secundario" onClick={nuevaNovedad}>
            + Nueva novedad
          </button>
        </div>

        <AgregarNoticia agregar={(texto, archivos) => agregarNoticia(texto, archivos)} />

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
                acciones={accionesDe(n.id)}
                autoFoco={enfocado(`titulo-${n.id}`)}
                editar={(c) => editarNovedad(n.id, c)}
                borrar={() => enviar({ op: 'borrarNovedad', id: n.id }, (d) => ({ ...d, novedades: d.novedades.filter((x) => x.id !== n.id) }))}
                crearAccion={() =>
                  nuevaAccion({ tipo: 'Contactar', texto: n.empresa ? `Contactar a ${n.empresa}` : '', quien: n.empresa, novedades: [n.id] })
                }
                abrirAccion={(id) => abrirAccion(id)}
                ia={ia}
                accionConBorrador={(tarea, titulo, texto) => accionConBorrador(n, tarea, titulo, texto)}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ acción

function FilaAccion({
  a,
  hoy,
  abierta,
  alternar,
  vinculadas,
  paraVincular,
  autoFoco,
  editar,
  borrar,
  vincular,
  desvincular,
  agregar,
  irANovedad,
  ia,
  guardarEnNotas,
}: {
  a: Accion;
  hoy: string;
  abierta: boolean;
  alternar: () => void;
  vinculadas: Novedad[];
  paraVincular: Novedad[];
  autoFoco?: () => void;
  editar: (c: CamposAccion) => void;
  borrar: () => void;
  vincular: (id: string) => void;
  desvincular: (id: string) => void;
  agregar: Agregar;
  irANovedad: (n: Novedad) => void;
  ia: boolean;
  guardarEnNotas: (titulo: string, texto: string) => void;
}) {
  const vencida = !a.hecha && !!a.vence && a.vence < hoy;
  const esHoy = !a.hecha && a.vence === hoy;
  return (
    <li id={`a-${a.id}`} data-accion={a.id} className="scroll-mt-20 border-b border-linea">
      <div className="flex items-start gap-3 py-2.5">
        <input
          type="checkbox"
          checked={a.hecha}
          onChange={(e) => editar({ hecha: e.target.checked })}
          className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-azul"
          aria-label={a.hecha ? `Desmarcar: ${a.texto}` : `Marcar hecha: ${a.texto}`}
        />
        {abierta ? (
          <>
            <div className="min-w-0 flex-1">
              <Campo
                valor={a.texto}
                guardar={(v) => editar({ texto: v })}
                placeholder="Qué hay que hacer"
                etiqueta="Qué hacer"
                className={`!-my-1 text-lg font-medium leading-snug ${a.hecha ? 'text-gris line-through' : ''}`}
                envolver
                autoFoco={autoFoco}
              />
            </div>
            <button
              type="button"
              onClick={alternar}
              aria-expanded
              aria-controls={`ficha-${a.id}`}
              aria-label="Cerrar la ficha"
              className="-mr-1 rounded-[3px] px-1.5 text-lg leading-none text-gris hover:bg-niebla hover:text-tinta"
            >
              <span aria-hidden className="inline-block rotate-90">
                ›
              </span>
            </button>
          </>
        ) : (
          <button type="button" onClick={alternar} aria-expanded={false} aria-controls={`ficha-${a.id}`} className="group flex min-w-0 flex-1 items-start gap-2 text-left">
            <span className="min-w-0 flex-1">
              <span className={`block leading-snug group-hover:text-azul ${a.hecha ? 'text-gris line-through' : ''}`}>{a.texto || 'Sin descripción'}</span>
              <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-gris">
                <span className={`pildora px-2 ${COLOR_TIPO[a.tipo]}`}>{a.tipo}</span>
                {a.quien && <span className="min-w-0 truncate">{a.quien}</span>}
                {a.vence && (
                  <span className={vencida ? 'text-[#B42318]' : esHoy ? 'font-medium text-[#9A3412]' : ''}>
                    {fechaCorta(a.vence)}
                    {vencida ? ' · vencida' : esHoy ? ' · hoy' : ''}
                  </span>
                )}
                {vinculadas.length > 0 && <span data-cuenta-noticias>{plural(vinculadas.length, 'noticia', 'noticias')}</span>}
                {a.notas.trim() && <span>con notas</span>}
              </span>
            </span>
            <span aria-hidden className="mt-0.5 text-lg leading-none text-gris">
              ›
            </span>
          </button>
        )}
      </div>
      {abierta && (
        <FichaAccion
          a={a}
          vinculadas={vinculadas}
          paraVincular={paraVincular}
          editar={editar}
          borrar={borrar}
          vincular={vincular}
          desvincular={desvincular}
          agregar={agregar}
          irANovedad={irANovedad}
          ia={ia}
          guardarEnNotas={guardarEnNotas}
        />
      )}
    </li>
  );
}

function FichaAccion({
  a,
  vinculadas,
  paraVincular,
  editar,
  borrar,
  vincular,
  desvincular,
  agregar,
  irANovedad,
  ia,
  guardarEnNotas,
}: {
  a: Accion;
  vinculadas: Novedad[];
  paraVincular: Novedad[];
  editar: (c: CamposAccion) => void;
  borrar: () => void;
  vincular: (id: string) => void;
  desvincular: (id: string) => void;
  agregar: Agregar;
  irANovedad: (n: Novedad) => void;
  ia: boolean;
  guardarEnNotas: (titulo: string, texto: string) => void;
}) {
  return (
    <div id={`ficha-${a.id}`} className="mb-4 rounded-[3px] border border-linea bg-white p-4 md:ml-7 md:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Pildora
          etiqueta="Tipo"
          valor={a.tipo}
          opciones={TIPOS_ACCION.map((t) => [t, t] as [TipoAccion, string])}
          color={COLOR_TIPO[a.tipo]}
          cambiar={(v) => editar({ tipo: v })}
        />
        <div className="min-w-[10rem] flex-1">
          <Campo valor={a.quien} guardar={(v) => editar({ quien: v })} placeholder="Con quién" etiqueta="Con quién" className="text-[0.9375rem]" />
        </div>
        <input
          type="date"
          value={a.vence}
          onChange={(e) => editar({ vence: e.target.value })}
          aria-label="Para cuándo"
          className="campo-linea !mx-0 w-[9.5rem] text-sm text-gris"
        />
        <BotonConfirmar texto="Borrar acción" confirmar="¿Borrar la acción?" onConfirmar={borrar} className="btn-borrar" />
      </div>

      <h3 className="mt-5 text-sm font-medium">Mis notas</h3>
      <Campo
        valor={a.notas}
        guardar={(v) => editar({ notas: v })}
        placeholder="Lo que hay que saber antes de llamar: quién es, qué conversaron, qué ofrecer…"
        etiqueta="Mis notas"
        multilinea
        className="text-[0.9375rem]"
      />

      <h3 className="mt-5 text-sm font-medium">
        Noticias y reportajes {vinculadas.length > 0 && <span className="font-normal text-gris">{vinculadas.length}</span>}
      </h3>
      {vinculadas.length === 0 ? (
        <p className="mt-1 text-sm text-gris">Todavía no hay noticias en esta acción. Sube un PDF o una foto, pega un enlace o elige una del radar.</p>
      ) : (
        <ul className="mt-1">
          {vinculadas.map((n) => (
            <TarjetaNoticia key={n.id} n={n} quitar={() => desvincular(n.id)} irA={() => irANovedad(n)}>
              <PedirIA novedad={n.id} accion={a.id} lista={ia} usar={{ texto: 'Guardar en mis notas', hacer: (_t, titulo, texto) => guardarEnNotas(titulo, texto) }} />
            </TarjetaNoticia>
          ))}
        </ul>
      )}

      <AgregarNoticia accion={a.id} agregar={agregar} />
      {paraVincular.length > 0 && (
        <label className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gris">
          O elige una que ya está en el radar
          <select
            value=""
            onChange={(e) => e.target.value && vincular(e.target.value)}
            aria-label="Vincular una novedad del radar"
            className="campo-linea !mx-0 min-w-0 max-w-full flex-1 text-sm text-tinta"
          >
            <option value="">Elegir…</option>
            {paraVincular.map((n) => (
              <option key={n.id} value={n.id}>
                {(n.empresa ? `${n.empresa} — ` : '') + (n.titulo || 'Sin título').slice(0, 80)}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

/** Noticia vinculada a una acción, para leer antes de llamar. */
function TarjetaNoticia({ n, quitar, irA, children }: { n: Novedad; quitar: () => void; irA: () => void; children?: React.ReactNode }) {
  const [entero, setEntero] = useState(false);
  const largo = n.detalle.length > 320;
  const pdfs = n.adjuntos.filter((x) => x.tipo === 'pdf');
  const fotos = n.adjuntos.filter((x) => x.tipo === 'imagen');
  const meta = [n.empresa, n.monto, n.fecha && fechaCorta(n.fecha)].filter(Boolean).join(' · ');
  return (
    <li className="border-t border-linea py-3 first:border-t-0" data-noticia={n.id}>
      <p className="font-medium leading-snug">{n.titulo || 'Sin título'}</p>
      {meta && <p className="mt-0.5 text-sm text-gris">{meta}</p>}
      {n.detalle && (
        <>
          <p className={`mt-2 whitespace-pre-line text-[0.9375rem] leading-relaxed ${largo && !entero ? 'line-clamp-5' : ''}`}>{n.detalle}</p>
          {largo && (
            <button type="button" onClick={() => setEntero(!entero)} className="mt-1 text-sm text-azul hover:underline">
              {entero ? 'Ver menos' : 'Ver más'}
            </button>
          )}
        </>
      )}
      {n.texto && (
        <details className="mt-2">
          <summary className="cursor-pointer select-none text-sm text-azul">Leer la nota completa</summary>
          <div className="mt-2 whitespace-pre-line border-l-2 border-linea pl-3 text-[0.9375rem] leading-relaxed">{n.texto}</div>
        </details>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {n.fuente && (
          <a href={n.fuente} target="_blank" rel="noreferrer" className="text-azul hover:underline">
            Abrir fuente ↗
          </a>
        )}
        {pdfs.map((x, i) => (
          <a key={x.archivo} href={urlAdjunto(x.archivo)} target="_blank" rel="noreferrer" className="text-azul hover:underline">
            {pdfs.length > 1 ? `PDF ${i + 1}` : 'PDF'} ↗
          </a>
        ))}
        {fotos.map((x, i) => (
          <a key={x.archivo} href={urlAdjunto(x.archivo)} target="_blank" rel="noreferrer" className="text-azul hover:underline">
            {fotos.length > 1 ? `Foto ${i + 1}` : 'Foto'} ↗
          </a>
        ))}
        <button type="button" onClick={irA} className="text-gris hover:text-azul">
          Editar en novedades
        </button>
        <BotonConfirmar texto="Quitar" confirmar="¿Quitar de la acción?" onConfirmar={quitar} className="btn-borrar" />
      </div>
      {children}
    </li>
  );
}

function NuevaAccion({ novedades, crear }: { novedades: Novedad[]; crear: (tipo: TipoAccion, texto: string, novedad: string) => Promise<unknown> }) {
  const [tipo, setTipo] = useState<TipoAccion>('Contactar');
  const [texto, setTexto] = useState('');
  const [novedad, setNovedad] = useState('');
  return (
    <form
      className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-linea py-2.5"
      onSubmit={async (e) => {
        e.preventDefault();
        const t = texto.trim();
        if (!t) return;
        setTexto('');
        setNovedad('');
        await crear(tipo, t, novedad);
      }}
    >
      <span className="w-4 text-center text-gris" aria-hidden>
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
        className="campo-linea min-w-[12rem] flex-1"
      />
      <select value={novedad} onChange={(e) => setNovedad(e.target.value)} aria-label="Noticia de la nueva acción" className="campo-linea !mx-0 w-auto max-w-[16rem] text-sm text-gris">
        <option value="">Sin noticia</option>
        {novedades.map((n) => (
          <option key={n.id} value={n.id}>
            {(n.empresa || n.titulo || 'Sin título').slice(0, 50)}
          </option>
        ))}
      </select>
      <button type="submit" className="btn-secundario" disabled={!texto.trim()}>
        Agregar
      </button>
    </form>
  );
}

// ------------------------------------------------------------------ novedad

function ItemNovedad({
  n,
  acciones,
  autoFoco,
  editar,
  borrar,
  crearAccion,
  abrirAccion,
  ia,
  accionConBorrador,
}: {
  n: Novedad;
  acciones: Accion[];
  autoFoco?: () => void;
  editar: (c: CamposNovedad) => void;
  borrar: () => void;
  crearAccion: () => void;
  abrirAccion: (id: string) => void;
  ia: boolean;
  accionConBorrador: (tarea: TareaIA, titulo: string, texto: string) => void;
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
      {n.texto && (
        <details className="mt-1 px-0">
          <summary className="cursor-pointer select-none text-sm text-azul">Leer la nota completa</summary>
          <div className="mt-2 whitespace-pre-line border-l-2 border-linea pl-3 text-[0.9375rem] leading-relaxed text-gris">{n.texto}</div>
        </details>
      )}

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
        {n.adjuntos.length > 0 && (
          <Prop etiqueta="Archivos">
            <div className="flex flex-wrap gap-x-3 px-1.5 py-1 text-sm">
              {n.adjuntos.map((x) => (
                <a key={x.archivo} href={urlAdjunto(x.archivo)} target="_blank" rel="noreferrer" className="max-w-[14rem] truncate text-azul hover:underline">
                  {x.nombre} ↗
                </a>
              ))}
            </div>
          </Prop>
        )}
      </dl>

      <PedirIA novedad={n.id} lista={ia} usar={{ texto: 'Crear acción con esto', hacer: accionConBorrador }} />

      {acciones.length > 0 && (
        <ul className="mt-2 flex min-w-0 flex-wrap gap-2" aria-label="Acciones de esta novedad">
          {acciones.map((a) => (
            <li key={a.id} className="min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => abrirAccion(a.id)}
                className={`inline-flex max-w-full items-center gap-1.5 rounded-[3px] border border-linea px-2 py-1 text-left text-sm hover:border-tinta ${a.hecha ? 'text-gris line-through' : ''}`}
              >
                <span className={`pildora px-1.5 ${COLOR_TIPO[a.tipo]}`}>{a.tipo}</span>
                <span className="min-w-0 truncate">{a.texto || 'Sin descripción'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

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

/**
 * Pedirle a la IA un borrador sobre la noticia (y la acción, si se abre desde una ficha): un
 * mensaje de LinkedIn, un mail en frío, un guion de llamada, preguntas para la reunión o lo que
 * se escriba. El borrador se puede corregir, copiar y guardar.
 */
function PedirIA({
  novedad,
  accion,
  lista,
  usar,
}: {
  novedad: string;
  accion?: string;
  lista: boolean;
  usar: { texto: string; hacer: (tarea: TareaIA, titulo: string, texto: string) => void };
}) {
  const [abierto, setAbierto] = useState(false);
  const [pedido, setPedido] = useState('');
  const [cargando, setCargando] = useState<TareaIA | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ tarea: TareaIA; titulo: string; pedido: string; texto: string; cortado?: string } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const caja = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const el = caja.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [resultado?.texto]);

  async function pedirA(tarea: TareaIA, extra: string, anterior = '') {
    if (cargando) return;
    setCargando(tarea);
    setError(null);
    setAviso(null);
    const r = await pedirIA({ tarea, novedad, accion, pedido: extra, anterior });
    setCargando(null);
    if (r.error || !r.texto) {
      setError(r.error ?? 'La IA no devolvió texto.');
      return;
    }
    const titulo = tarea === 'libre' ? extra.slice(0, 60) : (TAREAS_IA.find((t) => t.id === tarea)?.nombre ?? 'Borrador');
    setResultado({ tarea, titulo, pedido: extra, texto: r.texto, cortado: r.aviso });
  }

  async function copiar(texto: string, que: string) {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      caja.current?.select();
      document.execCommand('copy');
    }
    setAviso(`${que} copiado. Pégalo en LinkedIn o en el correo.`);
  }

  // La invitación y el mensaje de LinkedIn van en lugares distintos: se copian por separado.
  const linkedin = resultado ? /^\s*Invitación:\s*\n([\s\S]*?)\n\s*\n\s*Mensaje:\s*\n([\s\S]*)$/.exec(resultado.texto) : null;

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="mt-2 text-sm font-medium text-azul hover:underline" data-ia-abrir={novedad}>
        ✦ Pedirle a la IA
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-[3px] border border-[#D6E0FA] bg-[#F5F8FF] p-3" data-ia={novedad}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">✦ Pedirle a la IA</p>
        <button type="button" onClick={() => setAbierto(false)} className="btn-borrar !px-2 !py-0.5" aria-label="Cerrar la IA">
          ×
        </button>
      </div>
      {!lista && <p className="mt-1 text-sm text-gris">Falta conectar la IA: agrega la variable ANTHROPIC_API_KEY en Railway.</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {TAREAS_IA.map((t) => (
          <button key={t.id} type="button" className="btn-secundario" disabled={!lista || !!cargando} onClick={() => pedirA(t.id, '')}>
            {cargando === t.id ? 'Escribiendo…' : t.nombre}
          </button>
        ))}
      </div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (pedido.trim()) pedirA('libre', pedido.trim());
        }}
      >
        <input
          value={pedido}
          onChange={(e) => setPedido(e.target.value)}
          maxLength={1500}
          disabled={!lista}
          placeholder="O pide otra cosa: un WhatsApp, un seguimiento, más corto…"
          aria-label="Pedido a la IA"
          className="campo min-w-0 flex-1 !py-1.5 text-[0.9375rem]"
        />
        <button type="submit" className="btn-secundario" disabled={!lista || !!cargando || !pedido.trim()}>
          {cargando === 'libre' ? 'Escribiendo…' : 'Pedir'}
        </button>
      </form>
      {cargando && (
        <p className="mt-2 text-sm text-gris" role="status">
          Escribiendo con la noticia{accion ? ', tus notas' : ''} y las obras de Forax…
        </p>
      )}
      {error && (
        <div className="mt-2">
          <Aviso texto={error} />
        </div>
      )}
      {resultado && !cargando && (
        <div className="mt-3">
          <p className="text-xs text-gris">{resultado.titulo}. Revísalo y corrígelo antes de mandarlo.</p>
          {resultado.cortado && (
            <p className="mt-1 text-sm text-[#9A3412]" role="status">
              {resultado.cortado}
            </p>
          )}
          <textarea
            ref={caja}
            value={resultado.texto}
            onChange={(e) => setResultado({ ...resultado, texto: e.target.value })}
            aria-label="Borrador de la IA"
            className="campo mt-1 resize-none overflow-hidden whitespace-pre-wrap text-[0.9375rem] leading-relaxed"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {linkedin ? (
              <>
                <button type="button" className="boton !px-4 !py-2 !text-sm" onClick={() => copiar(linkedin[1].trim(), 'Invitación')}>
                  Copiar invitación
                </button>
                <button type="button" className="boton !px-4 !py-2 !text-sm" onClick={() => copiar(linkedin[2].trim(), 'Mensaje')}>
                  Copiar mensaje
                </button>
              </>
            ) : (
              <button type="button" className="boton !px-4 !py-2 !text-sm" onClick={() => copiar(resultado.texto, 'Texto')}>
                Copiar
              </button>
            )}
            <button
              type="button"
              className="btn-secundario"
              onClick={() => {
                usar.hacer(resultado.tarea, resultado.titulo, resultado.texto);
                setAviso(accion ? 'Guardado en tus notas.' : 'Quedó como acción arriba, con el borrador en sus notas.');
              }}
            >
              {usar.texto}
            </button>
            <button type="button" className="btn-secundario" onClick={() => pedirA(resultado.tarea, resultado.pedido, resultado.texto)}>
              Otra versión
            </button>
          </div>
          {aviso && (
            <p className="mt-2 text-sm text-[#054F31]" role="status">
              {aviso}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Caja para agregar una noticia: pegar el enlace o el texto, o subir el PDF o las fotos (varias
 * capturas de la misma nota se juntan en una). Arriba de novedades crea una novedad nueva; en la
 * ficha de una acción, además la deja vinculada.
 */
function AgregarNoticia({ accion, agregar }: { accion?: string; agregar: Agregar }) {
  const [texto, setTexto] = useState('');
  const [archivos, setArchivos] = useState<File[]>([]);
  const [leyendo, setLeyendo] = useState(false);
  const [listo, setListo] = useState<string | null>(null);
  const id = accion ? `pegar-${accion}` : 'pegar-noticia';
  const hayFotos = archivos.some((f) => f.type !== 'application/pdf');

  async function enviar() {
    if ((!texto.trim() && !archivos.length) || leyendo) return;
    setLeyendo(true);
    setListo(null);
    const r = await agregar(texto.trim(), archivos);
    setLeyendo(false);
    if (!r.error) {
      setTexto('');
      setArchivos([]);
      setListo(r.aviso ?? (accion ? 'Quedó en esta acción y en novedades.' : 'Quedó arriba como novedad nueva. Revisa empresa, ticket y fit.'));
    }
  }

  return (
    <form
      className="mt-4 border border-dashed border-linea bg-niebla/40 p-3"
      data-agregar-noticia={accion ?? 'novedades'}
      onSubmit={(e) => {
        e.preventDefault();
        enviar();
      }}
    >
      <label htmlFor={id} className="text-sm font-medium">
        {accion ? 'Agregar noticia o reportaje' : 'Agregar noticia'}
      </label>
      <textarea
        id={id}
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
        placeholder="Pega el enlace o el texto de la noticia, o sube el PDF o las fotos"
        className="campo mt-1 resize-y text-[0.9375rem]"
      />
      {archivos.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Archivos elegidos">
          {archivos.map((f, i) => (
            <li key={`${f.name}-${i}`} className="inline-flex max-w-full items-center gap-1 rounded-[3px] border border-linea bg-white py-0.5 pl-2 pr-1 text-sm">
              <span className="truncate">{f.name}</span>
              <span className="shrink-0 text-xs text-gris">{Math.max(1, Math.round(f.size / 1024))} KB</span>
              <button type="button" className="btn-borrar !px-1.5 !py-0" aria-label={`Quitar ${f.name}`} onClick={() => setArchivos(archivos.filter((_, j) => j !== i))}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <label className="btn-secundario cursor-pointer focus-within:ring-2 focus-within:ring-azul/40">
          Subir PDF o foto
          <input
            type="file"
            accept="application/pdf,image/*"
            multiple
            className="sr-only"
            aria-label={accion ? 'Subir PDF o foto a esta acción' : 'Subir PDF o foto'}
            onChange={(e) => {
              const nuevos = Array.from(e.target.files ?? []);
              e.target.value = '';
              setArchivos((prev) => [...prev, ...nuevos].slice(0, 8));
              setListo(null);
            }}
          />
        </label>
        <button type="submit" className="boton !px-4 !py-2 !text-sm" disabled={leyendo || (!texto.trim() && !archivos.length)}>
          {leyendo ? 'Leyendo…' : accion ? 'Agregar a la acción' : 'Agregar al radar'}
        </button>
      </div>
      <p className="mt-2 text-xs text-gris" role="status">
        {leyendo
          ? hayFotos
            ? 'Leyendo las fotos… unos segundos por foto.'
            : 'Leyendo la noticia…'
          : listo ?? 'Del DF: guarda la nota como PDF o sube las capturas (varias se juntan en una). Toma título, fecha y cifras; lo demás lo completas tú.'}
      </p>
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
