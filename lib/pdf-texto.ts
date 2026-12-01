// Texto de un PDF (por ejemplo una nota del DF guardada con "Imprimir > PDF"). Arma párrafos
// usando la posición y el tamaño de la letra, para que el título no se pegue con la bajada.
// Un PDF escaneado (solo imagen) no trae texto: devuelve vacío. Solo servidor.
import { getDocumentProxy } from 'unpdf';
import { unir } from './noticia';

type Linea = { y: number; alto: number; texto: string };
const MAX_PAGINAS = 30;

export async function textoDePdf(b: Buffer): Promise<{ texto: string; paginas: number }> {
  const pdf = await getDocumentProxy(new Uint8Array(b));
  const parrafos: string[] = [];
  const n = Math.min(pdf.numPages, MAX_PAGINAS);
  for (let i = 1; i <= n; i++) {
    const pagina = await pdf.getPage(i);
    const { items } = await pagina.getTextContent();
    const lineas: Linea[] = [];
    for (const it of items as { str?: string; transform?: number[]; height?: number }[]) {
      if (typeof it.str !== 'string' || !it.transform) continue;
      const y = it.transform[5];
      const alto = Math.abs(it.height || it.transform[0] || 0);
      const ult = lineas[lineas.length - 1];
      if (ult && Math.abs(ult.y - y) < Math.max(2, alto * 0.4)) {
        ult.texto += it.str;
        ult.alto = Math.max(ult.alto, alto);
      } else if (it.str.trim()) {
        lineas.push({ y, alto, texto: it.str });
      } else if (ult) {
        ult.texto += ' ';
      }
    }
    let actual: Linea | null = null;
    let partes: string[] = [];
    const cerrar = () => {
      const t = unir(partes);
      if (t) parrafos.push(t);
      partes = [];
    };
    for (const l of lineas) {
      const t = l.texto.replace(/\s+/g, ' ').trim();
      if (!t) continue;
      if (actual) {
        const salto = actual.y - l.y;
        const cambiaLetra = Math.abs(l.alto - actual.alto) > Math.max(1, actual.alto * 0.15);
        const separado = salto > Math.max(actual.alto, l.alto) * 1.75 || salto < 0;
        if (cambiaLetra || separado) cerrar();
      }
      partes.push(t);
      actual = l;
    }
    cerrar();
  }
  return { texto: parrafos.join('\n\n'), paginas: pdf.numPages };
}
