import { redirect } from 'next/navigation';
import { SeccionLogos } from '@/components/intranet/SeccionLogos';
import { clientes, leerContenido } from '@/lib/contenido';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Logos() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  return (
    <SeccionLogos
      logos={leerContenido().logos}
      clientes={clientes()
        .map((x) => x.cliente)
        .sort((a, b) => a.localeCompare(b, 'es'))}
    />
  );
}
