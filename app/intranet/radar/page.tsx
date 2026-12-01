import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Radar } from '@/components/intranet/Radar';
import { iaConfigurada } from '@/lib/ia';
import { hoySantiago, leerRadar } from '@/lib/radar';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Radar comercial' };

export default function PaginaRadar() {
  if (!sesionActiva()) redirect('/intranet/entrar/');
  return <Radar inicial={leerRadar()} hoy={hoySantiago()} ia={iaConfigurada()} />;
}
