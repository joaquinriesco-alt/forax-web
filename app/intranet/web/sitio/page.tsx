import { redirect } from 'next/navigation';
import { EditorSitio } from '@/components/intranet/EditorSitio';
import { datosSitio } from '@/lib/contenido';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Sitio() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  return (
    <>
      <h1 className="text-3xl md:text-4xl">Logo y contacto</h1>
      <p className="mb-10 mt-2 max-w-2xl text-gris">Se cambian aquí y se actualizan en toda la web al guardar.</p>
      <EditorSitio sitio={datosSitio()} />
    </>
  );
}
