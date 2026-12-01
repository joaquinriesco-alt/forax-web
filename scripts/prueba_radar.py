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
# Notas de prueba para subir: un PDF y dos capturas de la misma nota que se solapan (como al hacer scroll).
PRUEBAS = os.environ.get('IMAGENES', 'scripts/prueba')
PDF = os.path.join(PRUEBAS, 'nota-df.pdf')
CAPTURAS = [os.path.join(PRUEBAS, 'captura-df-1.png'), os.path.join(PRUEBAS, 'captura-df-2.png')]
TITULO_DF = 'Cannon Home acelera su expansión y apunta a 70 tiendas en 18 meses'
# Como en el DF: titular pegado a la bajada, sin espacio, y el año mal leído por el OCR ("20726").
CAPTURA_JUNTA = os.path.join(PRUEBAS, 'captura-df-junta.png')
TITULO_JUNTA = 'Cannon Home pone el foco en regiones para llegar a 70 tiendas y avanza con plan de inversión de US$ 10 millones'
# Registro de pedidos de la IA simulada (scripts/prueba/ia_simulada.py). Vacío: el servidor corre sin IA.
IA_PEDIDOS = os.environ.get('IA_PEDIDOS', '')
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


def adjuntos_en_disco():
    d = os.path.join(DATA, 'radar-adjuntos')
    return sorted(os.listdir(d)) if os.path.isdir(d) else []


def pedidos_ia():
    if not IA_PEDIDOS or not os.path.exists(IA_PEDIDOS):
        return []
    with open(IA_PEDIDOS, encoding='utf-8') as f:
        return [json.loads(l) for l in f if l.strip()]


def accion_de(id_):
    return next(x for x in disco()['acciones'] if x['id'] == id_)


async def abrir(pg, id_):
    """Abre la ficha de una acción (si está cerrada)."""
    if await pg.locator(f'#ficha-{id_}').count() == 0:
        await pg.locator(f'li[data-accion="{id_}"] button[aria-expanded=false]').click()
    await pg.wait_for_selector(f'#ficha-{id_}')


async def guardado(pg):
    await pg.wait_for_function("document.querySelector('p[aria-live=polite]')?.textContent === 'Guardado'", timeout=10000)


