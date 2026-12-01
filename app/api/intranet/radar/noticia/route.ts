// Subir una noticia en PDF o foto (una o varias capturas de la misma nota), con o sin texto
// o enlace pegado. Guarda los originales, saca el texto y crea la novedad. Si viene `accion`,
// la noticia queda vinculada a esa acción.
import { leerNoticia, unirPaginas } from '@/lib/noticia';
import { textoDeImagen } from '@/lib/ocr';
import { textoDePdf } from '@/lib/pdf-texto';
import { crearNovedad, ErrorRadar, hoySantiago } from '@/lib/radar';
import { borrarAdjuntos, guardarAdjunto, tipoDe } from '@/lib/radar-adjuntos';
import type { Adjunto } from '@/lib/radar-tipos';
import { verificarPedido } from '@/lib/sesion';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const MAX_ARCHIVOS = 8;
const MAX_MB = 20;
const MAX_TOTAL_MB = 60;

export async function POST(req: Request) {
  const rechazo = verificarPedido(req);
  if (rechazo) return rechazo;
  const form = await req.formData().catch(() => null);
  if (!form) return Response.json({ error: 'No llegó nada.' }, { status: 400 });
  const archivos = form.getAll('archivo').filter((x): x is File => x instanceof File && x.size > 0);
  const pegado = String(form.get('texto') ?? '').trim().slice(0, 20000);
  const accion = String(form.get('accion') ?? '').trim() || undefined;
  if (!archivos.length && !pegado) return Response.json({ error: 'Sube un PDF o una foto, o pega el enlace o el texto.' }, { status: 400 });
  if (archivos.length > MAX_ARCHIVOS) return Response.json({ error: `Máximo ${MAX_ARCHIVOS} archivos por noticia.` }, { status: 400 });
  const grande = archivos.find((a) => a.size > MAX_MB * 1024 * 1024);
  if (grande) return Response.json({ error: `${grande.name} pesa más de ${MAX_MB} MB.` }, { status: 400 });
  if (archivos.reduce((s, a) => s + a.size, 0) > MAX_TOTAL_MB * 1024 * 1024) {
    return Response.json({ error: `Entre todos pesan más de ${MAX_TOTAL_MB} MB.` }, { status: 400 });
  }

  const adjuntos: Adjunto[] = [];
  const textos: string[] = [];
  const avisos: string[] = [];
  try {
    for (const f of archivos) {
      const b = Buffer.from(await f.arrayBuffer());
      const tipo = await tipoDe(b);
      if (!tipo) throw new ErrorRadar(`${f.name}: no es un PDF ni una foto que se pueda leer.`);
      const g = await guardarAdjunto(b, tipo);
      adjuntos.push({ ...g, nombre: f.name || g.archivo, tipo });
      if (tipo === 'pdf') {
        const { texto } = await textoDePdf(b).catch(() => ({ texto: '' }));
        if (texto.replace(/\s/g, '').length < 40) avisos.push(`${f.name} no trae texto (parece escaneado): súbelo como foto o captura.`);
        textos.push(texto);
      } else {
        const { texto, confianza } = await textoDeImagen(b);
        if (texto.replace(/\s/g, '').length < 40) avisos.push(`No se pudo leer texto en ${f.name}.`);
        else if (confianza < 60) avisos.push(`${f.name} se leyó con dificultad: revisa el texto.`);
        textos.push(texto);
      }
    }
    const desdeArchivos = unirPaginas(textos);
    const entrada = [pegado, desdeArchivos].filter(Boolean).join('\n\n');
    const campos = entrada
      ? await leerNoticia(entrada, hoySantiago(), { archivo: archivos.length > 0 })
      : { titulo: archivos[0]?.name.replace(/\.\w{2,5}$/, '') ?? 'Noticia', fecha: hoySantiago() };
    if (!desdeArchivos && archivos.length && !pegado) campos.titulo = archivos[0].name.replace(/\.\w{2,5}$/, '');
    const r = await crearNovedad(campos, { adjuntos, accion });
    return Response.json({ ok: true, radar: r.radar, id: r.resultado, aviso: avisos.join(' ') || undefined });
  } catch (e) {
    borrarAdjuntos(adjuntos.map((a) => a.archivo));
    if (e instanceof ErrorRadar) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: 'No se pudo leer la noticia. Intenta de nuevo.' }, { status: 500 });
  }
}
