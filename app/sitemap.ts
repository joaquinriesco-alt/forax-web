import type { MetadataRoute } from 'next';
import { servicios } from '@/lib/obras';
import { destacadas } from '@/lib/contenido';
import { SITIO } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const u = (ruta: string, prioridad: number) => ({ url: `${SITIO.url}${ruta}`, priority: prioridad });
  return [
    u('/', 1),
    u('/obras/', 0.9),
    u('/servicios/', 0.8),
    ...servicios.map((s) => u(`/servicios/${s.slug}/`, 0.8)),
    ...destacadas().map((o) => u(`/obras/${o.slug}/`, 0.7)),
    u('/registro/', 0.6),
    u('/quienes-somos/', 0.6),
    u('/contacto/', 0.6),
  ];
}
