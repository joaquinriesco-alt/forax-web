'use client';

import { useEffect, useState } from 'react';

/** Botón de dos pasos para acciones que no se pueden deshacer: primero pide confirmar. */
export function BotonConfirmar({
  texto,
  confirmar,
  onConfirmar,
  disabled,
  className = 'btn-peligro',
}: {
  texto: string;
  confirmar: string;
  onConfirmar: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const [armado, setArmado] = useState(false);
  useEffect(() => {
    if (!armado) return;
    const t = setTimeout(() => setArmado(false), 4000);
    return () => clearTimeout(t);
  }, [armado]);
  return (
    <button
      type="button"
      disabled={disabled}
      className={armado ? 'btn-peligro-activo' : className}
      onClick={() => (armado ? (setArmado(false), onConfirmar()) : setArmado(true))}
    >
      {armado ? confirmar : texto}
    </button>
  );
}

export function Aviso({ texto, tipo = 'error' }: { texto: string | null; tipo?: 'error' | 'ok' }) {
  if (!texto) return null;
  return (
    <p role={tipo === 'error' ? 'alert' : 'status'} className={tipo === 'error' ? 'aviso-error' : 'aviso-ok'}>
      {texto}
    </p>
  );
}
