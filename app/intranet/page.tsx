import { redirect } from 'next/navigation';
import { sesionActiva } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export default function Intranet() {
  redirect(sesionActiva() ? '/intranet/web/registro/' : '/intranet/entrar/');
}
