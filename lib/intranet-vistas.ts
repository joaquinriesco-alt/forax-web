// Datos que arman las páginas de la intranet a partir del contenido. Solo servidor.
import { leerContenido, type Contenido } from './contenido';
import { clientesDe, fotoSrc, type Obra } from './obras';

/** n del registro -> ficha que lo contiene (visible o no). */
export function fichaPorN(c: Contenido = leerContenido()) {
  const m = new Map<number, Contenido['obras'][number]>();
  for (const o of c.obras) for (const n of o.registro) m.set(n, o);
  return m;
}

/** Clientes del registro con su rubro (el de su obra más reciente), para autocompletar. */
export function clientesConRubro(filas: Obra[]) {
  const rubro = new Map<string, string>();
  for (const o of [...filas].sort((a, b) => a.anio - b.anio)) rubro.set(o.cliente, o.rubro);
  return clientesDe(filas)
    .map((c) => ({ nombre: c.cliente, rubro: rubro.get(c.cliente) ?? '' }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function comunasDe(filas: Obra[]) {
  return [...new Set(filas.map((o) => o.comuna))].sort((a, b) => a.localeCompare(b, 'es'));
}

export function miniatura(o: Contenido['obras'][number]) {
  return o.fotos[0] ? fotoSrc(o.slug, o.fotos[0], 480) : null;
}
