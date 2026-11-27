import type { Foto, Logo } from './tipos';

// Rutas de las imágenes guardadas. Sirven en el servidor y en el navegador.
export function fotoSrc(slug: string, f: Foto, ancho?: number): string {
  const a = ancho && f.anchos.includes(ancho) ? ancho : f.anchos[f.anchos.length - 1];
  return `/media/fotos/${slug}/${f.id}-${a}.webp`;
}

export function fotoSrcSet(slug: string, f: Foto): string {
  return f.anchos.map((a) => `/media/fotos/${slug}/${f.id}-${a}.webp ${a}w`).join(', ');
}

export function logoSrc(l: Logo): string {
  return `/media/logos/${l.archivo}`;
}

export function ogSrc(slug: string, fotoId: string): string {
  return `/media/og/${slug}-${fotoId}.jpg`;
}
