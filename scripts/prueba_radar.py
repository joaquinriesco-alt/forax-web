import asyncio, json, os, re, datetime
from zoneinfo import ZoneInfo
from playwright.async_api import async_playwright

# Prueba de punta a punta del radar comercial. Requiere la web corriendo con una carpeta de
# datos nueva, una clave de prueba y una semilla, por ejemplo:
#   DATA_DIR=/tmp/datos-radar ADMIN_PASSWORD=prueba-local-123 \
#   RADAR_CLAVE=<la que imprime scripts/radar_semilla.mjs> npx next start -p 3100
#   BASE=http://localhost:3100 DATA_DIR=/tmp/datos-radar CLAVE=prueba-local-123 \
#   N_NOVEDADES=19 N_ACCIONES=13 AGREGADO=cannon-home-2026-11 NOTA=http://127.0.0.1:8765/nota-cannon-home.html \
#   SALIDA=/tmp python3 scripts/prueba_radar.py
B = os.environ.get('BASE', 'http://localhost:3100')
CLAVE = os.environ.get('CLAVE', 'prueba-local-123')
DATA = os.environ.get('DATA_DIR', 'datos-prueba')
N_NOV = int(os.environ.get('N_NOVEDADES', '18'))
N_ACC = int(os.environ.get('N_ACCIONES', '12'))
SALIDA = os.environ.get('SALIDA', '/tmp')
# Página de prueba con etiquetas og: (python3 -m http.server 8765 -d scripts/prueba; el servidor necesita RADAR_PERMITIR_LOCAL=1)
NOTA = os.environ.get('NOTA', '')
TEXTO_NOTA = (
    'Entre los avances figuran la puesta en marcha de un nuevo centro de distribución, la ampliación de líneas '
    'productivas, la remodelación de tiendas y mejoras en los sistemas de atención al cliente. Maturana explicó que '
    'estas iniciativas buscan sentar las bases para el desarrollo de la empresa. "Este año cerramos con 57 tiendas y '
    'el plan de cobertura apunta a llegar a unas 70 en los próximos 18 meses", precisó el ejecutivo.\n\n'
    'La estrategia se concentrará especialmente fuera de la capital. "Si bien en la RM vamos a seguir creciendo, el '
    'plan contempla principalmente aperturas fuera de Santiago", sostuvo Maturana.\n\n'
    'Pero las ambiciones de Cannon Home no se limitan al mercado chileno.'
)
ok = []


def chk(c, msg):
    ok.append((bool(c), msg))
    print(('OK   ' if c else 'FALLA'), msg)


def disco():
    with open(os.path.join(DATA, 'radar.json'), encoding='utf-8') as f:
        return json.load(f)


async def guardado(pg):
    await pg.wait_for_function("document.querySelector('p[aria-live=polite]')?.textContent === 'Guardado'", timeout=10000)


