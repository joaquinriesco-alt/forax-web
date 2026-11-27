'use client';

export function BotonSalir() {
  return (
    <button
      type="button"
      className="text-[0.9375rem] hover:text-azul"
      onClick={async () => {
        await fetch('/api/intranet/salir/', { method: 'POST' }).catch(() => undefined);
        window.location.href = '/intranet/entrar/';
      }}
    >
      Salir
    </button>
  );
}
