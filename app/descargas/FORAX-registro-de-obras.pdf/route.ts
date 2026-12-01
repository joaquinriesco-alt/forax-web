// El PDF del registro se arma al momento desde la base de la intranet.
import { pdfRegistro } from '@/lib/pdf';

export const dynamic = 'force-dynamic';

export async function GET() {
  const pdf = await pdfRegistro();
  return new Response(new Uint8Array(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="FORAX-registro-de-obras.pdf"',
      'Content-Length': String(pdf.length),
      'Cache-Control': 'no-cache',
    },
  });
}
