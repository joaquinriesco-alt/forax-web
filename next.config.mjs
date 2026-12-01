/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sitio con servidor: las páginas públicas leen el contenido que se edita en /intranet.
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: {
    // sharp y pdfkit se usan tal cual en el servidor, sin empaquetar (leen archivos propios).
    serverComponentsExternalPackages: ['sharp', 'pdfkit'],
  },
  async redirects() {
    // Rutas de la intranet v4.
    return [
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
