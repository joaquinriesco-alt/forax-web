import { NextResponse } from 'next/server';
import { bloqueado, claveConfigurada, claveCorrecta, COOKIE, crearToken, DURACION_SEG, ipDe, limpiarFallos, registrarFallo } from '@/lib/sesion';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const ip = ipDe(req);
  if (!claveConfigurada()) {
    return NextResponse.json({ error: 'La intranet no tiene clave configurada (variable ADMIN_PASSWORD, mínimo 8 caracteres).' }, { status: 503 });
  }
  if (bloqueado(ip)) {
    return NextResponse.json({ error: 'Demasiados intentos. Espera 15 minutos.' }, { status: 429 });
  }
  const { clave } = (await req.json().catch(() => ({}))) as { clave?: string };
  if (typeof clave !== 'string' || !claveCorrecta(clave)) {
    registrarFallo(ip);
    return NextResponse.json({ error: 'Clave incorrecta. Toca Mostrar para revisar lo que quedó escrito.' }, { status: 401 });
  }
  limpiarFallos(ip);
  const res = NextResponse.json({ ok: true });
  const https = (req.headers.get('x-forwarded-proto') ?? new URL(req.url).protocol.replace(':', '')) === 'https';
  res.cookies.set(COOKIE, crearToken(), {
    httpOnly: true,
    sameSite: 'strict',
    secure: https,
    path: '/',
    maxAge: DURACION_SEG,
  });
  return res;
}
