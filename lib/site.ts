// Datos del sitio en un solo lugar. Cambiar aquí cambia todas las páginas.
export const SITIO = {
  nombre: 'FORAX',
  url: 'https://forax.cl',
  titulo: 'FORAX | Habilitación de oficinas, sucursales bancarias y locales comerciales',
  descripcion:
    'Constructora chilena de habilitaciones. Desde 1985 entregamos oficinas corporativas, sucursales bancarias y locales comerciales para bancos, estudios de abogados y marcas de retail.',
  telefono: '+56 9 9218 0727',
  telefonoHref: 'tel:+56992180727',
  email: 'contacto@forax.cl',
  whatsapp: 'https://wa.me/56992180727',
  agenda: 'https://calendly.com/jrb-forax/30min',
  linkedin: 'https://www.linkedin.com/company/forax',
  instagram: 'https://www.instagram.com/foraxcl',
  fundacion: 1985,
  /** Años que comunica la marca ("40 años"). */
  trayectoria: 40,
  pdfRegistro: '/descargas/FORAX-registro-de-obras.pdf',
} as const;

export const NAV = [
  { href: '/obras/', texto: 'Obras' },
  { href: '/servicios/', texto: 'Servicios' },
  { href: '/quienes-somos/', texto: 'Quiénes somos' },
] as const;
