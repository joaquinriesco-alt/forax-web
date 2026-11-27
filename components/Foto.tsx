import { fotoSrc, fotoSrcSet, type Foto as TFoto } from '@/lib/obras';

type Props = {
  slug: string;
  foto: TFoto;
  alt: string;
  /** Ancho que ocupa la foto en pantalla, en sintaxis `sizes`. */
  sizes: string;
  prioridad?: boolean;
  className?: string;
};

export function Foto({ slug, foto, alt, sizes, prioridad = false, className }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fotoSrc(slug, foto, 960)}
      srcSet={fotoSrcSet(slug, foto)}
      sizes={sizes}
      width={foto.w}
      height={foto.h}
      alt={alt}
      loading={prioridad ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={prioridad ? 'high' : undefined}
      className={className}
    />
  );
}
