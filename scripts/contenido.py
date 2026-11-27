#!/usr/bin/env python3
"""Genera el contenido de la web desde los archivos fuente de Forax.

Uso:
    python3 scripts/contenido.py <obras_data.md> <FORAX_Fichas_Obras.pptx> [FORAX_Brochure_v11.pptx]

Entradas
    obras_data.md             Registro histórico (tabla markdown, una fila por obra).
    FORAX_Fichas_Obras.pptx   Fichas con fotos (una lámina por obra, desde la 2).
    FORAX_Brochure_v11.pptx   Opcional. Lámina de clientes: de ahí salen los logos.

Salidas
    content/obras.json        Registro completo, SIN montos.
    content/destacadas.json   Obras con fotos y página propia.
    public/obras/<slug>/      Fotos en webp (480, 960 y 1600 px de ancho).
    public/og/<slug>.jpg      Imagen para compartir el link (1200x630).
    public/posts/<slug>-N.jpg Imagen 4:5 lista para LinkedIn e Instagram (1080x1350).
    content/logos.json        Logos de clientes, en el orden en que se muestran.
    public/logos/<slug>.png   Logos en gris, todos con el mismo peso visual.
"""
import io
import json
import os
import re
import sys
import unicodedata
import zipfile

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MES = {'ene': 1, 'feb': 2, 'mar': 3, 'abr': 4, 'may': 5, 'jun': 6, 'jul': 7,
       'ago': 8, 'sept': 9, 'sep': 9, 'oct': 10, 'nov': 11, 'dic': 12}


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


# ---------------------------------------------------------------- registro
def tipo_web(cliente, tipo, trabajo):
    """Tipo con que la obra se muestra en la web.

    La columna "Tipo Proyecto" de la planilla clasifica las tiendas de ENTEL como
    oficinas, y dos oficinas (Mattel, Komatsu) como retail. Aquí se corrige con una
    regla explícita. El valor original queda guardado en "tipoPlanilla".
    Para volver a la planilla tal cual: return tipo.
    """
    if re.search(r'Tienda|Local Express', trabajo):
        return 'Retail y tiendas'
    if cliente == 'ENTEL PCS' and re.search(r'Sucursal|Centro Integral Clientes', trabajo):
        return 'Retail y tiendas'
    if tipo == 'Retail y tiendas' and 'Oficinas' in trabajo:
        return 'Oficinas corporativas'
    return tipo


def leer_registro(ruta):
    filas = []
    for linea in open(ruta, encoding='utf8'):
        if not linea.startswith('|'):
            continue
        c = [x.strip() for x in linea.strip().strip('|').split('|')]
        if c[0] == 'Cliente' or set(c[0]) <= set(':-'):
            continue
        cliente, rubro, tipo, trabajo, fecha, m2, comuna, dias = c[:8]  # c[8] = monto: no se publica
        mes, anio = fecha.split('-')
        filas.append({
            'cliente': cliente,
            'clienteSlug': slug(cliente),
            'rubro': rubro,
            'tipo': tipo_web(cliente, tipo, trabajo),
            'tipoPlanilla': tipo,
            'trabajo': trabajo,
            'anio': int(anio),
            'mes': MES[mes.lower()],
            'm2': int(m2.replace('.', '')) if m2.replace('.', '').isdigit() else None,
            'comuna': comuna,
            'plazoDias': int(dias) if dias.isdigit() else None,
        })
    filas.sort(key=lambda r: (r['anio'], r['mes']))
    for i, r in enumerate(filas, 1):
        r['n'] = i
    return filas


