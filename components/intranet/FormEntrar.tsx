'use client';

import { useState } from 'react';
import { Aviso } from './ui';

export function FormEntrar({ configurada }: { configurada: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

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
      <label className="block">
        <span className="text-sm text-gris">Clave</span>
        <input
          name="clave"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          className="campo mt-1"
        />
      </label>
      <Aviso texto={error} />
      <button type="submit" disabled={enviando} className="boton w-full">
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}
