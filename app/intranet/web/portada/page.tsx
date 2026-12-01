import { redirect } from 'next/navigation';
import { EditorPortada } from '@/components/intranet/EditorPortada';
import { completar, leerContenido, MAX_PORTADAS } from '@/lib/contenido';
import { fotoSrc } from '@/lib/obras';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Portada() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  const c = leerContenido();
  const seleccion = c.portadas.flatMap((p) => {
    const o = c.obras.find((x) => x.slug === p.slug);
    const f = o?.fotos.find((x) => x.id === p.foto);
    if (!o || !f) return [];
    return [{ slug: o.slug, foto: f.id, src: fotoSrc(o.slug, f, 480), titulo: o.visible ? o.titulo : `${o.titulo} (oculta)` }];
  });
  const conFotos = c.obras.filter((o) => o.fotos.length > 0);
  const fichas = conFotos
    .filter((o) => o.visible)
    .map((o) => ({
      slug: o.slug,
      titulo: o.titulo,
      cliente: completar(o, c.registro).cliente.replace(/\.$/, ''),
      fotos: o.fotos.map((f) => ({ id: f.id, src: fotoSrc(o.slug, f, 480) })),
    }));
  return (
    <>
      <h1 className="text-3xl md:text-4xl">Portada del inicio</h1>
      <p className="mb-10 mt-2 max-w-2xl text-gris">
        Elige de 2 a {MAX_PORTADAS} fotos de las fichas. En el inicio van pasando con un fundido, y debajo de cada una sale el
        nombre de su obra.
      </p>
      <EditorPortada seleccion={seleccion} fichas={fichas} max={MAX_PORTADAS} ocultas={conFotos.length - fichas.length} />
    </>
  );
}
