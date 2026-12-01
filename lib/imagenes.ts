// Procesamiento de imágenes subidas desde la intranet. Solo servidor.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { DATA_DIR } from './contenido';
import type { Foto } from './obras';

const ANCHOS = [480, 960, 1600];
const MAXIMO = 2400; // nunca se guarda una foto más ancha que esto

export function nuevoId(): string {
  return crypto.randomBytes(5).toString('hex');
}

/**
 * Guarda una foto de obra en varios anchos (webp), más su versión 4:5 para redes.
 * Gira la foto según el EXIF del teléfono y borra los datos EXIF (ubicación incluida).
 */
export async function guardarFoto(slug: string, archivo: Buffer): Promise<Foto> {
  const base = sharp(archivo, { failOn: 'none' }).rotate();
  const meta = await base.metadata();
  // Con .rotate() las dimensiones finales se invierten si la foto venía girada 90°.
  const girada = (meta.orientation ?? 1) >= 5;
  const w = (girada ? meta.height : meta.width) ?? 0;
  const h = (girada ? meta.width : meta.height) ?? 0;
  if (!w || !h) throw new Error('No se pudo leer la imagen.');
  if (w < 600 && h < 600) throw new Error('La foto es muy chica. Usa una de al menos 600 px.');

  const id = nuevoId();
  const carpeta = path.join(DATA_DIR, 'fotos', slug);
  fs.mkdirSync(carpeta, { recursive: true });

  const anchos = ANCHOS.filter((a) => a <= w);
  const mayor = Math.min(w, MAXIMO);
  if (!anchos.length || mayor - anchos[anchos.length - 1] > 120) anchos.push(mayor);

  for (const a of anchos) {
    await sharp(archivo, { failOn: 'none' })
      .rotate()
      .resize({ width: a })
      .webp({ quality: 80 })
      .toFile(path.join(carpeta, `${id}-${a}.webp`));
  }

  fs.mkdirSync(path.join(DATA_DIR, 'posts'), { recursive: true });
  await sharp(archivo, { failOn: 'none' })
    .rotate()
    .resize(1080, 1350, { fit: 'cover', position: sharp.strategy.attention })
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(path.join(DATA_DIR, 'posts', `${slug}-${id}.jpg`));

  return { id, w, h, anchos };
}

/** Imagen para compartir el link (1200x630), hecha desde la foto más grande guardada. */
export async function asegurarOg(slug: string, foto: Foto) {
  const destino = path.join(DATA_DIR, 'og', `${slug}-${foto.id}.jpg`);
  if (fs.existsSync(destino)) return;
  const origen = path.join(DATA_DIR, 'fotos', slug, `${foto.id}-${foto.anchos[foto.anchos.length - 1]}.webp`);
  if (!fs.existsSync(origen)) return;
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  await sharp(origen)
    .resize(1200, 630, { fit: 'cover', position: sharp.strategy.attention })
    .jpeg({ quality: 85, mozjpeg: true })
    .toFile(destino);
}

export function borrarFoto(slug: string, foto: Foto) {
  const archivos = [
    ...foto.anchos.map((a) => path.join(DATA_DIR, 'fotos', slug, `${foto.id}-${a}.webp`)),
    path.join(DATA_DIR, 'posts', `${slug}-${foto.id}.jpg`),
    path.join(DATA_DIR, 'og', `${slug}-${foto.id}.jpg`),
  ];
  for (const a of archivos) fs.rmSync(a, { force: true });
}

// ------------------------------------------------------------------ logos

const GRIS = [107, 114, 128]; // el mismo gris de los logos actuales
const AREA = 5600; // px² en pantalla: todos los logos pesan parecido
const MAX_W = 156;
const MAX_H = 54;

/**
 * Convierte cualquier logo (color, con o sin fondo) en una silueta gris sobre fondo transparente,
 * recortada y con el mismo peso visual que el resto. Devuelve el archivo y su tamaño en pantalla.
 */