async def main():
    async with async_playwright() as p:
        chrome = os.environ.get('CHROME')
        b = await p.chromium.launch(**({'executable_path': chrome} if chrome else {}), args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1280, 'height': 900}, locale='es-CL', timezone_id='America/Santiago', permissions=['clipboard-read', 'clipboard-write'])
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
        n = await pg.locator('section[aria-labelledby=t-novedades] > ul > li').count()
        chk(n == N_NOV, f'carga las novedades de la semilla ({n})')
        filas = pg.locator('section[aria-labelledby=t-acciones] > ul > li')
        chk(await filas.count() == N_ACC, f'carga las acciones de la semilla ({await filas.count()})')
        d0 = disco()
        orden = await pg.eval_on_selector_all('section[aria-labelledby=t-acciones] > ul > li', 'els => els.map(e => e.dataset.accion)')
        vence = {a['id']: a['vence'] for a in d0['acciones']}
        fechas = [vence[i] for i in orden]
        chk(fechas == sorted(fechas, key=lambda f: f or '9999'), 'acciones ordenadas por fecha')
        y_acc = await pg.locator('#t-acciones').evaluate('e => e.getBoundingClientRect().top')
        y_nov = await pg.locator('#t-novedades').evaluate('e => e.getBoundingClientRect().top')
        chk(y_acc < y_nov, 'las acciones salen primero, las novedades abajo')
        chk(await pg.locator('section[aria-labelledby=t-acciones] [id^="ficha-"]').count() == 0, 'las fichas parten cerradas')
        chk(len(d0['novedades']) == N_NOV and len(d0['acciones']) == N_ACC and d0['rev'] >= 1, 'radar.json creado desde la semilla')
        AGREGADO = os.environ.get('AGREGADO', '')
        if AGREGADO:
            chk(d0['novedades'][0]['id'] == AGREGADO and AGREGADO in d0['importados'], f'suma arriba lo de radar-agregar.enc y lo anota ({d0["novedades"][0]["id"]})')
        if AGREGADO:
            chk(next(a for a in d0['acciones'] if a['id'] == 'cannon-home-accion-1')['novedades'] == [AGREGADO], 'el vínculo antiguo (una novedad) pasa a la lista nueva')
        vinculadas = await pg.locator('section[aria-labelledby=t-acciones] [data-cuenta-noticias]').count()
        chk(vinculadas == sum(1 for a in d0['acciones'] if a['novedades']), f'cada acción dice cuántas noticias tiene ({vinculadas})')

        # 3b. tocar una acción abre su ficha con la noticia y las notas
        a1 = next(a for a in d0['acciones'] if a['novedades'])
        n1 = next(x for x in d0['novedades'] if x['id'] == a1['novedades'][0])
        await pg.locator(f'li[data-accion="{a1["id"]}"] button[aria-expanded=false]').click()
        ficha = pg.locator(f'#ficha-{a1["id"]}')
        chk(await ficha.is_visible(), 'al tocar la acción se abre su ficha')
        tarjeta = ficha.locator(f'[data-noticia="{n1["id"]}"]')
        chk(await tarjeta.count() == 1 and n1['titulo'][:30] in await tarjeta.inner_text(), 'la ficha muestra la noticia vinculada')
        notas = ficha.locator('textarea[aria-label="Mis notas"]')
        await notas.click()
        await notas.type('Gerente de infraestructura: Pablo. Ojo con el plazo de marzo.')
        await notas.blur()
        await guardado(pg)
        chk(accion_de(a1['id'])['notas'] == 'Gerente de infraestructura: Pablo. Ojo con el plazo de marzo.', 'guarda mis notas en la acción')
        await pg.locator(f'li[data-accion="{a1["id"]}"] button[aria-label="Cerrar la ficha"]').click()
        chk(await ficha.count() == 0, 'se cierra con la flecha')
        chk('con notas' in await pg.locator(f'li[data-accion="{a1["id"]}"]').inner_text(), 'la fila avisa que tiene notas')

        # 4. filtros
        await pg.click('[aria-label="Filtrar por radar"] button:has-text("Permisos")')
        np_ = await pg.locator('section[aria-labelledby=t-novedades] > ul > li').count()
        chk(np_ == sum(1 for x in d0['novedades'] if x['radar'] == 'permisos'), f'filtro Permisos ({np_})')
        await pg.click('[aria-label="Filtrar por radar"] button:has-text("Todas")')

        primera = pg.locator('section[aria-labelledby=t-novedades] > ul > li').first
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
        segunda = pg.locator('section[aria-labelledby=t-novedades] > ul > li').nth(1)
        id2 = (await segunda.get_attribute('id'))[2:]
        emp2 = await segunda.locator('input[aria-label="Empresa"]').input_value()
        await segunda.hover()
        await segunda.locator('button:has-text("+ Acción")').click()
        await guardado(pg)
        d = disco()
        nueva = [a for a in d['acciones'] if a['novedades'] == [id2] and a['texto'] == f'Contactar a {emp2}']
        chk(len(nueva) == 1, 'crea una acción ligada a la novedad')
        chk(await pg.locator(f'#ficha-{nueva[0]["id"]} [data-noticia="{id2}"]').count() == 1, 'la acción nueva se abre con su noticia')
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
        await abrir(pg, a[0]['id'])
        ayer = (datetime.date.today() - datetime.timedelta(days=1)).isoformat()
        await fila.locator('input[type=date]').fill(ayer)
        await guardado(pg)
        chk(accion_de(a[0]['id'])['vence'] == ayer, 'guarda la fecha')
        await fila.locator('button[aria-label="Cerrar la ficha"]').click()
        clase = await fila.evaluate("li => [...li.querySelectorAll('button[aria-expanded=false] span')].find(s => !s.children.length && s.textContent.includes('vencida'))?.className || ''")
        chk('B42318' in clase, 'la acción vencida se ve en rojo')
        chk('vencida' in await pg.inner_text('h1 + p'), 'el resumen cuenta las vencidas')
        primera_fila = pg.locator('section[aria-labelledby=t-acciones] > ul > li').first
        chk(await primera_fila.get_attribute('data-accion') == a[0]['id'], 'la vencida sube primera')

        # 11b. acción nueva ya ligada a una noticia, desde la misma fila
        id_nov = d0['novedades'][3]['id']
        await pg.fill('input[aria-label="Nueva acción"]', 'Escribirle al gerente por la nota')
        await pg.select_option('select[aria-label="Noticia de la nueva acción"]', id_nov)
        await pg.press('input[aria-label="Nueva acción"]', 'Enter')
        await guardado(pg)
        a2 = next(x for x in disco()['acciones'] if x['texto'] == 'Escribirle al gerente por la nota')
        chk(a2['novedades'] == [id_nov], 'la acción nueva puede nacer ligada a una noticia')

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
        tercera = pg.locator('section[aria-labelledby=t-novedades] > ul > li').nth(2)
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
        chk(all(id2 not in x['novedades'] for x in d['acciones']) and any(x['texto'] == 'Llamar a la gerencia de infraestructura' for x in d['acciones']), 'sus acciones quedan, sin el vínculo')

        # 16. borrar acción (desde su ficha, en dos pasos)
        fila = pg.locator(f'li[data-accion="{a[0]["id"]}"]')
        await abrir(pg, a[0]['id'])
        await fila.locator('button:has-text("Borrar acción")').click()
        await fila.locator('button:has-text("¿Borrar la acción?")').click()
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

        # 17c. subir la nota en PDF a novedades
        antes_adj = len(adjuntos_en_disco())
        caja_nov = pg.locator('form[data-agregar-noticia="novedades"]')
        await caja_nov.locator('input[type=file]').set_input_files(PDF)
        chk(await caja_nov.locator('li:has-text("nota-df.pdf")').count() == 1, 'muestra el archivo elegido antes de subir')
        await caja_nov.locator('button:has-text("Agregar al radar")').click()
        await pg.wait_for_selector('text=Quedó arriba como novedad nueva', timeout=60000)
        await guardado(pg)
        n0 = disco()['novedades'][0]
        chk(n0['titulo'] == TITULO_DF, f'PDF: toma el titular ({n0["titulo"]})')
        chk(n0['fecha'] == '2026-12-01', f'PDF: toma la fecha de la firma ({n0["fecha"]})')
        chk(n0['empresa'] == 'Cannon Home' and 'US$ 12 millones' in n0['monto'], f'PDF: empresa y cifras ({n0["empresa"]}; {n0["monto"]})')
        chk('Rodrigo Maturana' in n0['detalle'] + n0['texto'] and 'Suscríbete' not in n0['detalle'], 'PDF: el cuerpo de la nota, sin el ruido de la página')
        chk(len(n0['adjuntos']) == 1 and n0['adjuntos'][0]['tipo'] == 'pdf' and len(adjuntos_en_disco()) == antes_adj + 1, 'PDF: guarda el original')
        url_pdf = await pg.locator(f'#n-{n0["id"]} a:has-text("nota-df.pdf")').get_attribute('href')
        r = await pg.request.get(B + url_pdf)
        chk(r.status == 200 and r.headers.get('content-type') == 'application/pdf' and (await r.body())[:5] == b'%PDF-', f'PDF: se abre desde la novedad ({r.status})')
        id_pdf = n0['id']

        # 17d. dos capturas de la misma nota quedan en una sola novedad, sin repetir el pedazo que se solapa
        await caja_nov.locator('input[type=file]').set_input_files(CAPTURAS)
        await caja_nov.locator('button:has-text("Agregar al radar")').click()
        await pg.wait_for_selector('text=Quedó arriba como novedad nueva', timeout=90000)
        await guardado(pg)
        n0 = disco()['novedades'][0]
        cuerpo = n0['detalle'] + '\n' + n0['texto']
        chk(n0['titulo'] == TITULO_DF, f'fotos: lee el titular con OCR ({n0["titulo"]})')
        chk(len(n0['adjuntos']) == 2 and all(x['tipo'] == 'imagen' for x in n0['adjuntos']), 'fotos: guarda las dos capturas')
        chk(cuerpo.count('Rodrigo Maturana') == 1 and 'fuera de la capital' in cuerpo, 'fotos: junta las capturas sin repetir lo que se solapa')
        r = await pg.request.get(B + f'/api/intranet/radar/adjunto/{n0["adjuntos"][0]["archivo"]}/')
        chk(r.status == 200 and r.headers.get('content-type') == 'image/jpeg', f'fotos: se abren como JPG ({r.status})')
        id_fotos = n0['id']

        # 17d2. titular pegado a la bajada (como en el DF) y año mal leído
        await caja_nov.locator('input[type=file]').set_input_files(CAPTURA_JUNTA)
        await caja_nov.locator('button:has-text("Agregar al radar")').click()
        await pg.wait_for_selector('text=Quedó arriba como novedad nueva', timeout=60000)
        await guardado(pg)
        n0 = disco()['novedades'][0]
        chk(n0['titulo'] == TITULO_JUNTA, f'foto del DF: separa el titular de la bajada por el tamaño de la letra ({n0["titulo"]})')
        chk(n0['detalle'].startswith('La cadena abrirá locales en Antofagasta'), 'foto del DF: el resumen parte con la bajada')
        chk(n0['fecha'] == '2026-11-30', f'foto del DF: toma la fecha aunque el año salga mal leído ({n0["fecha"]})')

        # 17e. en la ficha de una acción: subir una noticia, elegir una del radar y quitarla
        acc = next(x for x in disco()['acciones'] if x['texto'] == 'Escribirle al gerente por la nota')
        await abrir(pg, acc['id'])
        ficha = pg.locator(f'#ficha-{acc["id"]}')
        await ficha.locator('input[type=file]').set_input_files(CAPTURAS[0])
        await ficha.locator('button:has-text("Agregar a la acción")').click()
        await ficha.locator('text=Quedó en esta acción').wait_for(timeout=60000)
        await guardado(pg)
        d = disco()
        nueva_n = d['novedades'][0]
        chk(nueva_n['id'] in accion_de(acc['id'])['novedades'] and nueva_n['estado'] == 'revisada', 'subida desde la acción: queda vinculada y como revisada')
        tarjeta = ficha.locator(f'[data-noticia="{nueva_n["id"]}"]')
        chk(await tarjeta.count() == 1 and await tarjeta.locator('a:has-text("Foto")').count() == 1, 'la ficha muestra la noticia nueva con su foto')
        await ficha.locator('select[aria-label="Vincular una novedad del radar"]').select_option(id_pdf)
        await guardado(pg)
        chk(accion_de(acc['id'])['novedades'][-1] == id_pdf, 'elige una noticia que ya estaba en el radar')
        texto_pdf = await ficha.locator(f'[data-noticia="{id_pdf}"]').inner_text()
        chk('Leer la nota completa' in texto_pdf or 'Rodrigo Maturana' in texto_pdf, 'la ficha deja leer la nota para llamar informado')
        await ficha.locator(f'[data-noticia="{id_pdf}"] button:has-text("Quitar")').click()
        await ficha.locator(f'[data-noticia="{id_pdf}"] button:has-text("¿Quitar de la acción?")').click()
        await guardado(pg)
        chk(id_pdf not in accion_de(acc['id'])['novedades'] and any(x['id'] == id_pdf for x in disco()['novedades']), 'quitar la saca de la acción, no del radar')
        await ficha.locator(f'#pegar-{acc["id"]}').fill(TEXTO_NOTA)
        await ficha.locator('button:has-text("Agregar a la acción")').click()
        await ficha.locator('text=Quedó en esta acción').wait_for(timeout=30000)
        await guardado(pg)
        chk(disco()['novedades'][0]['id'] in accion_de(acc['id'])['novedades'], 'también se puede pegar texto o enlace dentro de la acción')

        # 17f. archivos que no sirven y borrado de adjuntos
        antes_adj = len(adjuntos_en_disco())
        r = await pg.request.post(B + '/api/intranet/radar/noticia/', multipart={'archivo': {'name': 'falso.pdf', 'mimeType': 'application/pdf', 'buffer': b'esto no es un pdf'}})
        chk(r.status == 400 and 'no es un PDF' in (await r.json())['error'], f'rechaza un archivo que no es PDF ni foto ({r.status})')
        chk(len(adjuntos_en_disco()) == antes_adj, 'no deja archivos sueltos al rechazar')
        r = await pg.request.post(B + '/api/intranet/radar/noticia/', multipart={'texto': ''})
        chk(r.status == 400, f'subir vacío da error ({r.status})')
        r = await pg.request.get(B + '/api/intranet/radar/adjunto/no-existe123.pdf/')
        r2 = await pg.request.get(B + '/api/intranet/radar/adjunto/..%2Fradar.json/')
        chk(r.status == 404 and r2.status == 404, f'no abre archivos que no son adjuntos ({r.status}, {r2.status})')
        archivos_fotos = [x['archivo'] for x in next(x for x in disco()['novedades'] if x['id'] == id_fotos)['adjuntos']]
        await pg.locator(f'#n-{id_fotos}').hover()
        await pg.locator(f'#n-{id_fotos} button:has-text("Borrar")').click()
        await pg.locator(f'#n-{id_fotos} button:has-text("¿Borrar?")').click()
        await guardado(pg)
        chk(not any(x in adjuntos_en_disco() for x in archivos_fotos), 'borrar la novedad borra sus fotos')

        # 17g. pedirle a la IA bajo una noticia y desde la ficha de una acción
        n_ia = disco()['novedades'][0]
        await pg.locator(f'#n-{n_ia["id"]} [data-ia-abrir="{n_ia["id"]}"]').click()
        caja_ia = pg.locator(f'#n-{n_ia["id"]} [data-ia="{n_ia["id"]}"]')
        if IA_PEDIDOS:
            antes_ia = len(pedidos_ia())
            await caja_ia.locator('button:has-text("Mensaje LinkedIn")').click()
            borrador = caja_ia.locator('textarea[aria-label="Borrador de la IA"]')
            await borrador.wait_for(timeout=30000)
            valor = await borrador.input_value()
            chk(valor.startswith('Invitación:') and '**' not in valor, f'IA: muestra el borrador de LinkedIn, sin markdown ({valor[:40]!r})')
            p_ia = pedidos_ia()[antes_ia]
            cuerpo_ia = p_ia['cuerpo']
            chk(p_ia['ruta'] == '/v1/messages' and p_ia['clave'] == 'clave-de-prueba' and p_ia['version'] == '2023-06-01', 'IA: llama a la API de Anthropic con la clave de Railway')
            chk(cuerpo_ia['model'] == 'claude-opus-5-5', f'IA: usa Claude Opus 5.5 ({cuerpo_ia["model"]})')
            chk(cuerpo_ia['max_tokens'] >= 8000, f'IA: deja espacio para razonar y responder sin cortarse ({cuerpo_ia["max_tokens"]})')
            chk('Español de Chile' in cuerpo_ia['system'] and 'No inventes datos' in cuerpo_ia['system'], 'IA: reglas de estilo (Chile, sin voseo) y de no inventar')
            chk('Registro: 159 obras' in cuerpo_ia['system'] and 'Obras más recientes' in cuerpo_ia['system'], 'IA: recibe el registro de obras de Forax para citar una real')
            chk(n_ia['titulo'] in cuerpo_ia['messages'][0]['content'] and 'Invitación:' in cuerpo_ia['messages'][0]['content'], 'IA: recibe la noticia y la tarea')
            await caja_ia.locator('button:has-text("Copiar invitación")').click()
            copiado = await pg.evaluate('navigator.clipboard.readText()')
            chk(copiado.startswith('Hola [nombre]') and 'Mensaje:' not in copiado and 'Invitación:' not in copiado, f'IA: copia la invitación sola, para pegarla en LinkedIn ({copiado[:30]!r})')
            await caja_ia.locator('button:has-text("Copiar mensaje")').click()
            copiado = await pg.evaluate('navigator.clipboard.readText()')
            chk(copiado.startswith('Gracias por aceptar') and await caja_ia.locator('text=Mensaje copiado').count() == 1, 'IA: copia el mensaje aparte')
            await borrador.fill(valor + '\nPD: corregido a mano.')
            await caja_ia.locator('button:has-text("Crear acción con esto")').click()
            await guardado(pg)
            nueva_ia = next(x for x in disco()['acciones'] if x['texto'] == f'Mensaje LinkedIn: {n_ia["empresa"] or n_ia["titulo"]}'[:300])
            chk(nueva_ia['tipo'] == 'Escribir' and nueva_ia['novedades'] == [n_ia['id']] and 'PD: corregido a mano.' in nueva_ia['notas'], 'IA: crea la acción con el borrador corregido en sus notas')

            await abrir(pg, acc['id'])
            ficha = pg.locator(f'#ficha-{acc["id"]}')
            notas = ficha.locator('textarea[aria-label="Mis notas"]')
            await notas.fill('Gerenta de expansión: Carla. Abren 13 tiendas en regiones.')
            await notas.blur()
            await guardado(pg)
            id_nv = accion_de(acc['id'])['novedades'][0]
            await ficha.locator(f'[data-ia-abrir="{id_nv}"]').click()
            caja2 = ficha.locator(f'[data-ia="{id_nv}"]')
            antes_ia = len(pedidos_ia())
            await caja2.locator('button:has-text("Mail en frío")').click()
            await caja2.locator('textarea[aria-label="Borrador de la IA"]').wait_for(timeout=30000)
            contenido = pedidos_ia()[antes_ia]['cuerpo']['messages'][0]['content']
            chk('Gerenta de expansión: Carla' in contenido and 'Escribirle al gerente por la nota' in contenido, 'IA desde la ficha: recibe la acción y mis notas')
            await caja2.locator('button:has-text("Guardar en mis notas")').click()
            await guardado(pg)
            nt = accion_de(acc['id'])['notas']
            chk(nt.startswith('Gerenta de expansión: Carla.') and 'Mail en frío (' in nt and 'Asunto: Sus próximas aperturas' in nt, 'IA: guarda el borrador al final de mis notas')
            antes_ia = len(pedidos_ia())
            await caja2.locator('button:has-text("Otra versión")').click()
            for _ in range(100):
                if len(pedidos_ia()) > antes_ia:
                    break
                await pg.wait_for_timeout(200)
            await caja2.locator('textarea[aria-label="Borrador de la IA"]').wait_for(timeout=30000)
            chk(len(pedidos_ia()) > antes_ia and 'Escribe una versión distinta' in pedidos_ia()[-1]['cuerpo']['messages'][0]['content'], 'IA: Otra versión pide un borrador distinto')
            await caja2.locator('input[aria-label="Pedido a la IA"]').fill('Escríbelo como WhatsApp corto')
            await caja2.locator('button:has-text("Pedir")').click()
            await pg.wait_for_function("sel => document.querySelector(sel)?.value.startsWith('Borrador simulado')", arg=f'#ficha-{acc["id"]} [data-ia="{id_nv}"] textarea', timeout=30000)
            chk('Escríbelo como WhatsApp corto' in pedidos_ia()[-1]['cuerpo']['messages'][0]['content'], 'IA: acepta un pedido libre')
            await caja2.locator('input[aria-label="Pedido a la IA"]').fill('CORTADO: algo largo')
            await caja2.locator('button:has-text("Pedir")').click()
            await caja2.locator('text=quedó cortada').wait_for(timeout=30000)
            chk(True, 'IA: si la respuesta llega cortada, lo avisa')
            r = await pg.request.post(B + '/api/intranet/radar/ia/', data={'tarea': 'cualquiera', 'novedad': id_nv})
            r2 = await pg.request.post(B + '/api/intranet/radar/ia/', data={'tarea': 'mail', 'novedad': 'no-existe'})
            chk(r.status == 400 and r2.status == 400, f'IA: rechaza tareas y noticias que no existen ({r.status}, {r2.status})')
        else:
            chk(await caja_ia.locator('text=Falta conectar la IA').count() == 1 and await caja_ia.locator('button:has-text("Mensaje LinkedIn")').is_disabled(), 'sin clave: la caja avisa que falta conectar la IA')
            r = await pg.request.post(B + '/api/intranet/radar/ia/', data={'tarea': 'mail', 'novedad': n_ia['id']})
            chk(r.status == 503 and 'ANTHROPIC_API_KEY' in (await r.json())['error'], f'sin clave: la API lo dice claro ({r.status})')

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
        await movil.locator(f'li[data-accion="{acc["id"]}"] button[aria-expanded=false]').click()
        await movil.wait_for_selector(f'#ficha-{acc["id"]}')
        ancho = await movil.evaluate('document.documentElement.scrollWidth')
        chk(ancho <= 390, f'la ficha abierta tampoco se sale en el teléfono ({ancho}px)')
        await movil.locator(f'#a-{acc["id"]}').screenshot(path=f'{SALIDA}/radar-movil-ficha.png')

        # 19. salir
        await pg.click('header button:has-text("Salir")')
        await pg.wait_for_url('**/intranet/entrar/')
        r = await pg.request.post(B + '/api/intranet/radar/', data={'op': 'crearNovedad'})
        chk(r.status == 401, f'después de salir la API pide sesión ({r.status})')
        r = await pg.request.get(B + url_pdf)
        chk(r.status == 401, f'sin sesión los PDF y fotos no se abren ({r.status})')
        r = await pg.request.post(B + '/api/intranet/radar/ia/', data={'tarea': 'mail', 'novedad': n_ia['id']})
        chk(r.status == 401, f'sin sesión la IA no responde ({r.status})')
        chk(not errores, f'sin errores de JavaScript ({errores})')
        await b.close()

    print(f'\n{sum(1 for c, _ in ok if c)}/{len(ok)} pruebas OK')


asyncio.run(main())
