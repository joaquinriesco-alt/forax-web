import { logoSrc, type Logo } from '@/lib/obras';

/** Muro de logos de clientes. Los archivos ya vienen en gris y con el mismo peso visual. */
export function Logos({ lista, angosto = false }: { lista: Logo[]; angosto?: boolean }) {
  return (
    <ul className={angosto ? 'logos logos-angosto' : 'logos'}>
      {lista.map((l) => (
        <li key={l.slug}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoSrc(l)} width={l.w} height={l.h} alt={l.nombre} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
}

/** Una fila de logos que pasa sola. Se detiene al pasar el mouse y con "reducir movimiento". */
export function CintaLogos({ lista }: { lista: Logo[] }) {
  const doble = [...lista, ...lista]; // la segunda vuelta hace el empalme sin salto
  return (
    <div className="cinta" role="region" aria-label="Logos de clientes">
      <ul className="cinta-pista">
        {doble.map((l, i) => {
          const copia = i >= lista.length;
          return (
            <li key={`${l.slug}-${i}`} aria-hidden={copia || undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoSrc(l)}
                width={l.w}
                height={l.h}
                alt={copia ? '' : l.nombre}
                decoding="async"
                style={{ '--w': `${l.w}px` } as React.CSSProperties}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
