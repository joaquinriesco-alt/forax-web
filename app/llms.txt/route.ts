// Resumen del sitio para buscadores con IA. El contacto sale de la intranet.
import { datosSitio } from '@/lib/contenido';

export const dynamic = 'force-dynamic';

export function GET() {
  const s = datosSitio();
  const texto = `# FORAX

> Constructora chilena de habilitaciones. Desde 1985 entrega oficinas corporativas,
> sucursales bancarias y locales comerciales para bancos, estudios de abogados,
> empresas de telecomunicaciones y marcas de retail. Trabaja solo para empresas.

## Qué hace
- Habilitación y remodelación de oficinas corporativas
- Habilitación y remodelación de sucursales bancarias
- Habilitación de locales comerciales y tiendas

## Páginas
- https://forax.cl/ — Inicio
- https://forax.cl/obras/ — Obras con fotos y registro completo de obras desde 1985
- https://forax.cl/registro/ — Registro de obras (también en PDF)
- https://forax.cl/servicios/ — Servicios
- https://forax.cl/servicios/oficinas-corporativas/
- https://forax.cl/servicios/sucursales-bancarias/
- https://forax.cl/servicios/locales-comerciales/
- https://forax.cl/quienes-somos/ — Historia y forma de trabajo
- https://forax.cl/contacto/ — Contacto

## Contacto
- Correo: ${s.email}
- WhatsApp: ${s.telefono}
`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' } });
}
