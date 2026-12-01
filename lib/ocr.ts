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
    const { data } = await w.recognize(entrada, {}, { text: true, blocks: true });
    const porBloques = data.blocks?.length ? textoPorTamano(data.blocks as Bloque[]) : '';
    return { texto: porBloques || data.text || '', confianza: Math.round(data.confidence ?? 0) };
  } finally {
    await w.terminate();
  }
}

type Bloque = { paragraphs: { lines: { text: string; words: { symbols?: { text: string; bbox: { y0: number; y1: number } }[] }[] }[] }[] };

// Letras sin palos ni colas: su alto es el tamaño de la letra, venga o no una "g" o una "l" en la línea.
const SIN_PALOS = new Set('acemnorsuvwxz');

function altoDeLetra(l: Bloque['paragraphs'][number]['lines'][number]): number {
  const altos = l.words
    .flatMap((w) => w.symbols ?? [])
    .filter((s) => SIN_PALOS.has(s.text))
    .map((s) => s.bbox.y1 - s.bbox.y0)
    .sort((a, b) => a - b);
  return altos.length >= 3 ? altos[Math.floor(altos.length / 2)] : 0;
}

/**
 * Texto con un párrafo por bloque de Tesseract y, además, un corte donde cambia el tamaño de la
 * letra. En el DF el titular va pegado a la bajada, sin espacio, y Tesseract los junta en un solo
 * párrafo; la letra del titular es 1,5 veces más grande.
 */
function textoPorTamano(bloques: Bloque[]): string {
  const salida: string[] = [];
  for (const b of bloques) {
    for (const p of b.paragraphs) {
      let lineas: string[] = [];
      let anterior = 0;
      for (const l of p.lines) {
        const t = l.text.trim();
        if (!t) continue;
        const alto = altoDeLetra(l);
        if (anterior && alto && Math.max(alto, anterior) / Math.min(alto, anterior) > 1.25 && lineas.length) {
          salida.push(lineas.join('\n'));
          lineas = [];
        }
        lineas.push(t);
        if (alto) anterior = alto;
      }
      if (lineas.length) salida.push(lineas.join('\n'));
    }
  }
  return salida.join('\n\n');
}
