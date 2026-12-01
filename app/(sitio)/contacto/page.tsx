import type { Metadata } from 'next';
import { datosSitio } from '@/lib/contenido';

export const metadata: Metadata = {
  title: 'Contacto',
  description:
    'Conversemos tu proyecto de habilitación de oficinas, sucursales o locales comerciales. WhatsApp, correo o reunión de 30 minutos.',
  alternates: { canonical: '/contacto/' },
};

const DATOS = [
  'Los metros cuadrados o un plano, aunque sea preliminar',
  'La ubicación: edificio, mall o dirección',
  'La fecha en que necesitas estar operando',
  'Si el espacio va a estar en uso durante la obra',
];

export default function Contacto() {
  const s = datosSitio();
  return (
    <>
      <section className="pagina pb-12 pt-10 md:pb-16 md:pt-16">
        <h1 className="t-display max-w-4xl">Conversemos tu proyecto.</h1>
        <p className="t-bajada mt-6 max-w-2xl">
          Escríbenos por el canal que te acomode.
        </p>
      </section>

      <section className="pagina pb-16 md:pb-24">
        <div className="grid border-t border-tinta md:grid-cols-3">
          <div className="border-b border-linea py-8 md:border-b-0 md:border-r md:pr-8">
            <h2 className="text-2xl">WhatsApp</h2>
            <p className="mt-3 text-gris">Lo más rápido. Puedes mandar fotos o el plano.</p>
            <p className="mt-4 text-lg tabular-nums">{s.telefono}</p>
            <a href={s.whatsappHref} className="boton mt-5">
              Escribir por WhatsApp
            </a>
          </div>
          <div className="border-b border-linea py-8 md:border-b-0 md:border-r md:px-8">
            <h2 className="text-2xl">Correo</h2>
            <p className="mt-3 text-gris">Para enviar bases, planos o una invitación a cotizar.</p>
            <p className="mt-4 text-lg">{s.email}</p>
            <a href={`mailto:${s.email}`} className="enlace mt-5 inline-block">
              Escribir un correo
            </a>
          </div>
          <div className="py-8 md:pl-8">
            <h2 className="text-2xl">Reunión</h2>
            <p className="mt-3 text-gris">30 minutos para revisar el proyecto.</p>
            <a href={s.agenda || s.whatsappHref} className="enlace mt-5 inline-block">
              Agendar una reunión
            </a>
          </div>
        </div>
      </section>

      <section className="bg-niebla">
        <div className="pagina seccion grid gap-8 md:grid-cols-12">
          <h2 className="t-titulo md:col-span-5">Qué nos sirve saber</h2>
          <ul className="border-t border-tinta md:col-span-7">
            {DATOS.map((d) => (
              <li key={d} className="border-b border-linea py-4 text-lg">
                {d}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
