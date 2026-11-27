import asyncio, json, os, re
from playwright.async_api import async_playwright
import os
# Prueba de punta a punta de la intranet. Requiere la web corriendo con una carpeta de datos
# nueva y una clave de prueba, por ejemplo:
#   DATA_DIR=/tmp/datos-prueba ADMIN_PASSWORD=prueba-local-123 npx next start -p 3100
#   BASE=http://localhost:3100 DATA_DIR=/tmp/datos-prueba CLAVE=prueba-local-123 \
#   IMAGENES=carpeta-con-foto-a.jpg-foto-b-exif6.jpg-chica.jpg-no-imagen.jpg-logo-prueba.jpg \
#   CHROME=/ruta/a/chrome python3 scripts/prueba_intranet.py
B = os.environ.get('BASE', 'http://localhost:3100')
P = os.environ.get('IMAGENES', 'prueba')
CLAVE = os.environ.get('CLAVE', 'prueba-local-123')
DATA = os.environ.get('DATA_DIR', 'datos-prueba')
ok = []
def chk(c, msg):
    ok.append((bool(c), msg)); print(('OK   ' if c else 'FALLA'), msg)

async def main():
    async with async_playwright() as p:
        chrome = os.environ.get('CHROME')
        b = await p.chromium.launch(**({'executable_path': chrome} if chrome else {}), args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
        pg = await ctx.new_page()
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))

        # 1. login
        await pg.goto(B + '/intranet/')
        chk('/intranet/entrar' in pg.url, 'sin sesión redirige a entrar')
        await pg.fill('input[name=clave]', 'clave-mala-000')
        await pg.click('button[type=submit]')
        await pg.wait_for_selector('.aviso-error')
        chk('Clave incorrecta' in await pg.inner_text('.aviso-error'), 'clave mala muestra error')
        await pg.fill('input[name=clave]', CLAVE)
        await pg.click('button[type=submit]')
        await pg.wait_for_url(B + '/intranet/')
        chk(await pg.locator('h1:has-text("Intranet")').count() == 1, 'clave buena entra al panel')
        cookie = [c for c in await ctx.cookies() if c['name'] == 'forax_intranet'][0]
        chk(cookie['httpOnly'] and cookie['sameSite'] == 'Strict', 'cookie httpOnly y SameSite=Strict')
        n_obras = await pg.locator('#t-obras ~ ul li, section[aria-labelledby=t-obras] ul li').count()
        chk(n_obras == 11, f'panel lista 11 obras ({n_obras})')
        n_logos = await pg.locator('section[aria-labelledby=t-logos] ul li').count()
        chk(n_logos == 18, f'panel lista 18 logos ({n_logos})')
        
        # 2. agregar obra del registro
        await pg.click('a:has-text("Agregar obra")')
        await pg.wait_for_url('**/intranet/obras/nueva/')
        await pg.fill('input[type=search]', 'tienda express mall plaza tobalaba')
        await pg.wait_for_timeout(200)
        filas = await pg.locator('ul li').count()
        chk(filas == 1, f'búsqueda deja 1 obra ({filas})')
        await pg.click('button:has-text("Crear página")')
        await pg.wait_for_url(re.compile(r'.*/intranet/obras/(?!nueva)[a-z0-9-]+/$'))
        slug = pg.url.rstrip('/').split('/')[-1]
        chk(bool(slug), f'crea página y abre el editor ({slug})')

        # 3. subir fotos (una buena, una con EXIF girado, una muy chica, una que no es imagen)
        await pg.set_input_files('input[type=file]', [f'{P}/foto-a.jpg', f'{P}/foto-b-exif6.jpg', f'{P}/chica.jpg', f'{P}/no-imagen.jpg'])
        await pg.wait_for_selector('[role=status]:has-text("2 fotos subidas")', timeout=60000)
        err = await pg.inner_text('.aviso-error')
        chk('chica.jpg' in err and 'no-imagen.jpg' in err, 'avisa las 2 que no sirven, con su nombre')
        await pg.wait_for_timeout(500)
        n = await pg.locator('section[aria-labelledby=t-fotos] ul li').count()
        chk(n == 2, f'quedan 2 fotos ({n})')
        c = json.load(open(f'{DATA}/contenido.json'))
        o = [x for x in c['obras'] if x['slug'] == slug][0]
        fb = o['fotos'][1]
        chk(fb['w'] < fb['h'], f'la foto con EXIF girado queda vertical ({fb["w"]}x{fb["h"]})')
        archivos = os.listdir(f'{DATA}/fotos/{slug}')
        chk(len(archivos) >= 6, f'genera varios tamaños webp ({len(archivos)} archivos)')
        chk(os.path.exists(f'{DATA}/posts/{slug}-{fb["id"]}.jpg'), 'genera la imagen 4:5 para redes')
        chk(os.path.exists(f'{DATA}/og/{slug}-{o["fotos"][0]["id"]}.jpg'), 'genera la imagen para compartir de la portada')

        # 4. portada de la obra y del inicio
        await pg.locator('section[aria-labelledby=t-fotos] ul li').nth(1).locator('button:has-text("Portada")').click()
        await pg.wait_for_timeout(800)
        c = json.load(open(f'{DATA}/contenido.json')); o = [x for x in c['obras'] if x['slug'] == slug][0]
        chk(o['fotos'][0]['id'] == fb['id'], 'Portada deja esa foto primera')
        await pg.locator('section[aria-labelledby=t-fotos] ul li').nth(0).locator('button:has-text("Usar en el inicio")').click()
        await pg.wait_for_timeout(800)
        c = json.load(open(f'{DATA}/contenido.json'))
        chk(c['portada'] == {'slug': slug, 'foto': fb['id']}, 'Usar en el inicio cambia la portada del sitio')

        # 5. textos
        await pg.fill('input[name=titulo]', 'Tienda Entel Mall Plaza Tobalaba')
        await pg.fill('textarea[name=alcance]', 'Habilitación completa\nMobiliario de marca\nIluminación')
        await pg.click('button:has-text("Guardar cambios")')
        await pg.wait_for_selector('[role=status]:has-text("Cambios guardados")')
        c = json.load(open(f'{DATA}/contenido.json')); o = [x for x in c['obras'] if x['slug'] == slug][0]
        chk(o['titulo'] == 'Tienda Entel Mall Plaza Tobalaba' and len(o['alcance']) == 3, 'guarda título y alcance')

        # 6. la web pública lo refleja
        pub = await ctx.new_page()
        await pub.goto(B + '/')
        hero = await pub.get_attribute('figure img', 'src')
        chk(f'/media/fotos/{slug}/{fb["id"]}-' in hero, 'el inicio muestra la nueva portada')
        chk('Tienda Entel Mall Plaza Tobalaba' in await pub.inner_text('figure figcaption'), 'el pie de foto del inicio usa el título nuevo')
        await pub.goto(B + f'/obras/{slug}/')
        chk('Tienda Entel Mall Plaza Tobalaba' in await pub.inner_text('h1'), 'la página pública de la obra existe')
        chk(await pub.locator('article img').count() == 2, 'la página pública muestra las 2 fotos')
        og = await pub.get_attribute('meta[property="og:image"]', 'content')
        r = await pub.request.get(og.replace('https://forax.cl', B))
        chk(r.status == 200 and r.headers['content-type'] == 'image/jpeg', f'la imagen para compartir responde ({r.status})')
        await pub.goto(B + '/obras/')
        chk(await pub.locator(f'a[href="/obras/{slug}/"]').count() >= 1, 'aparece en la lista de obras')
        await pub.goto(B + '/registro/')
        chk(await pub.locator(f'#registro a[href="/obras/{slug}/"]').count() == 1, 'el registro enlaza la nueva página')

        # 7. logos
        await pg.goto(B + '/intranet/')
        await pg.fill('input[name=nombre]', 'Entel')
        await pg.select_option('select[name=cliente]', 'ENTEL PCS')
        await pg.set_input_files('input[name=archivo]', f'{P}/logo-prueba.jpg')
        await pg.click('button:has-text("Subir logo")')
        await pg.wait_for_selector('[role=status]:has-text("Logo subido")', timeout=30000)
        c = json.load(open(f'{DATA}/contenido.json'))
        l = c['logos'][0]
        chk(l['nombre'] == 'Entel' and l['cliente'] == 'ENTEL PCS' and l['visible'], 'logo nuevo queda primero y asociado al cliente')
        from PIL import Image
        im = Image.open(f'{DATA}/logos/{l["archivo"]}')
        px = [q for q in im.getdata() if q[3] > 200]
        grises = [q for q in px if abs(q[0]-107) <= 8 and abs(q[2]-128) <= 10]
        transp = sum(1 for q in im.getdata() if q[3] == 0)
        chk(im.mode == 'RGBA' and px and len(grises) / len(px) > 0.97 and transp > 0, f'logo convertido a gris sin fondo ({im.size}, {len(grises)}/{len(px)} gris)')
        await pub.goto(B + '/')
        src0 = await pub.get_attribute('.cinta-pista li img', 'src')
        chk(l['archivo'] in src0, 'el logo nuevo sale primero en la cinta del inicio')
        await pub.goto(B + f'/obras/{slug}/')
        chk(await pub.locator(f'img[src*="{l["archivo"]}"]').count() == 1, 'el logo aparece en la página de la obra de ese cliente')
        await pg.locator('section[aria-labelledby=t-logos] ul li').nth(0).locator('button:has-text("Ocultar")').click()
        await pg.wait_for_timeout(800)
        await pub.goto(B + '/')
        chk(await pub.locator(f'.cinta img[src*="{l["archivo"]}"]').count() == 0, 'ocultar lo saca de la web')
        borrar = pg.locator('section[aria-labelledby=t-logos] ul li').nth(0).locator('button:has-text("Borrar")')
        await borrar.click()
        await pg.locator('section[aria-labelledby=t-logos] ul li').nth(0).locator('button:has-text("¿Borrar?")').click()
        await pg.wait_for_timeout(800)
        c = json.load(open(f'{DATA}/contenido.json'))
        chk(all(x['slug'] != 'entel' for x in c['logos']) and not os.path.exists(f'{DATA}/logos/{l["archivo"]}'), 'borrar logo (dos pasos) lo elimina y borra el archivo')

        # 8. seguridad
        r = await pg.request.post(B + '/api/intranet/accion/', headers={'Origin': 'https://otro-sitio.com', 'Content-Type': 'application/json'}, data=json.dumps({'accion': 'borrarObra', 'slug': slug}))
        chk(r.status == 403, f'pedido desde otro sitio rechazado ({r.status})')
        r = await pg.request.get(B + '/media/../contenido.json')
        r2 = await pg.request.get(B + '/media/fotos/..%2F..%2Fcontenido.json')
        chk(r.status == 404 and r2.status == 404, f'no se puede leer la carpeta de datos por /media ({r.status}, {r2.status})')
        anon = await b.new_context()
        ap = await anon.new_page()
        for _ in range(8):
            await ap.request.post(B + '/api/intranet/entrar/', data=json.dumps({'clave': 'x'}), headers={'Content-Type': 'application/json'})
        r = await ap.request.post(B + '/api/intranet/entrar/', data=json.dumps({'clave': CLAVE}), headers={'Content-Type': 'application/json'})
        chk(r.status == 429, f'después de 8 intentos fallidos bloquea, incluso con la clave buena ({r.status})')
        await anon.close()

        # 9. borrar foto y página
        await pg.goto(B + f'/intranet/obras/{slug}/')
        li = pg.locator('section[aria-labelledby=t-fotos] ul li').nth(1)
        await li.locator('button:has-text("Borrar")').click()
        await li.locator('button:has-text("¿Borrar foto?")').click()
        await pg.wait_for_timeout(800)
        chk(await pg.locator('section[aria-labelledby=t-fotos] ul li').count() == 1, 'borrar foto la saca')
        await pg.click('button:has-text("Borrar página")')
        await pg.click('button:has-text("Sí, borrar página y fotos")')
        await pg.wait_for_url(B + '/intranet/')
        c = json.load(open(f'{DATA}/contenido.json'))
        chk(all(x['slug'] != slug for x in c['obras']) and c['portada'] is None, 'borrar página la saca y la portada vuelve a la de defecto')
        await pub.goto(B + '/')
        hero = await pub.get_attribute('figure img', 'src')
        chk('scotiabank-business-center-torre-titanium' in hero, 'el inicio vuelve a la primera obra')
        r = await pub.request.get(B + f'/obras/{slug}/')
        chk(r.status == 404, f'la página borrada da 404 ({r.status})')
        hist = os.listdir(f'{DATA}/historial')
        chk(len(hist) >= 5, f'guarda historial de versiones ({len(hist)})')

        await pg.click('button:has-text("Salir")')
        await pg.wait_for_url('**/intranet/entrar/')
        r = await pg.request.post(B + '/api/intranet/accion/', data=json.dumps({'accion': 'moverObra', 'slug': 'x', 'paso': 1}), headers={'Content-Type': 'application/json'})
        chk(r.status == 401, f'después de salir la API pide sesión ({r.status})')
        chk(not errores, f'sin errores de JavaScript ({errores[:2]})')
        await b.close()
    print(f'\n{sum(1 for x in ok if x[0])}/{len(ok)} pruebas OK')
asyncio.run(main())
