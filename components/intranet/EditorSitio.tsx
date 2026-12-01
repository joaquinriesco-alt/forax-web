'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { formatearTelefono, normalizarWhatsapp, type DatosSitio } from '@/lib/sitio';
import { accion, subir } from './api';
import { Aviso, BotonConfirmar } from './ui';

export function EditorSitio({ sitio }: { sitio: DatosSitio }) {
  const router = useRouter();
  const [, refrescar] = useTransition();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [whatsapp, setWhatsapp] = useState(sitio.telefono);
  const numero = normalizarWhatsapp(whatsapp);
  const valido = /^\d{10,15}$/.test(numero);

  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setOcupado(true);
    setError(null);
    setOk(null);
    const r = await accion({
      accion: 'sitio',
      email: String(d.get('email') ?? ''),
      whatsapp,
      agenda: String(d.get('agenda') ?? ''),
      linkedin: String(d.get('linkedin') ?? ''),
      instagram: String(d.get('instagram') ?? ''),
    });
    setOcupado(false);
    if (r.error) {
      setError(r.error);
      return;
    }
    setOk('Guardado. Ya cambió en toda la web y en el PDF.');
    refrescar(() => router.refresh());
  }

  const recargar = () => refrescar(() => router.refresh());
  return (
    <div className="grid gap-14 md:grid-cols-12">
      <div className="space-y-12 md:col-span-5">
        <SeccionLogo
          fondo="claro"
          titulo="Logo para fondo claro"
          detalle="Sale en el encabezado y el pie de la web, en la intranet y en el PDF del registro."
          logo={sitio.logo && sitio.logoSrc ? { src: sitio.logoSrc, w: sitio.logo.w, h: sitio.logo.h } : null}
          alCambiar={recargar}
        />
        <SeccionLogo
          fondo="oscuro"
          titulo="Logo para fondo oscuro"
          detalle="Sale en la franja azul que cierra cada página de la web. Si no lo subes, esa franja va sin logo."
          logo={sitio.logoOscuro && sitio.logoOscuroSrc ? { src: sitio.logoOscuroSrc, w: sitio.logoOscuro.w, h: sitio.logoOscuro.h } : null}
          alCambiar={recargar}
        />
        <p className="text-sm text-gris">
          SVG o PNG sin fondo es lo mejor. Si subes un JPG, el fondo parejo (blanco u oscuro) se vuelve transparente y se recortan solos
          los márgenes.
        </p>
      </div>

      <form onSubmit={guardar} className="space-y-5 md:col-span-7" aria-labelledby="t-contacto">
        <h2 id="t-contacto" className="text-2xl">
          Contacto
        </h2>
        <p className="-mt-4 text-sm text-gris">Cambian el pie, la página de contacto, los botones de WhatsApp, la franja final de cada página y el PDF.</p>
        <label className="block">
          <span className="text-sm text-gris">Correo de contacto</span>
          <input name="email" type="email" defaultValue={sitio.email} required maxLength={120} className="campo mt-1" />
        </label>
        <label className="block">
          <span className="text-sm text-gris">WhatsApp (también es el teléfono)</span>
          <input
            name="whatsapp"
            type="tel"
            inputMode="tel"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            required
            className="campo mt-1"
            aria-describedby="ayuda-whatsapp"
          />
          <span id="ayuda-whatsapp" className={`mt-1 block text-sm ${valido ? 'text-gris' : 'text-[#B42318]'}`}>
            {valido ? `Se verá como ${formatearTelefono(numero)} y abrirá wa.me/${numero}` : 'Escribe el número con código de país, por ejemplo +56 9 9218 0727.'}
          </span>
        </label>
        <label className="block">
          <span className="text-sm text-gris">Agenda para reuniones (opcional)</span>
          <input name="agenda" type="text" inputMode="url" defaultValue={sitio.agenda} placeholder="https://calendly.com/…" className="campo mt-1" />
        </label>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className="text-sm text-gris">LinkedIn (opcional)</span>
            <input name="linkedin" type="text" inputMode="url" defaultValue={sitio.linkedin} className="campo mt-1" />
          </label>
          <label className="block">
            <span className="text-sm text-gris">Instagram (opcional)</span>
            <input name="instagram" type="text" inputMode="url" defaultValue={sitio.instagram} className="campo mt-1" />
          </label>
        </div>
        <p className="text-sm text-gris">Si dejas vacío un enlace opcional, deja de aparecer en la web.</p>
        <div className="space-y-3">
          <Aviso texto={error} />
          <Aviso texto={ok} tipo="ok" />
        </div>
        <button type="submit" className="boton" disabled={ocupado}>
          {ocupado ? 'Guardando…' : 'Guardar contacto'}
        </button>
      </form>
    </div>
  );
}

