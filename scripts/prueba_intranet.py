"""Prueba de punta a punta de la web y la intranet (v5).

Requiere la web corriendo con una carpeta de datos y una clave de prueba, por ejemplo:
    DATA_DIR=/tmp/datos-prueba ADMIN_PASSWORD=prueba-local-123 npx next start -p 3100
    BASE=http://localhost:3100 DATA_DIR=/tmp/datos-prueba CLAVE=prueba-local-123 \\
    IMAGENES=scripts/prueba CHROME=/ruta/a/chrome python3 scripts/prueba_intranet.py

La carpeta de datos puede venir vacía (se siembra sola) o con un contenido.json de la v4
(se migra solo). La prueba supone el registro original de 159 obras y las 11 fichas iniciales.
"""
import asyncio
import json
import os
import re
import subprocess
import tempfile

from playwright.async_api import async_playwright

B = os.environ.get('BASE', 'http://localhost:3100')
P = os.environ.get('IMAGENES', 'scripts/prueba')
CLAVE = os.environ.get('CLAVE', 'prueba-local-123')
DATA = os.environ.get('DATA_DIR', 'datos-prueba')
ok = []


def chk(c, msg):
    ok.append((bool(c), msg))
    print(('OK   ' if c else 'FALLA'), msg)


def datos():
    return json.load(open(f'{DATA}/contenido.json'))


async def texto_pdf(page):
    r = await page.request.get(B + '/descargas/FORAX-registro-de-obras.pdf')
    cuerpo = await r.body()
    with tempfile.NamedTemporaryFile(suffix='.pdf') as f:
        f.write(cuerpo)
        f.flush()
        txt = subprocess.run(['pdftotext', '-layout', f.name, '-'], capture_output=True, text=True).stdout
        info = subprocess.run(['pdfinfo', f.name], capture_output=True, text=True).stdout
    paginas = int(re.search(r'Pages:\s+(\d+)', info).group(1)) if 'Pages' in info else 0
    return r, txt, paginas


async def api(page, cuerpo):
    r = await page.request.post(B + '/api/intranet/accion/', data=json.dumps(cuerpo), headers={'Content-Type': 'application/json', 'Origin': B})
    return r.status, await r.json()


