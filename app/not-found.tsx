import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export default function NoEncontrada() {
  return (
    <>
    <Header />
    <main id="contenido">
    <section className="pagina py-24 md:py-32">
      <h1 className="t-display">Esta página no existe.</h1>
      <p className="t-bajada mt-6">Puede que el enlace esté mal escrito o que la página se haya movido.</p>
      <div className="mt-8 flex flex-wrap gap-x-7 gap-y-4">
        <Link href="/" className="boton">
          Ir al inicio
        </Link>
        <Link href="/obras/" className="enlace self-center">
          Ver las obras
        </Link>
      </div>
    </section>
    </main>
    <Footer />
    </>
  );
}
