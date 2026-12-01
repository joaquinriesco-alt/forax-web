import { redirect } from 'next/navigation';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

// Planilla "Radares comerciales Forax" (Claude Sheets). Solo la abre su dueño con su cuenta.
const RADAR = 'https://claude.ai/artifact/GAtytVond32Kdt5yNQnGsb';

const RADARES = [
  { nombre: 'Permisos y arquitectos', detalle: 'Permisos de obra no habitacionales en Las Condes, Vitacura y Providencia: mandante, arquitecto, m² y presupuesto.' },
  { nombre: 'Corredores', detalle: 'CBRE, Colliers, GPS y otros: arriendos de oficinas grandes y sus áreas de Project Management.' },
  { nombre: 'Empresas en expansión', detalle: 'Noticias de bancos, retail, clínicas y oficinas que anuncian aperturas o remodelaciones.' },
];

export default function Marketing() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  return (
    <>
      <h1 className="text-3xl md:text-4xl">Marketing</h1>
      <section aria-labelledby="t-radar" className="mt-10 max-w-3xl">
        <h2 id="t-radar" className="text-2xl">
          Radar comercial
        </h2>
        <p className="mt-2 text-gris">Busca obras de habilitación de unos 500 MM antes de que salgan a licitación.</p>
        <ul className="mt-6 border-t border-tinta">
          {RADARES.map((r) => (
            <li key={r.nombre} className="border-b border-linea py-4">
              <p className="font-medium">{r.nombre}</p>
              <p className="mt-1 text-[0.9375rem] text-gris">{r.detalle}</p>
            </li>
          ))}
        </ul>
        <a href={RADAR} target="_blank" rel="noreferrer" className="boton mt-8">
          Abrir el radar
        </a>
        <p className="mt-3 text-sm text-gris">Se abre la planilla en Claude, con tu cuenta.</p>
      </section>
    </>
  );
}
