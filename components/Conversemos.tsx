import { datosSitio } from '@/lib/contenido';
import { logoActual, Marca } from './Header';

/** Franja de contacto que cierra cada página. */
export function Conversemos({ titulo = 'Cuéntanos qué necesitas habilitar.' }: { titulo?: string }) {
  const s = datosSitio();
  const logo = logoActual('oscuro');
  return (
    <section className="no-print bg-marino text-white" aria-labelledby="conversemos">
      <div className="pagina grid gap-10 py-16 md:grid-cols-12 md:py-20">
        <div className="md:col-span-7">
          {logo && (
            <div className="mb-8">
              <Marca logo={logo} claro />
            </div>
          )}
          <h2 id="conversemos" className="t-titulo">
            {titulo}
          </h2>
        </div>
        <div className="md:col-span-5">
          <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
            <a href={s.whatsappHref} className="boton-claro">
              Escribir por WhatsApp
            </a>
            {s.agenda && (
              <a
                href={s.agenda}
                className="inline-flex items-center justify-center rounded-[2px] border border-white/40 px-6 py-3.5 font-medium hover:border-white"
              >
                Agendar una reunión
              </a>
            )}
          </div>
          <dl className="mt-8 grid grid-cols-1 gap-4 text-white/80 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-white/60">Teléfono y WhatsApp</dt>
              <dd className="mt-1 text-white">
                <a href={s.telefonoHref} className="hover:underline">
                  {s.telefono}
                </a>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-white/60">Correo</dt>
              <dd className="mt-1 text-white">
                <a href={`mailto:${s.email}`} className="hover:underline">
                  {s.email}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
