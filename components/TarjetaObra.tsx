import Link from 'next/link';
import { miles, type Destacada } from '@/lib/obras';
import { Foto } from './Foto';

export function TarjetaObra({ obra, sizes }: { obra: Destacada; sizes: string }) {
  return (
    <Link href={`/obras/${obra.slug}/`} className="group block">
      <div className="aspect-[4/5] overflow-hidden bg-niebla">
        <Foto
          slug={obra.slug}
          foto={obra.fotos[0]}
          alt={`${obra.titulo}, ${obra.cliente}`}
          sizes={sizes}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
        />
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-4 md:mt-4">
        <h3 className="text-base font-medium leading-snug tracking-normal group-hover:text-azul md:text-lg">{obra.titulo}</h3>
        <span className="hidden shrink-0 text-gris tabular-nums md:inline">{obra.anio}</span>
      </div>
      <p className="mt-1 text-sm text-gris md:text-[0.9375rem]">
        <span className="md:hidden">
          {obra.cliente.replace(/\.$/, '')}, {obra.anio}.
          <br />
          {miles(obra.m2)} m², {obra.comuna}.
        </span>
        <span className="hidden md:inline">
          {obra.cliente.replace(/\.$/, '')}. {miles(obra.m2)} m², {obra.comuna}.
        </span>
      </p>
    </Link>
  );
}
