/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sitio con servidor: las páginas públicas leen el contenido que se edita en /intranet.
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: {
    // Se usan tal cual en el servidor, sin empaquetar (leen archivos propios o arrancan workers).
    serverComponentsExternalPackages: ['sharp', 'pdfkit', 'tesseract.js', 'unpdf'],
  },
  async redirects() {
    return [
      // www.forax.cl -> forax.cl (una sola dirección para Google).
      { source: '/:path*', has: [{ type: 'host', value: 'www.forax.cl' }], destination: 'https://forax.cl/:path*', permanent: true },
      // Rutas de la web antigua (Magic Patterns), para que los links viejos no den 404.
      { source: '/proyectos/', destination: '/obras/', permanent: true },
      { source: '/proyectos/:resto*', destination: '/obras/', permanent: true },
      { source: '/nosotros/', destination: '/quienes-somos/', permanent: true },
      { source: '/admin/', destination: '/intranet/', permanent: false },
      // Rutas de la intranet v4.
      { source: '/intranet/obras/nueva/', destination: '/intranet/web/fichas/nueva/', permanent: false },
      { source: '/intranet/obras/:slug/', destination: '/intranet/web/fichas/:slug/', permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      {
        source: '/intranet/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
};
export default nextConfig;