# ---------------------------------------------------------------- destacadas
# lamina: número de lámina en el pptx. fotos: posición de la foto dentro de la lámina.
# busca: (cliente, texto que debe aparecer en "trabajo") para enlazar con el registro.
DESTACADAS = [
    dict(slug='scotiabank-business-center-torre-titanium', lamina=2, fotos=[3, 2, 1],
         titulo='Business Center Torre Titanium', cliente='Scotiabank', tipo='Oficinas corporativas',
         ubicacion='Torre Titanium, Las Condes',
         alcance=['Tabiquería', 'Cielos', 'Alfombra', 'Pintura', 'Mobiliario corporativo'],
         busca=[('Scotiabank', 'Business Center Torre Titanium')]),
    dict(slug='scotiabank-santiago-centro', lamina=3, fotos=[2, 1, 3],
         titulo='Sucursal Santiago Centro', cliente='Scotiabank', tipo='Sucursales bancarias',
         ubicacion='Santiago Centro',
         alcance=['Fachada', 'Cielos', 'Pintura', 'Iluminación', 'Mobiliario de marca'],
         busca=[('Scotiabank', 'Sucursal Santiago Centro')]),
    dict(slug='morales-besa-abogados', lamina=8, fotos=[2, 1, 3],
         titulo='Oficinas Morales & Besa', cliente='Morales & Besa Abogados Ltda.', tipo='Oficinas corporativas',
         ubicacion='Isidora Goyenechea 4700, Las Condes',
         alcance=['Remodelación de pisos 18 a 20', 'Carpintería', 'Cielos', 'Iluminación', 'Mobiliario'],
         busca=[('Morales & Besa Abogados Ltda.', 'Pisos 18-20')]),
    dict(slug='correa-gubbins-abogados', lamina=10, fotos=[2, 3, 1],
         titulo='Oficinas Correa Gubbins', cliente='Correa Gubbins Abogados', tipo='Oficinas corporativas',
         ubicacion='Apoquindo 3500, Las Condes',
         alcance=['Habilitación de pisos 9 y 11', 'Carpintería', 'Cielos', 'Iluminación', 'Mobiliario'],
         busca=[('Correa Gubbins Abogados', 'Pisos 9 y 11')]),
    dict(slug='albemarle-isidora-goyenechea-3162', lamina=11, fotos=[3, 2, 1],
         titulo='Oficinas Albemarle', cliente='Albemarle Ltda', tipo='Oficinas corporativas',
         ubicacion='Isidora Goyenechea 3162, Las Condes',
         alcance=['Pisos 2, 10, 12 y 13', 'Tabiquería', 'Carpintería', 'Cielos', 'Iluminación'],
         busca=[('Albemarle Ltda', 'Isidora Goyenechea 3162')]),
    dict(slug='cruz-cia-abogados', lamina=9, fotos=[2, 1],
         titulo='Oficinas Cruz & Cía', cliente='Cruz & Cía Abogados', tipo='Oficinas corporativas',
         ubicacion='Edificio Costanera I, Las Condes',
         alcance=['Remodelación de piso 5', 'Carpintería', 'Cielos', 'Iluminación', 'Mobiliario'],
         busca=[('Cruz & Cía Abogados', 'Piso 5')]),
    dict(slug='scotiabank-vitacura', lamina=4, fotos=[2, 3],
         titulo='Sucursal Vitacura', cliente='Scotiabank', tipo='Sucursales bancarias',
         ubicacion='Vitacura',
         alcance=['Pintura', 'Cielos', 'Iluminación', 'Mobiliario', 'Estándares de marca'],
         busca=[('Scotiabank', 'Remodelación Sucursal Vitacura')]),
    dict(slug='scotiabank-cerrillos', lamina=5, fotos=[2, 3, 1],
         titulo='Sucursal Cerrillos', cliente='Scotiabank', tipo='Sucursales bancarias',
         ubicacion='Cerrillos',
         alcance=['Tabiquería', 'Pintura', 'Cielos', 'Mobiliario', 'Señalética'],
         busca=[('Scotiabank', 'Remodelación Sucursal Cerrillos')]),
    dict(slug='scotiabank-santa-maria-de-manquehue', lamina=6, fotos=[3, 2, 1],
         titulo='Sucursal Santa María de Manquehue', cliente='Scotiabank', tipo='Sucursales bancarias',
         ubicacion='Vitacura',
         alcance=['Pintura', 'Cielos', 'Iluminación', 'Mobiliario', 'Estándares de marca'],
         busca=[('Scotiabank', 'Santa María de Manquehue')]),
    dict(slug='scotiabank-renaca-alto', lamina=7, fotos=[1, 2],
         titulo='Sucursal Reñaca Alto', cliente='Scotiabank', tipo='Sucursales bancarias',
         ubicacion='Reñaca Alto, Viña del Mar',
         alcance=['Habilitación completa', 'Mobiliario', 'Estándares de marca'],
         busca=[('Scotiabank', 'Reñaca Alto')]),
    dict(slug='banco-itau-vina-del-mar', lamina=13, fotos=[1],
         titulo='Sucursal Viña del Mar', cliente='Banco Itaú', tipo='Sucursales bancarias',
         ubicacion='Viña del Mar',
         alcance=['Habilitación bancaria', 'Mobiliario', 'Cielos', 'Iluminación'],
         busca=[('Banco Itaú', 'Viña del Mar 5')]),
]


