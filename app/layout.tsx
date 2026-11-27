import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/outfit';
import './globals.css';
import { SITIO } from '@/lib/site';
import { portada } from '@/lib/contenido';
import { ogSrc } from '@/lib/obras';

const base: Metadata = {
  metadataBase: new URL(SITIO.url),
  title: { default: SITIO.titulo, template: '%s | FORAX' },
  description: SITIO.descripcion,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'es_CL',
    siteName: 'FORAX',
    title: SITIO.titulo,
    description: SITIO.descripcion,
    url: SITIO.url,
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
};

export function generateMetadata(): Metadata {
  const p = portada();
  if (!p) return base;
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [{ url: ogSrc(p.obra.slug, p.foto.id), width: 1200, height: 630 }] },
  };
}

export const viewport: Viewport = { themeColor: '#ffffff' };

const organizacion = {
  '@context': 'https://schema.org',
  '@type': 'GeneralContractor',
  name: 'FORAX',
  url: SITIO.url,
  description: SITIO.descripcion,
  foundingDate: String(SITIO.fundacion),
  telephone: SITIO.telefono,
  email: SITIO.email,
  areaServed: { '@type': 'Country', name: 'Chile' },
  address: { '@type': 'PostalAddress', addressLocality: 'Santiago', addressCountry: 'CL' },
  sameAs: [SITIO.linkedin, SITIO.instagram],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CL">
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizacion) }} />
      </body>
    </html>
  );
}
