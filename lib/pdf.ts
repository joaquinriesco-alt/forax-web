// PDF del registro de obras, armado al momento desde la base de la intranet.
// Se guarda en memoria hasta que cambie el registro. Solo servidor.
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { DATA_DIR, leerContenido, datosSitio, type Contenido } from './contenido';
import { miles, recientes, resumen, type Obra } from './obras';
import type { DatosSitio } from './sitio';

const FUENTES = path.join(process.cwd(), 'assets', 'fuentes');
const F = {
  normal: path.join(FUENTES, 'Outfit-Regular.ttf'),
  media: path.join(FUENTES, 'Outfit-Medium.ttf'),
  negrita: path.join(FUENTES, 'Outfit-Bold.ttf'),
  marca: path.join(FUENTES, 'Outfit-ExtraBold.ttf'),
};
const C = { tinta: '#101418', gris: '#4A5462', linea: '#D9DEE6', azul: '#2563EB', marino: '#1E3A8A' };

const MARGEN = 42;
const ANCHO = 595.28; // A4
const ALTO = 841.89;
const PIE = 34;

type Columna = { titulo: string; ancho: number; derecha?: boolean; sangria?: number; valor: (o: Obra) => string };

let cache: { contenido: Contenido; pdf: Buffer } | null = null;

export async function pdfRegistro(): Promise<Buffer> {
  // Cualquier cambio en la intranet (registro, logo o contacto) arma uno nuevo.
  const c = leerContenido();
  if (cache && cache.contenido === c) return cache.pdf;
  const pdf = await armar(recientes(c.registro), datosSitio());
  cache = { contenido: c, pdf };
  return pdf;
}

function armar(filas: Obra[], sitio: DatosSitio): Promise<Buffer> {
  const t = resumen(filas);
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: MARGEN, bottom: MARGEN + PIE, left: MARGEN, right: MARGEN },
    bufferPages: true,
    font: F.normal,
    info: { Title: `Registro de obras ${t.desde}–${t.hasta} | FORAX`, Author: 'FORAX', Subject: 'Registro de obras' },
  });
  const partes: Buffer[] = [];
  doc.on('data', (b: Buffer) => partes.push(b));
  const listo = new Promise<Buffer>((ok) => doc.on('end', () => ok(Buffer.concat(partes))));

  const util = ANCHO - MARGEN * 2;
  const fijas = 30 + 112 + 54 + 74 + 46;
  const cols: Columna[] = [
    { titulo: 'Año', ancho: 30, valor: (o) => String(o.anio) },
    { titulo: 'Cliente', ancho: 112, valor: (o) => o.cliente },
    { titulo: 'Obra', ancho: util - fijas, valor: (o) => o.trabajo },
    { titulo: 'Superficie', ancho: 54, derecha: true, valor: (o) => (o.m2 ? `${miles(o.m2)} m²` : '') },
    { titulo: 'Comuna', ancho: 74, sangria: 8, valor: (o) => o.comuna },
    { titulo: 'Plazo', ancho: 46, derecha: true, valor: (o) => (o.plazoDias ? `${o.plazoDias} días` : '') },
  ];
  const PAD = 6;

  // Encabezado
  if (sitio.logo) {
    const alto = 22;
    const ancho = Math.min(160, (sitio.logo.w / sitio.logo.h) * alto);
    doc.image(path.join(DATA_DIR, 'marca', sitio.logo.archivo), MARGEN, MARGEN, { fit: [ancho, alto], valign: 'center' });
    doc.y = MARGEN + alto;
    doc.moveDown(1.2);
  } else {
    doc.font(F.marca).fontSize(17).fillColor(C.marino).text('FORAX', MARGEN, MARGEN, { continued: true, characterSpacing: -0.4 });
    doc.fillColor(C.azul).text('.');
    doc.moveDown(1.6);
  }
  doc.font(F.negrita).fontSize(26).fillColor(C.tinta).text(`Registro de obras, ${t.desde}–${t.hasta}`, { characterSpacing: -0.5 });
  doc.moveDown(0.5);
  doc
    .font(F.normal)
    .fontSize(11)
    .fillColor(C.gris)
    .text(
      `Nuestro currículum: ${t.obras} obras, ${miles(t.m2)} m² y ${t.clientes} clientes. De la más reciente a la más antigua. El plazo es el de ejecución en obra.`,
      { width: 380, lineGap: 2 },
    );
  doc.moveDown(1.6);

  function cabecera() {
    const y = doc.y;
    doc.font(F.normal).fontSize(7.5).fillColor(C.gris);
    let x = MARGEN;
    for (const c of cols) {
      doc.text(c.titulo, x + (c.sangria ?? 0), y, { width: c.ancho - PAD - (c.sangria ?? 0), align: c.derecha ? 'right' : 'left', lineBreak: false });
      x += c.ancho;
    }
    const abajo = y + 13;
    doc.moveTo(MARGEN, abajo).lineTo(ANCHO - MARGEN, abajo).lineWidth(0.8).strokeColor(C.tinta).stroke();
    doc.y = abajo + 5;
  }

  cabecera();
  const limite = ALTO - MARGEN - PIE;
  for (const o of filas) {
    doc.font(F.normal).fontSize(8.5);
    const alto = Math.max(...cols.map((c) => doc.heightOfString(c.valor(o) || ' ', { width: c.ancho - PAD - (c.sangria ?? 0), lineGap: 1 })));
    if (doc.y + alto + 8 > limite) {
      doc.addPage();
      doc.y = MARGEN;
      cabecera();
    }
    const y = doc.y;
    let x = MARGEN;
    for (const c of cols) {
      doc
        .font(c.titulo === 'Cliente' ? F.media : F.normal)
        .fontSize(8.5)
        .fillColor(C.tinta)
        .text(c.valor(o), x + (c.sangria ?? 0), y, { width: c.ancho - PAD - (c.sangria ?? 0), align: c.derecha ? 'right' : 'left', lineGap: 1 });
      x += c.ancho;
    }
    const abajo = y + alto + 4;
    doc.moveTo(MARGEN, abajo).lineTo(ANCHO - MARGEN, abajo).lineWidth(0.4).strokeColor(C.linea).stroke();
    doc.y = abajo + 4;
  }

  if (doc.y + 30 > limite) doc.addPage();
  doc.moveDown(1.2);
  doc
    .font(F.normal)
    .fontSize(9.5)
    .fillColor(C.gris)
    .text(`FORAX · ${sitio.telefono} · ${sitio.email} · forax.cl`, MARGEN, doc.y);

  // Pie con número de página
  const rango = doc.bufferedPageRange();
  for (let i = 0; i < rango.count; i++) {
    doc.switchToPage(rango.start + i);
    doc.page.margins.bottom = 0; // si no, pdfkit abre otra página al escribir en el margen
    const y = ALTO - MARGEN - 10;
    doc.font(F.normal).fontSize(7.5).fillColor(C.gris);
    doc.text('FORAX · Registro de obras', MARGEN, y, { lineBreak: false });
    doc.text(`${i + 1} de ${rango.count}`, MARGEN, y, { width: util, align: 'right', lineBreak: false });
  }
  doc.end();
  return listo;
}
