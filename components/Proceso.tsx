const PASOS = [
  {
    titulo: 'Levantamiento',
    texto: 'Visita técnica, plano de partida y restricciones del edificio o del mall.',
  },
  {
    titulo: 'Planificación',
    texto: 'Carta Gantt, partidas, presupuesto cerrado y permisos.',
  },
  {
    titulo: 'Ejecución',
    texto: 'Cuadrillas propias y especialistas coordinados en obra.',
  },
  {
    titulo: 'Entrega',
    texto: 'Lista de revisión, marcha blanca y libro de obra con planos as-built.',
  },
];

export function Proceso() {
  return (
    <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
      {PASOS.map((p, i) => (
        <li key={p.titulo} className="border-t border-tinta pt-4">
          <span className="text-sm text-gris tabular-nums">{i + 1}</span>
          <h3 className="mt-2 text-xl font-medium tracking-normal">{p.titulo}</h3>
          <p className="mt-2 text-gris">{p.texto}</p>
        </li>
      ))}
    </ol>
  );
}
