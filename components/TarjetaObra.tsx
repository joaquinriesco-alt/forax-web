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
      <div className="mt-4 flex items-baseline justify-between gap-4">
        <h3 className="text-lg font-medium leading-snug tracking-normal group-hover:text-azul">{obra.titulo}</h3>
        <span className="shrink-0 text-gris tabular-nums">{obra.anio}</span>
      </div>
      <p className="mt-1 text-[0.9375rem] text-gris">
        {obra.cliente.replace(/\.$/, '')}. {miles(obra.m2)} m², {obra.comuna}.
      </p>
    </Link>
  );
}