def fotos_de_lamina(z, n):
    """Devuelve los nombres de las imágenes de la lámina n, en el orden en que aparecen."""
    rels = z.read(f'ppt/slides/_rels/slide{n}.xml.rels').decode('utf8')
    xml = z.read(f'ppt/slides/slide{n}.xml').decode('utf8')
    mapa = {}
    for rel in re.findall(r'<Relationship [^>]+>', rels):
        rid = re.search(r'Id="([^"]+)"', rel).group(1)
        destino = re.search(r'Target="([^"]+)"', rel).group(1)
        if '/media/' in destino:
            mapa[rid] = 'ppt/media/' + destino.split('/media/')[1]
    return [mapa[r] for r in re.findall(r'r:embed="(rId\d+)"', xml) if r in mapa]


def recorte(img, ancho, alto):
    """Recorte centrado al formato ancho x alto."""
    w, h = img.size
    objetivo = ancho / alto
    if w / h > objetivo:
        nw = int(h * objetivo)
        img = img.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = int(w / objetivo)
        # un poco más arriba que el centro: en interiores el piso pesa menos que el cielo
        y0 = int((h - nh) * 0.42)
        img = img.crop((0, y0, w, y0 + nh))
    return img.resize((ancho, alto), Image.LANCZOS)


# ---------------------------------------------------------------- logos
# (archivo dentro del brochure, nombre a mostrar, cliente tal como figura en el registro)
# El orden de esta lista es el orden en que aparecen en la web.
LOGOS = [
    ('image4.png', 'Scotiabank', 'Scotiabank'),
    ('image3.png', 'Itaú', 'Banco Itaú'),
    ('image2.png', 'Bci', 'Banco Crédito Inversiones'),
    ('image1.png', 'Banco de Chile', 'Banco de Chile'),
    ('image22.png', 'Albemarle', 'Albemarle Ltda'),
    ('image23.png', 'Morales & Besa', 'Morales & Besa Abogados Ltda.'),
    ('image24.png', 'Cruz Abogados', 'Cruz & Cía Abogados'),
    ('image16.png', 'Skechers', 'Skechers'),
    ('image5.png', 'BICE', 'Banco BICE'),
    ('image9.png', 'JPMorgan Chase', 'JP Morgan Chase'),
    ('image19.png', 'Komatsu', 'Komatsu-Arrienda Chile S.A.'),
    ('image14.png', 'Mattel', 'Mattel Chile S.A.'),
    ('image18.png', 'SC Johnson', 'S.C. Johnson & Son Chile Ltda.'),
    ('image8.png', 'AFP Cuprum', 'AFP CUPRUM S. A.'),
    ('image21.png', 'UNIACC', 'UNIACC'),
    ('image11.png', 'Los Héroes', 'Caja Compensación Los Héroes'),
    ('image15.png', 'Lápiz López', 'Lápiz López'),
    ('image17.png', 'Feria Chilena del Libro', 'Feria Chilena del Libro'),
]
# Fuera por ser marcas que ya no existen o cuyo logo cambió (v3, nov-2026).
# Para volver a mostrarlas, mover la línea a la lista de arriba:
#   ('image12.png', 'Entel PCS', 'ENTEL PCS'),
#   ('image20.png', 'Laureate', 'Laureate'),
#   ('image10.png', 'Royal Bank of Scotland', 'Royal Bank of Scotland'),
#   ('image13.png', 'Leo Burnett', 'Leo Burnett Chile Publicidad'),
#   ('image7.png', 'Banefe', 'Banefe'),
#   ('image6.png', 'Banco del Trabajo', 'Banco del Trabajo'),