type LogoVista = { src: string; w: number; h: number } | null;

function SeccionLogo({
  fondo,
  titulo,
  detalle,
  logo,
  alCambiar,
}: {
  fondo: 'claro' | 'oscuro';
  titulo: string;
  detalle: string;
  logo: LogoVista;
  alCambiar: () => void;
}) {
  const archivo = useRef<HTMLInputElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const id = `t-logo-${fondo}`;

  async function alSubir(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setOcupado(true);
    setError(null);
    setOk(null);
    const r = await subir({ tipo: 'marca', fondo, archivo: f });
    setOcupado(false);
    if (archivo.current) archivo.current.value = '';
    if (r.error) {
      setError(r.error);
      return;
    }
    setOk('Logo cambiado en toda la web.');
    alCambiar();
  }

  async function quitar() {
    setOcupado(true);
    setError(null);
    setOk(null);
    const r = await accion({ accion: 'quitarMarca', fondo });
    setOcupado(false);
    if (r.error) setError(r.error);
    else setOk(fondo === 'claro' ? 'Volvió la marca de texto.' : 'La franja azul quedó sin logo.');
    alCambiar();
  }

  return (
    <section aria-labelledby={id} data-fondo={fondo}>
      <h2 id={id} className="text-2xl">
        {titulo}
      </h2>
      <p className="mt-1 text-sm text-gris">{detalle}</p>
      {fondo === 'claro' ? (
        <div className="mt-5 space-y-px">
          <div className="flex h-24 items-center border border-linea bg-white px-6">
            <Vista logo={logo} claro={false} />
          </div>
          <div className="flex h-24 items-center border border-linea bg-niebla px-6">
            <Vista logo={logo} claro={false} />
          </div>
        </div>
      ) : (
        <div className="mt-5 flex h-24 items-center bg-marino px-6">
          {logo ? <Vista logo={logo} claro /> : <span className="text-sm text-white/70">Sin logo</span>}
        </div>
      )}
      <div className="mt-4 space-y-3">
        <Aviso texto={error} />
        <Aviso texto={ok} tipo="ok" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className={`boton cursor-pointer ${ocupado ? 'pointer-events-none opacity-60' : ''}`}>
          {logo ? 'Cambiar logo' : 'Subir logo'}
          <input
            ref={archivo}
            type="file"
            name={`logo-${fondo}`}
            accept="image/svg+xml,image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={ocupado}
            onChange={alSubir}
          />
        </label>
        {logo && (
          <BotonConfirmar
            texto={fondo === 'claro' ? 'Volver a la marca de texto' : 'Quitar este logo'}
            confirmar="Sí, quitarlo"
            disabled={ocupado}
            onConfirmar={quitar}
          />
        )}
      </div>
    </section>
  );
}

function Vista({ logo, claro }: { logo: LogoVista; claro: boolean }) {
  if (logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo.src} alt="Logo actual" width={logo.w} height={logo.h} className="h-8 w-auto max-w-[180px] object-contain" />;
  }
  return (
    <span className={`text-2xl font-extrabold tracking-tight ${claro ? 'text-white' : 'text-marino'}`}>
      FORAX<span className={claro ? 'text-white/60' : 'text-azul'}>.</span>
    </span>
  );
}