export async function guardarLogo(slugLogo: string, archivo: Buffer) {
  const { data, info } = await sharp(archivo, { failOn: 'none' })
    .rotate()
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const px = W * H;

  // ¿Trae transparencia propia? Entonces la forma del logo es su canal alfa.
  let transparentes = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 128) transparentes++;
  const usaAlfa = transparentes / px > 0.02;

  // Si no, el fondo es el color de las esquinas y la forma es todo lo que se aleja de ese color.
  let fondo = [255, 255, 255];
  if (!usaAlfa) {
    const muestras: number[][] = [];
    for (const [x0, y0] of [[0, 0], [W - 6, 0], [0, H - 6], [W - 6, H - 6]]) {
      for (let y = Math.max(0, y0); y < Math.min(H, y0 + 6); y++) {
        for (let x = Math.max(0, x0); x < Math.min(W, x0 + 6); x++) {
          const i = (y * W + x) * 4;
          muestras.push([data[i], data[i + 1], data[i + 2]]);
        }
      }
    }
    fondo = [0, 1, 2].map((c) => muestras.map((m) => m[c]).sort((a, b) => a - b)[Math.floor(muestras.length / 2)]);
  }

  const salida = Buffer.alloc(px * 4);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let p = 0; p < px; p++) {
    const i = p * 4;
    let a: number;
    if (usaAlfa) {
      a = data[i + 3];
    } else {
      const d = Math.max(Math.abs(data[i] - fondo[0]), Math.abs(data[i + 1] - fondo[1]), Math.abs(data[i + 2] - fondo[2]));
      a = Math.max(0, Math.min(255, Math.round(((d - 18) * 255) / 42)));
    }
    salida[i] = GRIS[0];
    salida[i + 1] = GRIS[1];
    salida[i + 2] = GRIS[2];
    salida[i + 3] = a;
    if (a > 100) {
      const x = p % W, y = Math.floor(p / W);
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) throw new Error('No se encontró el logo en la imagen. Prueba con un PNG sin fondo.');

  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  const r = cw / ch;
  let h = Math.sqrt(AREA / r);
  let w = r * h;
  const k = Math.min(1, MAX_W / w, MAX_H / h);
  w = Math.round(w * k);
  h = Math.round(h * k);

  const archivoNombre = `${slugLogo}-${nuevoId()}.png`; // nombre nuevo en cada subida: sin caché vieja
  fs.mkdirSync(path.join(DATA_DIR, 'logos'), { recursive: true });
  await sharp(salida, { raw: { width: W, height: H, channels: 4 } })
    .extract({ left: x0, top: y0, width: cw, height: ch })
    .resize(w * 2, h * 2)
    .png({ compressionLevel: 9 })
    .toFile(path.join(DATA_DIR, 'logos', archivoNombre));

  return { archivo: archivoNombre, w, h };
}

export function borrarLogo(archivo: string) {
  fs.rmSync(path.join(DATA_DIR, 'logos', path.basename(archivo)), { force: true });
}

// ------------------------------------------------------------------ logo de la empresa

const ALTO_MARCA = 160; // px; en pantalla se ve a 28-32 px, así queda nítido en pantallas retina

/**
 * Logo de FORAX, en su versión para fondo claro o para fondo oscuro. Acepta SVG, PNG, JPG o WebP y
 * guarda un PNG con los colores originales, sin márgenes. Si la imagen no trae transparencia y sus
 * cuatro esquinas son del mismo color (blanco, negro, azul...), ese fondo pasa a transparente.
 */
export async function guardarMarca(archivo: Buffer, fondo: 'claro' | 'oscuro' = 'claro') {
  const esSvg = /<svg[\s>]/i.test(archivo.subarray(0, 4096).toString('utf8'));
  let img = sharp(archivo, { failOn: 'none', density: esSvg ? 600 : undefined }).rotate();
  const meta = await img.metadata().catch(() => null);
  if (!meta?.width || !meta?.height) throw new Error('El archivo no es una imagen.');
  img = img.ensureAlpha();
  const { data, info } = await img
    .resize({ width: 3000, height: 3000, fit: 'inside', withoutEnlargement: true })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;

  let transparentes = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 128) transparentes++;
  if (transparentes / (W * H) < 0.02) {
    // Sin transparencia: si las esquinas son de un mismo color, ese color de fondo se vuelve transparente.
    const esquinas = [0, W - 1, (H - 1) * W, H * W - 1].map((p) => [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]]);
    const f = [0, 1, 2].map((k) => esquinas.map((c) => c[k]).sort((a, b) => a - b)[1]);
    const lejos = (c: number[]) => Math.max(...c.map((v, k) => Math.abs(v - f[k])));
    if (esquinas.every((c) => lejos(c) <= 24)) {
      for (let i = 0; i < data.length; i += 4) {
        const d = lejos([data[i], data[i + 1], data[i + 2]]);
        if (d < 40) data[i + 3] = d <= 16 ? 0 : Math.round(((d - 16) * 255) / 24);
      }
    }
  }

  const recortada = await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 10 })
    .png()
    .toBuffer({ resolveWithObject: true })
    .catch(() => {
      throw new Error('No se encontró el logo en la imagen. Prueba con un PNG sin fondo.');
    });
  if (recortada.info.height < 24 && !esSvg) throw new Error('La imagen es muy chica. Sube el logo de al menos 100 px de alto, o en SVG.');

  const alto = Math.min(ALTO_MARCA, recortada.info.height * (esSvg ? 10 : 1));
  const salida = await sharp(recortada.data)
    .resize({ height: alto, width: alto * 8, fit: 'inside' })
    .png({ compressionLevel: 9 })
    .toBuffer({ resolveWithObject: true });
  const proporcion = salida.info.width / salida.info.height;
  if (proporcion > 10 || proporcion < 0.5) throw new Error('El logo tiene una forma muy rara para el encabezado. Recórtalo dejando solo la marca.');

  const id = crypto.randomBytes(4).toString('hex');
  const nombre = `logo-${fondo}-${id}.png`;
  fs.mkdirSync(path.join(DATA_DIR, 'marca'), { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, 'marca', nombre), salida.data);
  return { archivo: nombre, w: salida.info.width, h: salida.info.height };
}

export function borrarMarca(archivo: string) {
  fs.rmSync(path.join(DATA_DIR, 'marca', path.basename(archivo)), { force: true });
}
