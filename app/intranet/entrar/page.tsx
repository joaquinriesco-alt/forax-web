import { redirect } from 'next/navigation';
import { FormEntrar } from '@/components/intranet/FormEntrar';
import { claveConfigurada, sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Entrar() {
  if (sesionActiva()) redirect('/intranet/');
  return (
    <div className="mx-auto max-w-sm py-10">
      <h1 className="text-3xl">Entrar a la intranet</h1>
      <p className="mt-2 mb-8 text-gris">Para cargar fotos de obras y logos de clientes.</p>
      <FormEntrar configurada={claveConfigurada()} />
    </div>
  );
}
