// PDF y fotos originales de las noticias del radar. Viven en DATA_DIR/radar-adjuntos y solo
// se abren con sesión (ruta /api/intranet/radar/adjunto). Solo servidor.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { DATA_DIR } from './contenido';

const CARPETA = path.join(DATA_DIR, 'radar-adjuntos');
export const ARCHIVO_ADJUNTO = /^[\w-]{6,40}\.(pdf|jpg)$/;

export type TipoArchivo = 'pdf' | 'imagen';

/** Qué es el archivo según sus primeros bytes (no según el nombre ni lo que dice el navegador). */
export async function tipoDe(b: Buffer): Promise<TipoArchivo | null> {
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return 'pdf';
  try {
    const m = await sharp(b, { failOn: 'none' }).metadata();
    return m.width && m.height ? 'imagen' : null;
  } catch {
    return null;
  }
}

/**
 * Guarda el original. Los PDF quedan tal cual; las fotos pasan a JPG (girada según la cámara y
 * hasta 2.400 px de ancho) para que pesen poco y abran en cualquier teléfono.
 */
export async function guardarAdjunto(b: Buffer, tipo: TipoArchivo): Promise<{ archivo: string; bytes: number }> {
  fs.mkdirSync(CARPETA, { recursive: true });
  const archivo = `${crypto.randomBytes(9).toString('base64url')}.${tipo === 'pdf' ? 'pdf' : 'jpg'}`;
  const datos =
    tipo === 'pdf'
      ? b
      : await sharp(b, { failOn: 'none' }).rotate().resize({ width: 2400, withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  const destino = path.join(CARPETA, archivo);
  fs.writeFileSync(`${destino}.tmp`, datos);
  fs.renameSync(`${destino}.tmp`, destino);
  return { archivo, bytes: datos.length };
}

export function rutaAdjunto(archivo: string): string | null {
  if (!ARCHIVO_ADJUNTO.test(archivo)) return null;
  const p = path.join(CARPETA, archivo);
  return fs.existsSync(p) ? p : null;
}

export function borrarAdjuntos(archivos: string[]) {
  for (const a of archivos) {
    const p = rutaAdjunto(a);
    if (p) fs.rmSync(p, { force: true });
  }
}