async def main():
    async with async_playwright() as p:
        chrome = os.environ.get('CHROME')
        b = await p.chromium.launch(**({'executable_path': chrome} if chrome else {}), args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, locale='es-CL', timezone_id='America/Santiago')
        pg = await ctx.new_page()
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))

        # 1. sin sesión
        await pg.goto(B + '/intranet/radar/')
        chk('/intranet/entrar' in pg.url, 'sin sesión el radar redirige a entrar')
        r = await pg.request.post(B + '/api/intranet/radar/', data={'op': 'crearNovedad'})
        chk(r.status == 401, f'sin sesión la API del radar pide entrar ({r.status})')

        await pg.fill('input[name=clave]', CLAVE)
        await pg.click('button[type=submit]')
        await pg.wait_for_url('**/intranet/web/registro/')

        # 2. acceso desde el menú Marketing
        hoy = datetime.date.today().isoformat()
        vencidas = sum(1 for x in disco()['acciones'] if not x['hecha'] and x['vence'] and x['vence'] <= hoy)
        marketing = pg.locator('nav[aria-label=Intranet] a:has-text("Marketing")')
        chk(await marketing.count() == 1, 'el menú de la intranet tiene Marketing')
        aviso = await marketing.locator('.aviso-menu').count()
        chk((aviso == 1) == (vencidas > 0), f'Marketing marca las acciones para hoy o atrasadas ({vencidas})')
        await marketing.click()
        await pg.wait_for_url(B + '/intranet/radar/')
        chk(await pg.locator('h1:has-text("Radar comercial")').count() == 1, 'abre el radar')
        chk(await pg.locator('nav[aria-label=Intranet] a[aria-current=page]:has-text("Marketing")').count() == 1, 'el menú marca Marketing')
        await pg.goto(B + '/intranet/marketing/')
        chk(pg.url.endswith('/intranet/radar/'), '/intranet/marketing/ lleva al radar')

        # 3. semilla cargada
        n = await pg.locator('section[aria-labelledby=t-novedades] ul > li').count()
        chk(n == N_NOV, f'carga las novedades de la semilla ({n})')
        filas = pg.locator('section[aria-labelledby=t-acciones] > ul > li')
        chk(await filas.count() == N_ACC, f'carga las acciones de la semilla ({await filas.count()})')
        fechas = await pg.eval_on_selector_all('section[aria-labelledby=t-acciones] > ul > li input[type=date]', 'els => els.map(e => e.value)')
        chk(fechas == sorted(fechas, key=lambda f: f or '9999'), 'acciones ordenadas por fecha')
        d0 = disco()
        chk(len(d0['novedades']) == N_NOV and len(d0['acciones']) == N_ACC and d0['rev'] >= 1, 'radar.json creado desde la semilla')
        AGREGADO = os.environ.get('AGREGADO', '')
        if AGREGADO:
            chk(d0['novedades'][0]['id'] == AGREGADO and AGREGADO in d0['importados'], f'suma arriba lo de radar-agregar.enc y lo anota ({d0["novedades"][0]["id"]})')
        vinculadas = await pg.locator('section[aria-labelledby=t-acciones] button:has-text("↳")').count()
        chk(vinculadas == sum(1 for a in d0['acciones'] if a['novedad']), f'cada acción muestra su novedad ({vinculadas})')

        # 4. filtros
        await pg.click('[aria-label="Filtrar por radar"] button:has-text("Permisos")')
        np_ = await pg.locator('section[aria-labelledby=t-novedades] ul > li').count()
        chk(np_ == sum(1 for x in d0['novedades'] if x['radar'] == 'permisos'), f'filtro Permisos ({np_})')
        await pg.click('[aria-label="Filtrar por radar"] button:has-text("Todas")')

        primera = pg.locator('section[aria-labelledby=t-novedades] ul > li').first
        id1 = (await primera.get_attribute('id'))[2:]

        # 5. editar título en el lugar, con Enter
        titulo = primera.locator('[aria-label="Título"]')
        await titulo.click()
        await titulo.fill('Título editado en la prueba')
        await titulo.press('Enter')
        await guardado(pg)
        chk(next(x for x in disco()['novedades'] if x['id'] == id1)['titulo'] == 'Título editado en la prueba', 'edita el título y guarda con Enter')

        # 6. guarda solo al dejar de escribir (sin salir del campo)
        det = primera.locator('textarea[aria-label="Detalle"]')
        await det.click()
        await det.press('Control+End')
        await det.type(' Nota de prueba.')
        await pg.wait_for_timeout(1600)
        await guardado(pg)
        chk(disco()['novedades'][0]['detalle'].endswith('Nota de prueba.'), 'guarda solo al dejar de escribir')
        alto = await det.evaluate('e => e.offsetHeight')
        chk(alto > 40, f'el detalle crece con el texto ({alto}px)')

        # 7. Escape deshace
        emp = primera.locator('input[aria-label="Empresa"]')
        antes = await emp.input_value()
        await emp.click()
        await emp.fill('ESTO NO SE GUARDA')
        await emp.press('Escape')
        await pg.wait_for_timeout(1300)
        chk(await emp.input_value() == antes and disco()['novedades'][0]['empresa'] == antes, 'Escape deshace sin guardar')

        # 8. píldoras
        await primera.locator('label:has-text("Fit con Forax") select').select_option('bajo')
        await guardado(pg)
        chk(disco()['novedades'][0]['fit'] == 'bajo', 'cambia el fit')
        await primera.locator('label:has-text("Radar") select').select_option('brokers')
        await guardado(pg)
        chk(disco()['novedades'][0]['radar'] == 'brokers', 'cambia el radar')

        # 9. revisada
        await primera.hover()
        await primera.locator('button:has-text("Marcar revisada")').click()
        await guardado(pg)
        chk(disco()['novedades'][0]['estado'] == 'revisada', 'marca la novedad como revisada')
        chk(await primera.locator('.pildora:has-text("Nueva")').count() == 0, 'se va la marca de nueva')

        # 10. acción desde una novedad
        segunda = pg.locator('section[aria-labelledby=t-novedades] ul > li').nth(1)
        id2 = (await segunda.get_attribute('id'))[2:]
        emp2 = await segunda.locator('input[aria-label="Empresa"]').input_value()
        await segunda.hover()
        await segunda.locator('button:has-text("+ Acción")').click()
        await guardado(pg)
        d = disco()
        nueva = [a for a in d['acciones'] if a['novedad'] == id2 and a['texto'] == f'Contactar a {emp2}']
        chk(len(nueva) == 1, 'crea una acción ligada a la novedad')
        chk(next(x for x in d['novedades'] if x['id'] == id2)['estado'] == 'revisada', 'la novedad pasa a revisada')
        enfocado = await pg.evaluate('document.activeElement?.getAttribute("aria-label")')
        chk(enfocado == 'Qué hacer', 'la acción nueva queda lista para escribir')
        await pg.keyboard.type('Llamar a la gerencia de infraestructura')
        await pg.keyboard.press('Enter')
        await guardado(pg)
        chk(any(a['texto'] == 'Llamar a la gerencia de infraestructura' for a in disco()['acciones']), 'escribe sobre el texto sugerido')

        # 11. acción nueva desde la fila de abajo
        await pg.fill('input[aria-label="Nueva acción"]', 'Llamar por la propuesta de prueba')
        await pg.select_option('label:has-text("Tipo de la nueva acción") select', 'Llamar')
        await pg.press('input[aria-label="Nueva acción"]', 'Enter')
        await guardado(pg)
        a = [x for x in disco()['acciones'] if x['texto'] == 'Llamar por la propuesta de prueba']
        chk(len(a) == 1 and a[0]['tipo'] == 'Llamar', 'agrega una acción con Enter')
        fila = pg.locator(f'li[data-accion="{a[0]["id"]}"]')
        ayer = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
        await fila.locator('input[type=date]').fill(ayer)
        await guardado(pg)
        chk(next(x for x in disco()['acciones'] if x['id'] == a[0]['id'])['vence'] == ayer, 'guarda la fecha')
        clase = await pg.locator(f'li[data-accion="{a[0]["id"]}"] input[type=date]').get_attribute('class')
        chk('B42318' in clase, 'la acción vencida se ve en rojo')
        chk('vencida' in await pg.inner_text('h1 + p'), 'el resumen cuenta las vencidas')
        primera_fila = pg.locator('section[aria-labelledby=t-acciones] > ul > li').first
        chk(await primera_fila.get_attribute('data-accion') == a[0]['id'], 'la vencida sube primera')

        # 12. marcar hecha y deshacer (al marcarla se va a Hechas, por eso click y no check)
        await pg.locator(f'section[aria-labelledby=t-acciones] > ul > li[data-accion="{a[0]["id"]}"] input[type=checkbox]').click()
        await guardado(pg)
        h = next(x for x in disco()['acciones'] if x['id'] == a[0]['id'])
        chk(h['hecha'] and h['hechaEn'], 'marca la acción como hecha')
        chk(await pg.locator('details summary:has-text("1 acción hecha")').count() == 1, 'pasa a Hechas')
        await pg.click('details summary')
        await pg.locator(f'details li[data-accion="{a[0]["id"]}"] input[type=checkbox]').click()
        await guardado(pg)
        h = next(x for x in disco()['acciones'] if x['id'] == a[0]['id'])
        chk(not h['hecha'] and h['hechaEn'] is None, 'desmarcar la devuelve a pendientes')
        chk(sum(1 for x in disco()['acciones'] if x['hecha']) == 0, 'no quedó ninguna otra marcada')

        # 13. descartar y recuperar
        tercera = pg.locator('section[aria-labelledby=t-novedades] ul > li').nth(2)
        id3 = (await tercera.get_attribute('id'))[2:]
        await tercera.hover()
        await tercera.locator('button:has-text("Descartar")').click()
        await guardado(pg)
        chk(await pg.locator(f'#n-{id3}').count() == 0, 'descartar la saca de Activas')
        await pg.click('[aria-label="Estado"] button:has-text("Descartadas")')
        chk(await pg.locator(f'#n-{id3}').count() == 1, 'aparece en Descartadas')
        await pg.locator(f'#n-{id3}').hover()
        await pg.locator(f'#n-{id3} button:has-text("Recuperar")').click()
        await guardado(pg)
        chk(next(x for x in disco()['novedades'] if x['id'] == id3)['estado'] == 'revisada', 'recuperar la devuelve')
        await pg.click('[aria-label="Estado"] button:has-text("Activas")')

        # 14. novedad nueva
        await pg.click('button:has-text("+ Nueva novedad")')
        await guardado(pg)
        enfocado = await pg.evaluate('document.activeElement?.getAttribute("aria-label")')
        chk(enfocado == 'Título', 'la novedad nueva queda lista para escribir')
        await pg.keyboard.type('Nueva sede de prueba en Vitacura')
        await pg.keyboard.press('Enter')
        await guardado(pg)
        n0 = disco()['novedades'][0]
        chk(n0['titulo'] == 'Nueva sede de prueba en Vitacura' and n0['estado'] == 'nueva', 'crea la novedad arriba')
        caja = pg.locator(f'#n-{n0["id"]} input[aria-label="Fuente"]')
        await caja.fill('javascript:alert(1)')
        await caja.press('Enter')
        await guardado(pg)
        chk(disco()['novedades'][0]['fuente'] == '', 'rechaza un enlace que no es web')
        await caja.fill('www.df.cl/empresas')
        await caja.press('Enter')
        await guardado(pg)
        chk(disco()['novedades'][0]['fuente'] == 'https://www.df.cl/empresas', 'completa https en el enlace')
        chk(await pg.locator(f'#n-{n0["id"]} a:has-text("Abrir")').get_attribute('href') == 'https://www.df.cl/empresas', 'muestra el enlace para abrir')

        # 15. borrar (dos pasos) una novedad con acciones
        await pg.locator(f'#n-{id2}').hover()
        await pg.locator(f'#n-{id2} button:has-text("Borrar")').click()
        chk(any(x['id'] == id2 for x in disco()['novedades']), 'el primer clic de Borrar no borra')
        await pg.locator(f'#n-{id2} button:has-text("¿Borrar?")').click()
        await guardado(pg)
        d = disco()
        chk(not any(x['id'] == id2 for x in d['novedades']), 'borra la novedad')
        chk(all(x['novedad'] != id2 for x in d['acciones']) and any(x['texto'] == 'Llamar a la gerencia de infraestructura' for x in d['acciones']), 'sus acciones quedan, sin el vínculo')

        # 16. borrar acción
        fila = pg.locator(f'li[data-accion="{a[0]["id"]}"]')
        await fila.locator('button:has-text("Borrar")').click()
        await fila.locator('button:has-text("¿Borrar?")').click()
        await guardado(pg)
        chk(not any(x['id'] == a[0]['id'] for x in disco()['acciones']), 'borra la acción')

        # 17. queda guardado al recargar
        await pg.reload()
        chk(await pg.locator(f'#n-{id1} [aria-label="Título"]').input_value() == 'Título editado en la prueba', 'los cambios siguen al recargar')
        hist = os.listdir(os.path.join(DATA, 'historial-radar'))
        chk(len(hist) >= 10, f'guarda historial de versiones ({len(hist)})')

        # 17b. pegar noticias
        caja = pg.locator('#pegar-noticia')
        await caja.fill(TEXTO_NOTA)
        await pg.click('button:has-text("Agregar al radar")')
        await pg.wait_for_selector('text=Quedó arriba como novedad nueva')
        await guardado(pg)
        n0 = disco()['novedades'][0]
        chk(n0['empresa'] == 'Cannon Home', f'texto pegado: detecta la empresa ({n0["empresa"]})')
        chk('57 tiendas' in n0['monto'], f'texto pegado: saca la cifra ({n0["monto"]})')
        chk(n0['radar'] == 'expansion' and n0['estado'] == 'nueva' and n0['fuente'] == '', 'texto pegado: queda como expansión nueva, sin fuente')
        chk(n0['fecha'] == datetime.datetime.now(ZoneInfo('America/Santiago')).date().isoformat(), 'texto pegado: fecha de hoy')
        chk('Maturana' in n0['detalle'] and len(n0['titulo']) <= 160, 'texto pegado: título corto y el texto entero en el detalle')
        chk(await pg.evaluate('document.activeElement?.getAttribute("aria-label")') == 'Título', 'queda listo para corregir el título')
        chk(await caja.input_value() == '', 'la caja se limpia')
        if NOTA:
            await caja.fill(f'Mira esta: {NOTA} ojo con esto')
            await pg.click('button:has-text("Agregar al radar")')
            await pg.wait_for_selector('text=Quedó arriba como novedad nueva')
            await guardado(pg)
            n0 = disco()['novedades'][0]
            chk(n0['titulo'] == 'Cannon Home acelera su expansión y apunta a 70 tiendas', f'enlace: toma el título de la página sin el nombre del diario ({n0["titulo"]})')
            chk(n0['fecha'] == '2026-11-28', f'enlace: toma la fecha de publicación en hora de Chile ({n0["fecha"]})')
            chk(n0['fuente'] == NOTA, 'enlace: guarda la fuente')
            chk('US$ 12 millones' in n0['monto'] and '20.000 m²' in n0['monto'], f'enlace: saca monto y m² ({n0["monto"]})')
            chk(n0['detalle'].startswith('La cadena de productos para el hogar') and 'ojo con esto' in n0['detalle'], 'enlace: bajada de la página más el texto pegado')
            chk(n0['empresa'] == 'Cannon Home', 'enlace: detecta la empresa')
        r = await pg.request.post(B + '/api/intranet/radar/', data={'op': 'pegarNoticia', 'texto': '   '})
        chk(r.status == 400, f'pegar vacío da error ({r.status})')

        # 18. seguridad y sitio público
        r = await pg.request.post(B + '/api/intranet/radar/', data={'op': 'crearNovedad'}, headers={'Origin': 'https://otro-sitio.com'})
        chk(r.status == 403, f'pedido desde otro sitio rechazado ({r.status})')
        r = await pg.request.post(B + '/api/intranet/radar/', data={'op': 'nada'})
        chk(r.status == 400, f'operación desconocida rechazada ({r.status})')
        r = await pg.request.post(B + '/api/intranet/radar/', data={'op': 'editarAccion', 'id': 'no-existe', 'campos': {'texto': 'x'}})
        chk(r.status == 400 and 'ya no existe' in (await r.json())['error'], 'id inexistente da un error claro')
        r = await pg.request.get(B + '/media/radar.json')
        r2 = await pg.request.get(B + '/media/historial-radar/x.json')
        chk(r.status == 404 and r2.status == 404, f'el radar no se puede leer por /media ({r.status}, {r2.status})')
        r = await pg.request.get(B + '/')
        chk(r.status == 200, 'el sitio público sigue respondiendo')

        await pg.screenshot(path=f'{SALIDA}/radar-escritorio.png', full_page=False)
        movil = await ctx.new_page()
        await movil.set_viewport_size({'width': 390, 'height': 844})
        await movil.goto(B + '/intranet/radar/')
        ancho = await movil.evaluate('document.documentElement.scrollWidth')
        chk(ancho <= 390, f'en el teléfono no se sale de la pantalla ({ancho}px)')
        await movil.screenshot(path=f'{SALIDA}/radar-movil.png', full_page=False)
        await movil.locator('#acciones').scroll_into_view_if_needed()
        await movil.screenshot(path=f'{SALIDA}/radar-movil-acciones.png', full_page=False)

        # 19. salir
        await pg.click('header button:has-text("Salir")')
        await pg.wait_for_url('**/intranet/entrar/')
        r = await pg.request.post(B + '/api/intranet/radar/', data={'op': 'crearNovedad'})
        chk(r.status == 401, f'después de salir la API pide sesión ({r.status})')
        chk(not errores, f'sin errores de JavaScript ({errores})')
        await b.close()

    print(f'\n{sum(1 for c, _ in ok if c)}/{len(ok)} pruebas OK')


asyncio.run(main())
