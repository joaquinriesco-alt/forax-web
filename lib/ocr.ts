// Texto de una foto o captura de pantalla (OCR en español, sin salir del servidor).
// Usa tesseract.js con el idioma que viene en node_modules/@tesseract.js-data/spa. Solo servidor.
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';

const IDIOMA = path.join(process.cwd(), 'node_modules', '@tesseract.js-data', 'spa', '4.0.0_best_int');
const CACHE = path.join(os.tmpdir(), 'forax-ocr');

// Una foto a la vez: el OCR ocupa harta memoria y el servidor es uno solo.
let cola: Promise<unknown> = Promise.resolve();

export function textoDeImagen(b: Buffer): Promise<{ texto: string; confianza: number }> {
  const tarea = cola.then(() => leer(b));
  cola = tarea.catch(() => undefined);
  return tarea;
}

async function leer(b: Buffer) {
  const img = sharp(b, { failOn: 'none' }).rotate().grayscale();
  const { width = 0 } = await img.metadata();
  const { channels } = await img.clone().stats();
  // Captura en modo oscuro: se invierte para que quede letra oscura sobre fondo claro.
  const oscura = (channels[0]?.mean ?? 255) < 110;
  let p = img.clone();
  if (width > 2200) p = p.resize({ width: 2200 });
  else if (width > 0 && width < 1000) p = p.resize({ width: 1400 });
  if (oscura) p = p.negate({ alpha: false });
  const entrada = await p.normalize().png().toBuffer();

  const w = await createWorker('spa', 1, { langPath: IDIOMA, cachePath: CACHE, gzip: true });
  try {
    const { data } = await w.recognize(entrada);
    return { texto: data.text ?? '', confianza: Math.round(data.confidence ?? 0) };
  } finally {
    await w.terminate();
  }
}