def logos(ruta_brochure, registro):
    """Normaliza los logos para que pesen parecido: misma área, no misma altura."""
    AREA, MAX_W, MAX_H = 5600, 156, 54  # en px de pantalla; el archivo se guarda al doble
    z = zipfile.ZipFile(ruta_brochure)
    os.makedirs(f'{RAIZ}/public/logos', exist_ok=True)
    clientes = {r['cliente'] for r in registro}
    salida = []
    for archivo, nombre, cliente in LOGOS:
        assert cliente in clientes, f'logo sin cliente en el registro: {cliente}'
        img = Image.open(io.BytesIO(z.read(f'ppt/media/{archivo}'))).convert('RGBA')
        alfa = img.getchannel('A').point(lambda v: 255 if v > 100 else 0)  # ignora halos semitransparentes
        img = img.crop(alfa.getbbox())  # sin márgenes transparentes
        r = img.width / img.height
        h = (AREA / r) ** 0.5
        w = r * h
        k = min(1, MAX_W / w, MAX_H / h)
        w, h = round(w * k), round(h * k)
        s = slug(nombre)
        img.resize((w * 2, h * 2), Image.LANCZOS).save(f'{RAIZ}/public/logos/{s}.png', optimize=True)
        salida.append({'slug': s, 'nombre': nombre, 'cliente': cliente, 'w': w, 'h': h})
    usados = {f"{l['slug']}.png" for l in salida}
    for f in os.listdir(f'{RAIZ}/public/logos'):
        if f not in usados:
            os.remove(f'{RAIZ}/public/logos/{f}')  # logos que salieron de la lista
    json.dump(salida, open(f'{RAIZ}/content/logos.json', 'w', encoding='utf8'),
              ensure_ascii=False, indent=1)
    return len(salida)


def main():
    ruta_md, ruta_pptx = sys.argv[1], sys.argv[2]
    registro = leer_registro(ruta_md)
    os.makedirs(f'{RAIZ}/content', exist_ok=True)
    json.dump(registro, open(f'{RAIZ}/content/obras.json', 'w', encoding='utf8'),
              ensure_ascii=False, indent=1)

    z = zipfile.ZipFile(ruta_pptx)
    salida = []
    for d in DESTACADAS:
        filas = [r for r in registro
                 if any(r['cliente'] == c and t in r['trabajo'] for c, t in d['busca'])]
        assert filas, f"sin registro: {d['slug']}"
        medios = fotos_de_lamina(z, d['lamina'])
        carpeta = f"{RAIZ}/public/obras/{d['slug']}"
        os.makedirs(carpeta, exist_ok=True)
        os.makedirs(f'{RAIZ}/public/og', exist_ok=True)
        os.makedirs(f'{RAIZ}/public/posts', exist_ok=True)
        fotos = []
        for i, pos in enumerate(d['fotos'], 1):
            img = Image.open(io.BytesIO(z.read(medios[pos - 1]))).convert('RGB')
            w, h = img.size
            anchos = [a for a in (480, 960, 1600) if a <= w]
            if not anchos or w - anchos[-1] > 120:
                anchos.append(w)  # se conserva el ancho original como tamaño mayor
            for a in anchos:
                img.resize((a, round(h * a / w)), Image.LANCZOS).save(
                    f'{carpeta}/{i}-{a}.webp', 'WEBP', quality=80, method=6)
            recorte(img, 1080, 1350).save(f"{RAIZ}/public/posts/{d['slug']}-{i}.jpg",
                                          'JPEG', quality=88, optimize=True)
            if i == 1:
                recorte(img, 1200, 630).save(f"{RAIZ}/public/og/{d['slug']}.jpg",
                                             'JPEG', quality=85, optimize=True)
            fotos.append({'n': i, 'w': w, 'h': h, 'anchos': anchos})
        anios = sorted({r['anio'] for r in filas})
        salida.append({
            'slug': d['slug'],
            'titulo': d['titulo'],
            'cliente': d['cliente'],
            'clienteSlug': filas[0]['clienteSlug'],
            'tipo': d['tipo'],
            'ubicacion': d['ubicacion'],
            'comuna': filas[0]['comuna'],
            'anio': anios[-1],
            'anios': anios,
            'm2': sum(r['m2'] or 0 for r in filas),
            'plazoDias': filas[0]['plazoDias'] if len(filas) == 1 else None,
            'etapas': [{'trabajo': r['trabajo'], 'anio': r['anio'], 'm2': r['m2'],
                        'plazoDias': r['plazoDias']} for r in filas],
            'alcance': d['alcance'],
            'fotos': fotos,
            'registro': [r['n'] for r in filas],
        })
    json.dump(salida, open(f'{RAIZ}/content/destacadas.json', 'w', encoding='utf8'),
              ensure_ascii=False, indent=1)
    print(f'{len(registro)} obras en el registro, {len(salida)} con fotos, '
          f'{sum(len(o["fotos"]) for o in salida)} fotos')
    if len(sys.argv) > 3:
        print(f'{logos(sys.argv[3], registro)} logos')


if __name__ == '__main__':
    main()
