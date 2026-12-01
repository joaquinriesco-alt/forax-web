// Borradores con IA sobre una noticia del radar: mensaje de LinkedIn, mail en frío, guion de
// llamada, preguntas para la reunión o lo que se pida. Usa la API de Anthropic con la clave de
// la variable ANTHROPIC_API_KEY. La IA recibe la noticia, la acción con sus notas y el contexto
// de Forax (incluido el registro de obras, para citar una obra real). Solo servidor.
import { clientes, registroReciente, totales } from './contenido';
import { miles } from './obras';
import type { Accion, Novedad, TareaIA } from './radar-tipos';

export class ErrorIA extends Error {
  constructor(
    mensaje: string,
    public estado = 502,
  ) {
    super(mensaje);
  }
}

const MODELO = () => process.env.IA_MODELO?.trim() || 'claude-opus-5-5';
const BASE = () => (process.env.ANTHROPIC_BASE_URL?.trim() || 'https://api.anthropic.com').replace(/\/+$/, '');
export const iaConfigurada = () => !!process.env.ANTHROPIC_API_KEY?.trim();

const TAREAS: Record<Exclude<TareaIA, 'libre'>, string> = {
  linkedin: `Escribe dos textos para LinkedIn, con estas etiquetas exactas y una línea en blanco entre ellos:
Invitación:
(nota para la solicitud de conexión, máximo 280 caracteres, sin vender todavía: por qué le escribe, citando el hecho de la noticia)

Mensaje:
(para cuando acepte, máximo 700 caracteres: el hecho concreto de la noticia, una obra comparable de Forax de la lista, y un pedido simple: 20 minutos de conversación)`,
  mail: `Escribe un mail en frío. Primera línea "Asunto: " con máximo 8 palabras. Después el cuerpo, de máximo 120 palabras: el hecho de la noticia, por qué Forax le sirve con una obra comparable de la lista, y un pedido concreto (20 minutos esta semana o la próxima). Termina con la firma:
Joaquín Riesco
Gerente Comercial, Forax
forax.cl`,
  llamada: `Escribe un guion para una llamada en frío de unos 2 minutos, con estas partes y sus etiquetas: Apertura (2 frases: quién soy y por qué llamo, citando la noticia), Preguntas (3, para entender su proyecto), Cierre (un pedido concreto de reunión), Objeciones (respuestas cortas a "ya tenemos constructora" y a "mándame información").`,
  preguntas: `Escribe entre 6 y 8 preguntas para la primera reunión, de la más importante a la menos, para entender alcance, metros cuadrados, plazos, quién decide, presupuesto y cómo eligen constructora. Una por línea, numeradas.`,
};

function contextoForax(): string {
  const t = totales();
  const obras = registroReciente()
    .slice(0, 70)
    .map((o) => `- ${o.anio} · ${o.cliente} · ${o.tipo} · ${o.trabajo}${o.m2 ? ` · ${miles(o.m2)} m²` : ''}${o.comuna ? ` · ${o.comuna}` : ''}${o.plazoDias ? ` · ${o.plazoDias} días` : ''}`)
    .join('\n');
  const repiten = clientes()
    .filter((c) => c.obras > 1)
    .map((c) => `${c.cliente} (${c.obras} obras, ${c.desde}–${c.hasta})`)
    .join('; ');
  return `Forax es una constructora chilena de habilitaciones y remodelaciones para empresas (B2B), en Santiago desde ${t.desde}. Hace oficinas corporativas, sucursales bancarias, locales comerciales y espacios institucionales, llave en mano. Obra típica: unos 500 m², entre 60 y 120 días.
Registro: ${t.obras} obras entre ${t.desde} y ${t.hasta}, ${miles(t.m2)} m² en total, ${t.clientes} clientes, plazo mediano ${t.plazoMediano} días.
Clientes que han vuelto a contratar a Forax: ${repiten}.
Obras más recientes (año · cliente · tipo · trabajo · m² · comuna · plazo):
${obras}`;
}

const REGLAS = `Eres el asistente comercial de Joaquín Riesco, Gerente Comercial de Forax. Le preparas borradores para contactar empresas a partir de noticias.

Cómo escribes:
- Español de Chile, tuteando. Nada de voseo ni argentinismos (no "vos", "mirá", "andá", "contame").
- Frases cortas y directas. Concreto. Sin halagos, sin adjetivos de relleno, sin signos de exclamación, sin emojis.
- Sin frases hechas: nada de "Espero que estés muy bien", "Me encantaría", "Quedo atento a tus comentarios", "sinergias".
- Suena a una persona que conoce el rubro, no a una plantilla.

Qué puedes decir:
- Solo lo que viene en la noticia, en la acción, en las notas de Joaquín y en el contexto de Forax. No inventes datos, cifras, cargos ni nombres.
- Si citas una obra de Forax, tiene que estar en la lista de obras, con su cliente tal cual.
- No prometas precios ni plazos que no estén en el contexto.
- Si falta el nombre de la persona, escribe [nombre] para que Joaquín lo complete.

Formato: solo el texto pedido, en texto plano sin markdown (sin asteriscos, sin #, sin negritas), listo para copiar y pegar.`;

