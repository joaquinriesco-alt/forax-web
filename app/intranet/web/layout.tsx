import { Menu } from '@/components/intranet/Menu';

export default function LayoutWeb({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Menu
        etiqueta="Web"
        clase="menu-secundario"
        items={[
          { href: '/intranet/web/registro/', texto: 'Registro de obras' },
          { href: '/intranet/web/fichas/', texto: 'Fichas con fotos' },
          { href: '/intranet/web/portada/', texto: 'Portada' },
          { href: '/intranet/web/logos/', texto: 'Logos' },
        ]}
      />
      <div className="mt-10">{children}</div>
    </>
  );
}
