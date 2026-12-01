import { redirect } from 'next/navigation';
import { FormEntrar } from '@/components/intranet/FormEntrar';
import { claveConfigurada, sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Entrar() {
  if (sesionActiva()) redirect('/intranet/');
  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="text-3xl">Entrar a la intranet</h1>
      <p className="mt-2 mb-8 text-gris">Para el registro de obras, las fotos, los logos y el radar.</p>
      <FormEntrar configurada={claveConfigurada()} />
    </div>
  );
}
