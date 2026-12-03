// Acceso a la intranet con una sola clave (variable de entorno ADMIN_PASSWORD).
// La sesión es una cookie firmada que dura 30 días. Si cambias la clave, todas las
// sesiones abiertas se cierran solas. Solo servidor.
import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const COOKIE = 'forax_intranet';
const DURACION_MS = 30 * 24 * 60 * 60 * 1000;

function clave(): string {
  return process.env.ADMIN_PASSWORD ?? '';
}

export function claveConfigurada(): boolean {
  return clave().length >= 8;
}

const sha = (s: string) => crypto.createHash('sha256').update(s).digest();

// Se ignoran espacios al principio y al final (el teclado del celular o un gestor de
// claves a veces agrega uno) y se normalizan los acentos.
const limpia = (s: string) => s.normalize('NFC').trim();

export function claveCorrecta(intento: string): boolean {
  if (!claveConfigurada()) return false;
  return crypto.timingSafeEqual(sha(limpia(intento)), sha(limpia(clave())));
}

function firma(texto: string): string {
  return crypto.createHmac('sha256', sha(`forax-intranet:${clave()}`)).update(texto).digest('base64url');
}

export function crearToken(): string {
  const vence = String(Date.now() + DURACION_MS);
  return `${vence}.${firma(vence)}`;
}

export function tokenValido(token: string | undefined): boolean {
  if (!token || !claveConfigurada()) return false;
  const [vence, f] = token.split('.');
  if (!vence || !f || Number(vence) < Date.now()) return false;
  const esperada = Buffer.from(firma(vence));
  const recibida = Buffer.from(f);
  return esperada.length === recibida.length && crypto.timingSafeEqual(esperada, recibida);
}

export function sesionActiva(): boolean {
  return tokenValido(cookies().get(COOKIE)?.value);
}

export const DURACION_SEG = DURACION_MS / 1000;

/** Para las rutas que modifican contenido: sesión válida y pedido hecho desde el mismo sitio. */
export function verificarPedido(req: Request): Response | null {
  if (!sesionActiva()) return Response.json({ error: 'Tu sesión expiró. Vuelve a entrar.' }, { status: 401 });
  const origen = req.headers.get('origin');
  if (origen) {
    const host = new URL(origen).host;
    const permitidos = [req.headers.get('host'), req.headers.get('x-forwarded-host')].filter(Boolean);
    if (!permitidos.includes(host)) return Response.json({ error: 'Pedido rechazado.' }, { status: 403 });
  }
  return null;
}

// Freno a quien pruebe claves: 8 intentos fallidos cada 15 minutos por dirección IP.
const intentos = new Map<string, { n: number; desde: number }>();
const VENTANA = 15 * 60 * 1000;

export function ipDe(req: Request): string {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local';
}

export function bloqueado(ip: string): boolean {
  const r = intentos.get(ip);
  if (!r) return false;
  if (Date.now() - r.desde > VENTANA) {
    intentos.delete(ip);
    return false;
  }
  return r.n >= 8;
}

export function registrarFallo(ip: string) {
  const r = intentos.get(ip);
  if (!r || Date.now() - r.desde > VENTANA) intentos.set(ip, { n: 1, desde: Date.now() });
  else r.n += 1;
}

export function limpiarFallos(ip: string) {
  intentos.delete(ip);
}
