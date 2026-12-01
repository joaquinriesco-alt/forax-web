'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { formatearTelefono, normalizarWhatsapp, type DatosSitio } from '@/lib/sitio';
import { accion, subir } from './api';
import { Aviso, BotonConfirmar } from './ui';

export function EditorSitio({ sitio }: { sitio: DatosSitio }) {
  const router = useRouter();
  const [, refrescar] = useTransition();
  const archivo = useRef<HTMLInputElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [errorLogo, setErrorLogo] = useState<string | null>(null);
  const [okLogo, setOkLogo] = useState<string | null>(null);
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

  async function subirLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setOcupado(true);
    setErrorLogo(null);
    setOkLogo(null);
    const r = await subir({ tipo: 'marca', archivo: f });
    setOcupado(false);
    if (archivo.current) archivo.current.value = '';
    if (r.error) {
      setErrorLogo(r.error);
      return;
    }
    setOkLogo('Logo cambiado en toda la web.');
    refrescar(() => router.refresh());
  }

  async function quitarLogo() {
    setOcupado(true);
    setErrorLogo(null);
    setOkLogo(null);
    const r = await accion({ accion: 'quitarMarca' });
    setOcupado(false);
    if (r.error) setErrorLogo(r.error);
    else setOkLogo('Volvió la marca de texto.');
    refrescar(() => router.refresh());
  }

  return (
    <div className="grid gap-14 md:grid-cols-12">
      <section aria-labelledby="t-logo" className="md:col-span-5">
        <h2 id="t-logo" className="text-2xl">
          Logo de FORAX
        </h2>
        <p className="mt-1 text-sm text-gris">Sale en el encabezado y el pie de la web, en la intranet y en el PDF del registro.</p>
        <div className="mt-5 space-y-px">
          <div className="flex h-24 items-center border border-linea bg-white px-6">
            <Vista sitio={sitio} />
          </div>
          <div className="flex h-24 items-center border border-linea bg-niebla px-6">
            <Vista sitio={sitio} />
          </div>
        </div>
        <p className="mt-2 text-sm text-gris">Así se ve sobre blanco (encabezado) y sobre gris (pie).</p>
        <div className="mt-5 space-y-3">
          <Aviso texto={errorLogo} />
          <Aviso texto={okLogo} tipo="ok" />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <label className={`boton cursor-pointer ${ocupado ? 'pointer-events-none opacity-60' : ''}`}>
            {sitio.logo ? 'Cambiar logo' : 'Subir logo'}
            <input
              ref={archivo}
              type="file"
              name="logo"
              accept="image/svg+xml,image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={ocupado}
              onChange={subirLogo}
            />
          </label>
          {sitio.logo && <BotonConfirmar texto="Volver a la marca de texto" confirmar="Sí, quitar el logo" disabled={ocupado} onConfirmar={quitarLogo} />}
        </div>
        <p className="mt-3 text-sm text-gris">
          SVG o PNG sin fondo es lo mejor. Un JPG con fondo blanco también sirve: el blanco se vuelve transparente. Se recortan solos los
          márgenes.
        </p>
      </section>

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

function Vista({ sitio }: { sitio: DatosSitio }) {
  if (sitio.logo && sitio.logoSrc) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={sitio.logoSrc} alt="Logo actual" width={sitio.logo.w} height={sitio.logo.h} className="h-8 w-auto max-w-[180px] object-contain" />;
  }
  return (
    <span className="text-2xl font-extrabold tracking-tight text-marino">
      FORAX<span className="text-azul">.</span>
    </span>
  );
}
