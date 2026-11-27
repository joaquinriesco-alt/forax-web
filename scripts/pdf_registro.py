#!/usr/bin/env python3
"""Genera public/descargas/FORAX-registro-de-obras.pdf desde la página /registro/.

Con la web corriendo (npm run dev o npm start):
    pip install playwright && playwright install chromium
    python3 scripts/pdf_registro.py [http://localhost:3000]

Alternativa sin instalar nada: abrir /registro/ en Chrome, Imprimir,
"Guardar como PDF". La hoja de estilos de impresión deja el mismo resultado.
"""
import os
import sys

from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(RAIZ, 'public', 'descargas', 'FORAX-registro-de-obras.pdf')
BASE = (sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3000').rstrip('/')
CHROME = os.environ.get('CHROME')  # opcional: ruta a un Chrome instalado


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(**({'executable_path': CHROME} if CHROME else {}))
        pg = b.new_page()
        pg.goto(f'{BASE}/registro/', wait_until='networkidle')
        pg.evaluate('document.fonts.ready')
        os.makedirs(os.path.dirname(DESTINO), exist_ok=True)
        pg.pdf(
            path=DESTINO,
            format='A4',
            print_background=True,
            prefer_css_page_size=True,
            scale=0.8,
            display_header_footer=True,
            header_template='<span></span>',
            footer_template=(
                '<div style="font-size:8px;width:100%;padding:0 12mm;color:#4A5462;'
                'display:flex;justify-content:space-between;font-family:sans-serif">'
                '<span>FORAX · Registro de obras</span>'
                '<span><span class="pageNumber"></span> de <span class="totalPages"></span></span></div>'
            ),
        )
        b.close()
    print('PDF listo:', DESTINO, os.path.getsize(DESTINO) // 1024, 'KB')


if __name__ == '__main__':
    main()