async def main():
    async with async_playwright() as p:
        chrome = os.environ.get('CHROME')
        b = await p.chromium.launch(**({'executable_path': chrome} if chrome else {}), args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        pg = await ctx.new_page()
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pub = await ctx.new_page()
        pub.on('pageerror', lambda e: errores.append(str(e)))

        # 0. contenido migrado o sembrado
        r = await pub.request.get(B + '/')
        c = datos()
        chk(c['version'] == 2 and len(c['registro']) == 159, f'contenido en versión 2 con el registro de 159 obras ({c["version"]}, {len(c["registro"])})')
        chk(2 <= len(c['portadas']) <= 10, f'la portada parte con varias fotos ({len(c["portadas"])})')

        # 1. entrar
        await pg.goto(B + '/intranet/')
        chk('/intranet/entrar' in pg.url, 'sin sesión redirige a entrar')
        await pg.fill('input[name=clave]', 'clave-mala-000')
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.aviso-error')
        chk('Clave incorrecta' in await pg.inner_text('.aviso-error'), 'clave mala muestra error')
        await pg.fill('input[name=clave]', CLAVE)
        await pg.click('button[type=submit]')
        await pg.wait_for_url('**/intranet/web/registro/')
        chk(await pg.locator('h1:has-text("Registro de obras")').count() == 1, 'clave buena entra al registro')
        cookie = [x for x in await ctx.cookies() if x['name'] == 'forax_intranet'][0]
        chk(cookie['httpOnly'] and cookie['sameSite'] == 'Strict', 'cookie httpOnly y SameSite=Strict')
        chk(await pg.locator('nav[aria-label=Intranet] a[aria-current=page]:has-text("Web")').count() == 1, 'menú principal con Web marcado')
        chk(await pg.locator('nav[aria-label=Intranet] a:has-text("Marketing")').count() == 1, 'menú principal con Marketing')
        sub = await pg.locator('nav[aria-label=Web] a').all_inner_texts()
        chk(sub == ['Registro de obras', 'Fichas con fotos', 'Portada', 'Logos'], f'submenú de Web ({sub})')
        n = await pg.locator('table tbody tr').count()
        chk(n == 159, f'la tabla del registro muestra 159 obras ({n})')
        await pg.fill('input[type=search]', 'tobalaba tienda')
        await pg.wait_for_timeout(200)
        n = await pg.locator('table tbody tr').count()
        chk(n == 1, f'el buscador filtra ({n})')

        # 2. agregar una obra al registro
        await pg.click('a:has-text("Agregar obra")')
        await pg.wait_for_url('**/intranet/web/registro/nueva/')
        await pg.fill('input[name=cliente]', 'Banco Itaú')
        await pg.wait_for_timeout(100)
        chk(await pg.input_value('select[name=rubro]') == 'Bancos y servicios financieros', 'al elegir un cliente existente se completa su rubro')
        await pg.select_option('select[name=tipo]', 'Sucursales bancarias')
        await pg.fill('input[name=trabajo]', 'Remodelación Sucursal Prueba Apoquindo')
        await pg.fill('input[name=anio]', '2026')
        await pg.select_option('select[name=mes]', '10')
        await pg.fill('input[name=m2]', '650')
        await pg.fill('input[name=comuna]', 'Las Condes')
        await pg.fill('input[name=plazoDias]', '75')
        await pg.click('button:has-text("Agregar al registro")')
        await pg.wait_for_url(re.compile(r'.*/intranet/web/registro/\d+/\?nueva=1$'))
        nueva_n = int(re.search(r'/registro/(\d+)/', pg.url).group(1))
        c = datos()
        f = [x for x in c['registro'] if x['n'] == nueva_n][0]
        chk(len(c['registro']) == 160 and f['m2'] == 650 and f['anio'] == 2026 and f['clienteSlug'] == 'banco-itau', f'la obra nueva queda en el registro (N° {nueva_n})')
        chk(await pg.locator('[role=status]:has-text("Obra agregada")').count() == 1, 'avisa que se agregó y ofrece crear la ficha')
        st, j = await api(pg, {'accion': 'crearFila', 'cliente': 'X', 'rubro': 'Educación', 'tipo': 'Oficinas corporativas', 'trabajo': 'X', 'anio': 1900, 'comuna': 'X'})
        chk(st == 400 and 'año' in j['error'], f'rechaza un año imposible ({st}: {j.get("error")})')
        st, j = await api(pg, {'accion': 'crearFila', 'cliente': 'X', 'rubro': 'Inventado', 'tipo': 'Oficinas corporativas', 'trabajo': 'X', 'anio': 2020, 'comuna': 'X'})
        chk(st == 400 and 'rubro' in j['error'], 'rechaza un rubro que no existe')

        # 3. la web, las cifras y el PDF lo reflejan
        await pub.goto(B + '/registro/')
        h1 = await pub.inner_text('h1')
        chk('1985–2026' in h1, f'el registro público llega a 2026 ({h1})')
        chk(await pub.locator('#registro tbody tr:has-text("Prueba Apoquindo")').count() == 1, 'la obra nueva sale en el registro público')
        chk('160 obras' in await pub.inner_text('[data-cuenta]'), 'el registro público cuenta 160')
        await pub.goto(B + '/')
        cifras = await pub.locator('#resumen ~ dl dd').all_inner_texts()
        chk(cifras == ['160', '75.000+', '30+'], f'las cifras grandes del inicio se actualizan ({cifras})')
        frase = await pub.inner_text('section[aria-labelledby=resumen] p')
        chk('de las 160 obras' in frase, f'la frase de clientes que repiten se actualiza ({frase})')
        r, txt, pags = await texto_pdf(pub)
        chk(r.status == 200 and r.headers['content-type'] == 'application/pdf', f'el PDF responde ({r.status})')
        chk('Prueba Apoquindo' in txt and '650 m²' in txt and pags >= 4, f'el PDF incluye la obra nueva ({pags} páginas)')
        chk('Registro de obras, 1985–2026' in txt and '160 obras' in txt, 'el PDF trae título y resumen al día')

        # 4. editar la fila
        await pg.fill('input[name=m2]', '700')
        await pg.click('button:has-text("Guardar cambios")')
        await pg.wait_for_selector('[role=status]:has-text("Cambios guardados")')
        r, txt, _ = await texto_pdf(pub)
        chk([x for x in datos()['registro'] if x['n'] == nueva_n][0]['m2'] == 700 and '700 m²' in txt, 'editar los m² cambia el registro y el PDF')

        # 5. crear su ficha y subir fotos
        await pg.click('button:has-text("Crear ficha y subir fotos")')
        await pg.wait_for_url(re.compile(r'.*/intranet/web/fichas/(?!nueva)[a-z0-9-]+/$'))
        slug = pg.url.rstrip('/').split('/')[-1]
        chk(bool(slug), f'crea la ficha y abre el editor ({slug})')
        await pg.set_input_files('input[type=file]', [f'{P}/foto-a.jpg', f'{P}/foto-b-exif6.jpg', f'{P}/chica.jpg', f'{P}/no-imagen.jpg'])
        await pg.wait_for_selector('[role=status]:has-text("2 fotos subidas")', timeout=60000)
        err = await pg.inner_text('.aviso-error')
        chk('chica.jpg' in err and 'no-imagen.jpg' in err, 'avisa las 2 que no sirven, con su nombre')
        await pg.wait_for_timeout(500)
        n = await pg.locator('section[aria-labelledby=t-fotos] ul li').count()
        chk(n == 2, f'quedan 2 fotos ({n})')
        o = [x for x in datos()['obras'] if x['slug'] == slug][0]
        fb = o['fotos'][1]
        chk(fb['w'] < fb['h'], f'la foto con EXIF girado queda vertical ({fb["w"]}x{fb["h"]})')
        chk(len(os.listdir(f'{DATA}/fotos/{slug}')) >= 6, 'genera varios tamaños webp')
        chk(os.path.exists(f'{DATA}/posts/{slug}-{fb["id"]}.jpg'), 'genera la imagen 4:5 para redes')

        # 6. fotos: primera y al inicio
        await pg.locator('section[aria-labelledby=t-fotos] ul li').nth(1).locator('button:has-text("Primera")').click()
        await pg.wait_for_timeout(800)
        o = [x for x in datos()['obras'] if x['slug'] == slug][0]
        chk(o['fotos'][0]['id'] == fb['id'], '"Primera" deja esa foto como portada de la ficha')
        antes = len(datos()['portadas'])
        await pg.locator('section[aria-labelledby=t-fotos] ul li').nth(0).locator('button:has-text("Al inicio")').click()
        await pg.wait_for_timeout(800)
        c = datos()
        chk(len(c['portadas']) == antes + 1 and c['portadas'][-1] == {'slug': slug, 'foto': fb['id']}, '"Al inicio" suma la foto al final de la portada')
        chk(await pg.locator('.etiqueta-foto:has-text("En la portada del inicio")').count() == 1, 'la foto queda marcada como del inicio')

        # 7. textos y tipo
        await pg.fill('input[name=titulo]', 'Sucursal Itaú Apoquindo')
        await pg.select_option('select[name=tipo]', 'Oficinas corporativas')
        await pg.fill('textarea[name=alcance]', 'Remodelación completa\nMobiliario de marca')
        await pg.click('form button:has-text("Guardar cambios")')
        await pg.wait_for_selector('[role=status]:has-text("Cambios guardados")')
        o = [x for x in datos()['obras'] if x['slug'] == slug][0]
        chk(o['titulo'] == 'Sucursal Itaú Apoquindo' and o['tipo'] == 'Oficinas corporativas' and len(o['alcance']) == 2, 'guarda título, tipo y alcance')

        # 8. sumar y sacar otra etapa del mismo cliente
        opciones = await pg.locator('#sumar-fila option').count()
        chk(opciones > 5, f'ofrece otras obras de Banco Itaú sin ficha ({opciones - 1})')
        valor = await pg.locator('#sumar-fila option').nth(1).get_attribute('value')
        await pg.select_option('#sumar-fila', valor)
        await pg.click('button:has-text("Sumar")')
        await pg.wait_for_timeout(800)
        o = [x for x in datos()['obras'] if x['slug'] == slug][0]
        chk(o['registro'] == [nueva_n, int(valor)], f'la ficha suma la segunda obra ({o["registro"]})')
        await pg.locator(f'button[aria-label^="Sacar de la ficha: "]').last.click()
        await pg.wait_for_timeout(800)
        o = [x for x in datos()['obras'] if x['slug'] == slug][0]
        chk(o['registro'] == [nueva_n], f'y la puede sacar ({o["registro"]})')

        # 9. la página pública de la ficha
        await pub.goto(B + f'/obras/{slug}/')
        chk('Sucursal Itaú Apoquindo' in await pub.inner_text('h1'), 'la ficha tiene página pública')
        chk(await pub.locator('article img').count() >= 2, 'la página pública muestra sus fotos')
        og = await pub.get_attribute('meta[property="og:image"]', 'content')
        r = await pub.request.get(og.replace('https://forax.cl', B))
        chk(r.status == 200 and r.headers['content-type'] == 'image/jpeg', f'la imagen para compartir responde ({r.status})')
        await pub.goto(B + '/registro/')
        chk(await pub.locator(f'#registro a[href="/obras/{slug}/"]').count() == 1, 'el registro público enlaza la ficha')
        await pub.goto(B + '/servicios/oficinas-corporativas/')
        chk(await pub.locator(f'a[href="/obras/{slug}/"]').count() >= 1, 'cambiar el tipo la lleva al servicio de oficinas')

        # 10. no se puede sacar del registro una obra con ficha
        st, j = await api(pg, {'accion': 'borrarFila', 'n': nueva_n})
        chk(st == 400 and 'ficha' in j['error'], 'no deja sacar del registro una obra con ficha')

        # 11. portada del inicio
        await pg.click('nav[aria-label=Web] a:has-text("Portada")')
        await pg.wait_for_url('**/intranet/web/portada/')
        c = datos()
        n = await pg.locator('section[aria-labelledby=t-elegidas] ol li').count()
        chk(n == len(c['portadas']), f'la intranet muestra las fotos de la portada en orden ({n})')
        primera = c['portadas'][0]
        await pg.locator('section[aria-labelledby=t-elegidas] ol li').nth(0).locator('button[aria-label^="Mover foto 1 después"]').click()
        await pg.wait_for_timeout(800)
        chk(datos()['portadas'][1] == primera, 'mover cambia el orden de rotación')
        sueltas = pg.locator('section[aria-labelledby=t-fotos] button[aria-pressed=false]')
        while len(datos()['portadas']) < 10:
            await sueltas.first.click()
            await pg.wait_for_timeout(600)
        chk(len(datos()['portadas']) == 10, 'se pueden elegir hasta 10')
        chk(await sueltas.first.is_disabled(), 'con 10 elegidas no deja sumar más')
        lista = datos()['portadas'] + [{'slug': slug, 'foto': o['fotos'][1]['id']}]
        st, j = await api(pg, {'accion': 'portadas', 'lista': lista})
        chk(st == 400, f'la API rechaza 11 fotos ({st})')
        for _ in range(6):
            await pg.locator('section[aria-labelledby=t-elegidas] ol li').last.locator('button:has-text("Sacar")').click()
            await pg.wait_for_timeout(600)
        c = datos()
        chk(len(c['portadas']) == 4, f'sacar las quita ({len(c["portadas"])})')

        # 12. la portada rota en el inicio
        await pub.goto(B + '/')
        puntos = pub.locator('figure button[aria-label^="Ver foto"]')
        chk(await puntos.count() == 4, f'el inicio tiene una marca por foto ({await puntos.count()})')
        pie1 = await pub.inner_text('figure figcaption span')
        await pub.mouse.move(5, 890)
        await pub.wait_for_timeout(7000)
        pie2 = await pub.inner_text('figure figcaption span')
        actual = await pub.locator('figure button[aria-current=true]').get_attribute('aria-label')
        chk(pie1 != pie2 and actual.startswith('Ver foto 2'), f'después de 6 segundos pasa a la segunda foto ({actual})')
        await pub.click('figure button[aria-label="Pausar las fotos"]')
        await pub.wait_for_timeout(7000)
        chk(await pub.inner_text('figure figcaption span') == pie2, 'el botón de pausa la detiene')
        await pub.click('figure button[aria-label="Ver foto 4 de 4"]')
        await pub.wait_for_timeout(300)
        vis = await pub.locator('figure img.opacity-100').count()
        chk(vis == 1, 'tocar una marca muestra esa foto')
        reducida = await b.new_context(reduced_motion='reduce')
        rp = await reducida.new_page()
        await rp.goto(B + '/')
        p1 = await rp.inner_text('figure figcaption span')
        await rp.wait_for_timeout(7000)
        chk(await rp.inner_text('figure figcaption span') == p1, 'con movimiento reducido no rota sola')
        await reducida.close()
        n_img = await pub.evaluate("document.querySelectorAll('figure img').length")
        chk(n_img <= 4, f'solo carga las fotos que va mostrando ({n_img})')

        # 13. fichas: lista y orden
        await pg.click('nav[aria-label=Web] a:has-text("Fichas con fotos")')
        await pg.wait_for_url('**/intranet/web/fichas/')
        n = await pg.locator('main ul li').count()
        chk(n == 12, f'la lista de fichas tiene 12 ({n})')
        await pg.locator('main ul li').last.locator('button[aria-label^="Subir"]').click()
        await pg.wait_for_timeout(800)
        chk(datos()['obras'][-2]['slug'] == slug, 'subir una ficha cambia su orden')

        # 14. logos
        await pg.click('nav[aria-label=Web] a:has-text("Logos")')
        await pg.wait_for_url('**/intranet/web/logos/')
        await pg.fill('input[name=nombre]', 'Entel')
        await pg.select_option('select[name=cliente]', 'ENTEL PCS')
        await pg.set_input_files('input[name=archivo]', f'{P}/logo-prueba.jpg')
        await pg.click('button:has-text("Subir logo")')
        await pg.wait_for_selector('[role=status]:has-text("Logo subido")', timeout=30000)
        l = datos()['logos'][0]
        chk(l['nombre'] == 'Entel' and l['cliente'] == 'ENTEL PCS' and l['visible'], 'logo nuevo queda primero y asociado al cliente')
        from PIL import Image
        im = Image.open(f'{DATA}/logos/{l["archivo"]}')
        px = [q for q in im.getdata() if q[3] > 200]
        grises = [q for q in px if abs(q[0] - 107) <= 8 and abs(q[2] - 128) <= 10]
        chk(im.mode == 'RGBA' and px and len(grises) / len(px) > 0.97, 'logo convertido a gris sin fondo')
        await pub.goto(B + '/')
        chk(l['archivo'] in await pub.get_attribute('.cinta-pista li img', 'src'), 'el logo nuevo sale primero en la cinta')
        borrar = pg.locator('section[aria-labelledby=t-logos] ul li').nth(0).locator('button:has-text("Borrar")')
        await borrar.click()
        await pg.locator('section[aria-labelledby=t-logos] ul li').nth(0).locator('button:has-text("¿Borrar?")').click()
        await pg.wait_for_timeout(800)
        chk(all(x['slug'] != 'entel' for x in datos()['logos']), 'borrar logo (dos pasos) lo elimina')

        # 15. marketing y rutas viejas
        await pg.click('nav[aria-label=Intranet] a:has-text("Marketing")')
        await pg.wait_for_url('**/intranet/marketing/')
        chk(await pg.locator('a:has-text("Abrir el radar")').get_attribute('href') == 'https://claude.ai/artifact/GAtytVond32Kdt5yNQnGsb', 'Marketing abre la planilla del radar')
        chk(await pg.locator('nav[aria-label=Intranet] a[aria-current=page]:has-text("Marketing")').count() == 1, 'el menú marca Marketing')
        await pg.goto(B + f'/intranet/obras/{slug}/')
        chk(pg.url.endswith(f'/intranet/web/fichas/{slug}/'), 'los links viejos de la intranet redirigen')

        # 16. seguridad
        r = await pg.request.post(B + '/api/intranet/accion/', headers={'Origin': 'https://otro-sitio.com', 'Content-Type': 'application/json'}, data=json.dumps({'accion': 'borrarFila', 'n': 1}))
        chk(r.status == 403, f'pedido desde otro sitio rechazado ({r.status})')
        r = await pg.request.get(B + '/media/../contenido.json')
        r2 = await pg.request.get(B + '/media/fotos/..%2F..%2Fcontenido.json')
        chk(r.status == 404 and r2.status == 404, 'no se puede leer la carpeta de datos por /media')
        anon = await b.new_context()
        ap = await anon.new_page()
        r = await ap.request.post(B + '/api/intranet/accion/', data=json.dumps({'accion': 'borrarFila', 'n': 1}), headers={'Content-Type': 'application/json', 'Origin': B})
        chk(r.status == 401, f'sin sesión la API no deja tocar el registro ({r.status})')
        r = await ap.request.get(B + '/intranet/web/registro/', max_redirects=0)
        chk(r.status in (307, 308) and '/intranet/entrar' in r.headers.get('location', ''), f'sin sesión las páginas de la intranet redirigen ({r.status})')
        for _ in range(8):
            await ap.request.post(B + '/api/intranet/entrar/', data=json.dumps({'clave': 'x'}), headers={'Content-Type': 'application/json'})
        r = await ap.request.post(B + '/api/intranet/entrar/', data=json.dumps({'clave': CLAVE}), headers={'Content-Type': 'application/json'})
        chk(r.status == 429, f'después de 8 intentos fallidos bloquea ({r.status})')
        await anon.close()

        # 17. borrar ficha, luego la fila; todo vuelve
        await pg.goto(B + f'/intranet/web/fichas/{slug}/')
        await pg.click('button:has-text("Borrar ficha")')
        await pg.click('button:has-text("Sí, borrar ficha y fotos")')
        await pg.wait_for_url('**/intranet/web/fichas/')
        c = datos()
        chk(all(x['slug'] != slug for x in c['obras']) and all(x['slug'] != slug for x in c['portadas']), 'borrar la ficha la saca también de la portada')
        await pg.goto(B + f'/intranet/web/registro/{nueva_n}/')
        await pg.click('button:has-text("Sacar del registro")')
        await pg.click('button:has-text("Sí, sacarla")')
        await pg.wait_for_url('**/intranet/web/registro/')
        chk(len(datos()['registro']) == 159, 'sacar la obra deja el registro en 159')
        r, txt, _ = await texto_pdf(pub)
        chk('Prueba Apoquindo' not in txt and '1985–2025' in txt, 'el PDF vuelve al registro original')
        r = await pub.request.get(B + f'/obras/{slug}/')
        chk(r.status == 404, f'la página borrada da 404 ({r.status})')
        chk(len(os.listdir(f'{DATA}/historial')) >= 10, 'guarda historial de versiones')

        # 18. páginas públicas
        for ruta in ['/', '/obras/', '/registro/', '/servicios/', '/servicios/sucursales-bancarias/', '/servicios/locales-comerciales/', '/quienes-somos/', '/contacto/', '/sitemap.xml', '/robots.txt']:
            r = await pub.request.get(B + ruta)
            if r.status != 200:
                chk(False, f'{ruta} responde {r.status}')
        chk(True, 'las páginas públicas responden 200')

        await pg.click('button:has-text("Salir")')
        await pg.wait_for_url('**/intranet/entrar/')
        r = await pg.request.post(B + '/api/intranet/accion/', data=json.dumps({'accion': 'moverObra', 'slug': 'x', 'paso': 1}), headers={'Content-Type': 'application/json'})
        chk(r.status == 401, f'después de salir la API pide sesión ({r.status})')
        chk(not errores, f'sin errores de JavaScript ({errores[:2]})')
        await b.close()
    print(f'\n{sum(1 for x in ok if x[0])}/{len(ok)} pruebas OK')


asyncio.run(main())