function mensajeUsuario(tarea: TareaIA, pedido: string, n: Novedad, a: Accion | null, anterior: string): string {
  const partes: (string | false | undefined | null)[] = [
    'NOTICIA',
    `Título: ${n.titulo || '(sin título)'}`,
    n.empresa && `Empresa: ${n.empresa}`,
    n.fecha && `Fecha: ${n.fecha}`,
    n.monto && `Ticket o tamaño: ${n.monto}`,
    n.fuente && `Fuente: ${n.fuente}`,
    n.detalle && `Resumen:\n${n.detalle}`,
    n.texto && `Nota completa:\n${n.texto.slice(0, 14000)}`,
  ];
  if (a) {
    partes.push(
      '',
      'ACCIÓN DE JOAQUÍN',
      `${a.tipo}: ${a.texto}`,
      a.quien && `Con quién: ${a.quien}`,
      a.notas && `Notas de Joaquín:\n${a.notas.slice(0, 6000)}`,
    );
  }
  partes.push('', 'TAREA', tarea === 'libre' ? pedido : TAREAS[tarea]);
  if (pedido && tarea !== 'libre') partes.push(`Además: ${pedido}`);
  if (anterior) partes.push('', `Escribe una versión distinta de esta (otro gancho, otra obra si calza):\n${anterior.slice(0, 4000)}`);
  return partes.filter((x): x is string => typeof x === 'string').join('\n').replace(/\n{3,}/g, '\n\n');
}

// Freno simple: 40 pedidos por hora por servidor.
const usos: number[] = [];

// Tope de salida. En estos modelos el razonamiento interno cuenta dentro del tope, así que tiene
// que sobrar espacio para la respuesta; solo se cobra lo que se usa.
const MAX_SALIDA = 8000;

export async function redactar(op: {
  tarea: TareaIA;
  pedido: string;
  novedad: Novedad;
  accion: Accion | null;
  anterior: string;
}): Promise<{ texto: string; cortado: boolean }> {
  const clave = process.env.ANTHROPIC_API_KEY?.trim();
  if (!clave) throw new ErrorIA('Falta conectar la IA: agrega la variable ANTHROPIC_API_KEY en Railway.', 503);
  const ahora = Date.now();
  while (usos.length && ahora - usos[0] > 3600_000) usos.shift();
  if (usos.length >= 40) throw new ErrorIA('Muchos pedidos en la última hora. Espera unos minutos.', 429);
  usos.push(ahora);

  const control = new AbortController();
  const espera = setTimeout(() => control.abort(), 90_000);
  let r: Response;
  try {
    r = await fetch(`${BASE()}/v1/messages`, {
      method: 'POST',
      signal: control.signal,
      headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: MODELO(),
        max_tokens: MAX_SALIDA,
        system: `${REGLAS}\n\nCONTEXTO DE FORAX\n${contextoForax()}`,
        messages: [{ role: 'user', content: mensajeUsuario(op.tarea, op.pedido, op.novedad, op.accion, op.anterior) }],
      }),
    });
  } catch {
    throw new ErrorIA('La IA no respondió a tiempo. Intenta de nuevo.');
  } finally {
    clearTimeout(espera);
  }
  const j = (await r.json().catch(() => ({}))) as {
    content?: { type: string; text?: string }[];
    error?: { message?: string };
    stop_reason?: string;
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  if (r.status === 401 || r.status === 403) throw new ErrorIA('La clave de la IA no funciona. Revisa ANTHROPIC_API_KEY en Railway.', 503);
  if (r.status === 429 || r.status === 529) throw new ErrorIA('La IA está ocupada. Intenta en un minuto.', 503);
  if (!r.ok) {
    console.error('IA', r.status, j.error?.message);
    throw new ErrorIA('La IA tuvo un problema. Intenta de nuevo.');
  }
  const texto = (j.content ?? [])
    .filter((c) => c.type === 'text' && c.text)
    .map((c) => c.text)
    .join('\n')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .trim();
  // Para ver en los logs de Railway cuánto se usa y si alguna respuesta se cortó.
  console.log(`IA ${op.tarea} ${MODELO()} entrada=${j.usage?.input_tokens ?? '?'} salida=${j.usage?.output_tokens ?? '?'} fin=${j.stop_reason ?? '?'}`);
  if (!texto) throw new ErrorIA('La IA no devolvió texto. Intenta de nuevo.');
  return { texto, cortado: j.stop_reason === 'max_tokens' };
}
