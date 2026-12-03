'use client';

import { useState } from 'react';
import { Aviso } from './ui';

export function FormEntrar({ configurada }: { configurada: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [ver, setVer] = useState(false);

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    const clave = String(new FormData(e.currentTarget).get('clave') ?? '');
    try {
      const r = await fetch('/api/intranet/entrar/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clave }),
      });
      if (r.ok) {
        window.location.href = '/intranet/web/registro/';
        return;
      }
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      setError(j.error ?? 'No se pudo entrar.');
    } catch {
      setError('Sin conexión. Revisa internet e intenta de nuevo.');
    }
    setEnviando(false);
  }

  if (!configurada) {
    return (
      <Aviso texto="La intranet todavía no tiene clave. Configura la variable ADMIN_PASSWORD (mínimo 8 caracteres) y vuelve a cargar esta página." />
    );
  }

  return (
    <form onSubmit={entrar} className="space-y-5">
      <div>
        <label htmlFor="clave" className="text-sm text-gris">
          Clave
        </label>
        <div className="relative mt-1">
          <input
            id="clave"
            name="clave"
            type={ver ? 'text' : 'password'}
            autoComplete="current-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            autoFocus
            className="campo pr-24"
          />
          <button
            type="button"
            onClick={() => setVer((v) => !v)}
            aria-pressed={ver}
            aria-controls="clave"
            className="absolute inset-y-0 right-0 px-4 text-sm text-azul"
          >
            {ver ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
      </div>
      <Aviso texto={error} />
      <button type="submit" disabled={enviando} className="boton w-full">
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}
