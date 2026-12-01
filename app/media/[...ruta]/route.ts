// Sirve las imágenes guardadas en la carpeta de datos (fotos, logos, og, posts, marca).
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, leerContenido } from '@/lib/contenido';

export const dynamic = 'force-dynamic';

const TIPOS: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
};
const CARPETAS = new Set(['fotos', 'logos', 'og', 'posts', 'marca']);

export function GET(_req: Request, { params }: { params: { ruta: string[] } }) {
  leerContenido(); // la primera visita crea la carpeta de datos si falta
  const partes = params.ruta;
  if (!partes.length || !CARPETAS.has(partes[0]) || partes.some((p) => !/^[a-z0-9][a-z0-9._-]*$/i.test(p) || p.includes('..'))) {
    return new Response('No encontrado', { status: 404 });
  }
  const archivo = path.join(DATA_DIR, ...partes);
  const tipo = TIPOS[path.extname(archivo).toLowerCase()];
  if (!tipo || !archivo.startsWith(DATA_DIR + path.sep) || !fs.existsSync(archivo)) {
    return new Response('No encontrado', { status: 404 });
  }
  return new Response(fs.readFileSync(archivo), {
    headers: {
      'Content-Type': tipo,
      // Cada archivo tiene un nombre único: si cambia la imagen, cambia el nombre.
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
