# Pruebas de la web y la intranet, v5 (1-dic-2026)

## Cómo se probó

1. `npx next build` sin errores ni advertencias.
2. Carpeta de datos con un `contenido.json` de la **v4** (versión 1, sin registro y con una
   sola portada), para probar la migración que va a pasar en Railway con tus datos reales.
3. Servidor con esa carpeta (`DATA_DIR`) y una clave de prueba (`ADMIN_PASSWORD`).
4. `scripts/prueba_intranet.py` maneja un Chrome real contra ese servidor: migración, entrar
   con clave mala y buena, agregar una obra al registro, validar datos malos, revisar que la
   web, las cifras y el PDF cambian, editar los m², crearle ficha, subir 4 archivos (2 fotos
   válidas, una de 300 px y uno que no es imagen), "Primera" y "Al inicio", textos y tipo,
   sumar y sacar otra etapa del mismo cliente, elegir de 2 a 10 fotos de portada y su orden,
   ver que el inicio rota cada 6 segundos, que pausa y que no se mueve con movimiento
   reducido, ordenar fichas, subir y borrar un logo de cliente, cambiar el correo y el WhatsApp y ver
   que cambian el pie, los botones, contacto, `llms.txt`, los datos para Google y el PDF,
   subir el logo de FORAX para fondo claro en JPG y en SVG, volver a la marca de texto,
   subir el logo para fondo oscuro (blanco sobre azul) y quitarlo, Marketing, rutas viejas, seguridad, y al
   final borrar la ficha y la obra para volver al registro original.

Las imágenes de prueba están en `scripts/prueba/`.

## Resultado

```
OK    contenido en versión 2 con el registro de 159 obras (2, 159)
OK    la portada parte con varias fotos (4)
OK    el link RED del pie lleva a la intranet
OK    sin sesión redirige a entrar
OK    clave mala muestra error
OK    clave buena entra al registro
OK    cookie httpOnly y SameSite=Strict
OK    menú principal con Web marcado
OK    menú principal con Marketing
OK    submenú de Web (['Registro de obras', 'Fichas con fotos', 'Portada', 'Logos de clientes', 'Logo y contacto'])
OK    la tabla del registro muestra 159 obras (159)
OK    el buscador filtra (1)
OK    al elegir un cliente existente se completa su rubro
OK    la obra nueva queda en el registro (N° 160)
OK    avisa que se agregó y ofrece crear la ficha
OK    rechaza un año imposible (400: Revisa el año: debe ser un número entre 1980 y 2027.)
OK    rechaza un rubro que no existe
OK    el registro público llega a 2026 (Registro de obras, 1985–2026)
OK    la obra nueva sale en el registro público
OK    el registro público cuenta 160
OK    las cifras grandes del inicio se actualizan (['160', '75.000+', '30+'])
OK    la frase de clientes que repiten se actualiza (145 de las 160 obras son de clientes que nos han contratado más de una vez.)
OK    el PDF responde (200)
OK    el PDF incluye la obra nueva (6 páginas)
OK    el PDF trae título y resumen al día
OK    editar los m² cambia el registro y el PDF
OK    crea la ficha y abre el editor (banco-itau-remodelacion-sucursal-prueba-apoquindo)
OK    avisa las 2 que no sirven, con su nombre
OK    quedan 2 fotos (2)
OK    la foto con EXIF girado queda vertical (1617x1999)
OK    genera varios tamaños webp
OK    genera la imagen 4:5 para redes
OK    "Primera" deja esa foto como portada de la ficha
OK    "Al inicio" suma la foto al final de la portada
OK    la foto queda marcada como del inicio
OK    guarda título, tipo y alcance
OK    ofrece otras obras de Banco Itaú sin ficha (25)
OK    la ficha suma la segunda obra ([160, 138])
OK    y la puede sacar ([160])
OK    la ficha tiene página pública
OK    la página pública muestra sus fotos
OK    la imagen para compartir responde (200)
OK    el registro público enlaza la ficha
OK    cambiar el tipo la lleva al servicio de oficinas
OK    no deja sacar del registro una obra con ficha
OK    la intranet muestra las fotos de la portada en orden (5)
OK    mover cambia el orden de rotación
OK    se pueden elegir hasta 10
OK    con 10 elegidas no deja sumar más
OK    la API rechaza 11 fotos (400)
OK    sacar las quita (4)
OK    el inicio tiene una marca por foto (4)
OK    después de 6 segundos pasa a la segunda foto (Ver foto 2 de 4)
OK    el botón de pausa la detiene
OK    tocar una marca muestra esa foto
OK    con movimiento reducido no rota sola
OK    solo carga las fotos que va mostrando (4)
OK    la lista de fichas tiene 12 (12)
OK    subir una ficha cambia su orden
OK    logo nuevo queda primero y asociado al cliente
OK    logo convertido a gris sin fondo
OK    el logo nuevo sale primero en la cinta
OK    borrar logo (dos pasos) lo elimina
OK    el WhatsApp muestra cómo se va a ver
OK    guarda correo y WhatsApp (56987654321)
OK    el pie cambia y esconde el enlace vacío
OK    los botones de WhatsApp apuntan al número nuevo
OK    los datos para Google cambian
OK    la página de contacto cambia
OK    llms.txt cambia
OK    el PDF cambia el contacto
OK    rechaza un correo malo
OK    rechaza un WhatsApp malo
OK    el logo queda en PNG sin fondo ((512, 111))
OK    el encabezado usa el logo nuevo
OK    el pie usa el logo nuevo
OK    el logo se sirve como PNG
OK    la intranet usa el logo nuevo
OK    el PDF lleva el logo (2 imagen)
OK    un SVG reemplaza el logo y borra el anterior (1064x160)
OK    un archivo que no es imagen da error claro
OK    quitar el logo vuelve a la marca de texto
OK    el encabezado vuelve a FORAX.
OK    sin logo oscuro la franja final va sin logo
OK    el logo oscuro se guarda aparte del claro
OK    el fondo azul se vuelve transparente y queda la marca blanca (15812/17399)
OK    la franja azul usa el logo oscuro
OK    el encabezado sigue con el logo claro (o la marca de texto)
OK    quitar el logo oscuro lo borra
OK    vuelve al contacto original
OK    Marketing abre el radar comercial
OK    el menú marca Marketing
OK    los links viejos de la intranet redirigen
OK    pedido desde otro sitio rechazado (403)
OK    no se puede leer la carpeta de datos por /media
OK    sin sesión la API no deja tocar el registro (401)
OK    sin sesión las páginas de la intranet redirigen (307)
OK    después de 8 intentos fallidos bloquea (429)
OK    borrar la ficha la saca también de la portada
OK    sacar la obra deja el registro en 159
OK    el PDF vuelve al registro original
OK    la página borrada da 404 (404)
OK    guarda historial de versiones
OK    las páginas públicas responden 200
OK    después de salir la API pide sesión (401)
OK    sin errores de JavaScript ([])

106/106 pruebas OK
```

# Pruebas del radar comercial (1-dic-2026, arreglos tras la primera prueba real)

Primera prueba con la API real en Railway: el borrador de LinkedIn salió bien (6 s, citó
obras reales de ENTEL PCS del registro, tomó el nombre de las notas) pero cortado al final.
Las capturas reales del DF mostraron dos problemas más: el titular pegado a la bajada y el
año leído como "20726". Arreglos:

1. `lib/ia.ts`: `max_tokens` 1500 → 8000. En estos modelos el razonamiento interno cuenta
   dentro del tope. Si igual llega `stop_reason: max_tokens`, la caja lo avisa. Cada pedido
   deja en el log de Railway una línea `IA <tarea> <modelo> entrada= salida= fin=`.
2. `lib/ocr.ts`: párrafos por bloque de Tesseract y, además, corte donde cambia el tamaño
   de la letra (alto mediano de a, c, e, m, n, o, r, s, u, v, w, x, z; corte si cambia más
   de 25 %). En la captura de prueba: titular 27-28 px, bajada 18, firma 13, cuerpo 17.
3. `lib/noticia.ts`: un año de 5 cifras o futuro se toma como el año actual (o el anterior
   si la fecha quedaría en el futuro).
4. Captura nueva `scripts/prueba/captura-df-junta.png` (de `nota-df-junta.html`) con el
   titular pegado a la bajada y el año "20726".
5. `scripts/prueba_radar.py` con la IA simulada: 125/125, abajo. `prueba_intranet.py`: 106/106.

```
OK    sin sesión el radar redirige a entrar
OK    sin sesión la API del radar pide entrar (401)
OK    el menú de la intranet tiene Marketing
OK    Marketing marca las acciones para hoy o atrasadas (0)
OK    abre el radar
OK    el menú marca Marketing
OK    /intranet/marketing/ lleva al radar
OK    carga las novedades de la semilla (19)
OK    carga las acciones de la semilla (13)
OK    acciones ordenadas por fecha
OK    las acciones salen primero, las novedades abajo
OK    las fichas parten cerradas
OK    radar.json creado desde la semilla
OK    suma arriba lo de radar-agregar.enc y lo anota (cannon-home-2026-11)
OK    el vínculo antiguo (una novedad) pasa a la lista nueva
OK    cada acción dice cuántas noticias tiene (12)
OK    al tocar la acción se abre su ficha
OK    la ficha muestra la noticia vinculada
OK    guarda mis notas en la acción
OK    se cierra con la flecha
OK    la fila avisa que tiene notas
OK    filtro Permisos (2)
OK    edita el título y guarda con Enter
OK    guarda solo al dejar de escribir
OK    el detalle crece con el texto (104px)
OK    Escape deshace sin guardar
OK    cambia el fit
OK    cambia el radar
OK    marca la novedad como revisada
OK    se va la marca de nueva
OK    crea una acción ligada a la novedad
OK    la acción nueva se abre con su noticia
OK    la novedad pasa a revisada
OK    la acción nueva queda lista para escribir
OK    escribe sobre el texto sugerido
OK    agrega una acción con Enter
OK    guarda la fecha
OK    la acción vencida se ve en rojo
OK    el resumen cuenta las vencidas
OK    la vencida sube primera
OK    la acción nueva puede nacer ligada a una noticia
OK    marca la acción como hecha
OK    pasa a Hechas
OK    desmarcar la devuelve a pendientes
OK    no quedó ninguna otra marcada
OK    descartar la saca de Activas
OK    aparece en Descartadas
OK    recuperar la devuelve
OK    la novedad nueva queda lista para escribir
OK    crea la novedad arriba
OK    rechaza un enlace que no es web
OK    completa https en el enlace
OK    muestra el enlace para abrir
OK    el primer clic de Borrar no borra
OK    borra la novedad
OK    sus acciones quedan, sin el vínculo
OK    borra la acción
OK    los cambios siguen al recargar
OK    guarda historial de versiones (22)
OK    texto pegado: detecta la empresa (Cannon Home)
OK    texto pegado: saca la cifra (57 tiendas)
OK    texto pegado: queda como expansión nueva, sin fuente
OK    texto pegado: fecha de hoy
OK    texto pegado: título corto y el texto entero en el detalle
OK    queda listo para corregir el título
OK    la caja se limpia
OK    enlace: toma el título de la página sin el nombre del diario (Cannon Home acelera su expansión y apunta a 70 tiendas)
OK    enlace: toma la fecha de publicación en hora de Chile (2026-11-28)
OK    enlace: guarda la fuente
OK    enlace: saca monto y m² (US$ 12 millones · 20.000 m²)
OK    enlace: bajada de la página más el texto pegado
OK    enlace: detecta la empresa
OK    pegar vacío da error (400)
OK    muestra el archivo elegido antes de subir
OK    PDF: toma el titular (Cannon Home acelera su expansión y apunta a 70 tiendas en 18 meses)
OK    PDF: toma la fecha de la firma (2026-12-01)
OK    PDF: empresa y cifras (Cannon Home; US$ 12 millones · 20.000 m²)
OK    PDF: el cuerpo de la nota, sin el ruido de la página
OK    PDF: guarda el original
OK    PDF: se abre desde la novedad (200)
OK    fotos: lee el titular con OCR (Cannon Home acelera su expansión y apunta a 70 tiendas en 18 meses)
OK    fotos: guarda las dos capturas
OK    fotos: junta las capturas sin repetir lo que se solapa
OK    fotos: se abren como JPG (200)
OK    foto del DF: separa el titular de la bajada por el tamaño de la letra (Cannon Home pone el foco en regiones para llegar a 70 tiendas y avanza con plan de inversión de US$ 10 millones)
OK    foto del DF: el resumen parte con la bajada
OK    foto del DF: toma la fecha aunque el año salga mal leído (2026-11-30)
OK    subida desde la acción: queda vinculada y como revisada
OK    la ficha muestra la noticia nueva con su foto
OK    elige una noticia que ya estaba en el radar
OK    la ficha deja leer la nota para llamar informado
OK    quitar la saca de la acción, no del radar
OK    también se puede pegar texto o enlace dentro de la acción
OK    rechaza un archivo que no es PDF ni foto (400)
OK    no deja archivos sueltos al rechazar
OK    subir vacío da error (400)
OK    no abre archivos que no son adjuntos (404, 404)
OK    borrar la novedad borra sus fotos
OK    IA: muestra el borrador de LinkedIn, sin markdown ('Invitación:\nHola [nombre], vi la nota de')
OK    IA: llama a la API de Anthropic con la clave de Railway
OK    IA: usa Claude Opus 5.5 (claude-opus-5-5)
OK    IA: deja espacio para razonar y responder sin cortarse (8000)
OK    IA: reglas de estilo (Chile, sin voseo) y de no inventar
OK    IA: recibe el registro de obras de Forax para citar una real
OK    IA: recibe la noticia y la tarea
OK    IA: copia la invitación sola, para pegarla en LinkedIn ('Hola [nombre], vi la nota de C')
OK    IA: copia el mensaje aparte
OK    IA: crea la acción con el borrador corregido en sus notas
OK    IA desde la ficha: recibe la acción y mis notas
OK    IA: guarda el borrador al final de mis notas
OK    IA: Otra versión pide un borrador distinto
OK    IA: acepta un pedido libre
OK    IA: si la respuesta llega cortada, lo avisa
OK    IA: rechaza tareas y noticias que no existen (400, 400)
OK    pedido desde otro sitio rechazado (403)
OK    operación desconocida rechazada (400)
OK    id inexistente da un error claro
OK    el radar no se puede leer por /media (404, 404)
OK    el sitio público sigue respondiendo
OK    en el teléfono no se sale de la pantalla (390px)
OK    la ficha abierta tampoco se sale en el teléfono (390px)
OK    después de salir la API pide sesión (401)
OK    sin sesión los PDF y fotos no se abren (401)
OK    sin sesión la IA no responde (401)
OK    sin errores de JavaScript ([])

125/125 pruebas OK
```

# Pruebas del radar comercial (1-dic-2026, pedirle a la IA)

1. `npx tsc --noEmit` y `npx next build` sin errores.
2. La API de Anthropic se reemplaza por `scripts/prueba/ia_simulada.py` (puerto 8766), que
   guarda cada pedido y responde un borrador fijo. El servidor corre con
   `ANTHROPIC_API_KEY=clave-de-prueba ANTHROPIC_BASE_URL=http://127.0.0.1:8766`. Así se
   revisa exactamente qué recibe la IA: modelo, clave, reglas de estilo, registro de obras,
   la noticia, la acción y mis notas.
3. `scripts/prueba_radar.py` con `IA_PEDIDOS=/tmp/ia-pedidos.jsonl` (además de lo de la
   prueba anterior): 120/120 OK, abajo.
4. La misma prueba sin `ANTHROPIC_API_KEY` (sin `IA_PEDIDOS`): 108/108 OK. La caja avisa
   "Falta conectar la IA" con los botones apagados y la API responde 503 con el nombre de
   la variable.
5. `scripts/prueba_intranet.py`: 106/106 OK.
6. Lo que no se probó acá: la API real de Anthropic (no hay clave en este equipo). La
   primera vez que se use en Railway es la prueba real.

```
OK    sin sesión el radar redirige a entrar
OK    sin sesión la API del radar pide entrar (401)
OK    el menú de la intranet tiene Marketing
OK    Marketing marca las acciones para hoy o atrasadas (0)
OK    abre el radar
OK    el menú marca Marketing
OK    /intranet/marketing/ lleva al radar
OK    carga las novedades de la semilla (19)
OK    carga las acciones de la semilla (13)
OK    acciones ordenadas por fecha
OK    las acciones salen primero, las novedades abajo
OK    las fichas parten cerradas
OK    radar.json creado desde la semilla
OK    suma arriba lo de radar-agregar.enc y lo anota (cannon-home-2026-11)
OK    el vínculo antiguo (una novedad) pasa a la lista nueva
OK    cada acción dice cuántas noticias tiene (12)
OK    al tocar la acción se abre su ficha
OK    la ficha muestra la noticia vinculada
OK    guarda mis notas en la acción
OK    se cierra con la flecha
OK    la fila avisa que tiene notas
OK    filtro Permisos (2)
OK    edita el título y guarda con Enter
OK    guarda solo al dejar de escribir
OK    el detalle crece con el texto (104px)
OK    Escape deshace sin guardar
OK    cambia el fit
OK    cambia el radar
OK    marca la novedad como revisada
OK    se va la marca de nueva
OK    crea una acción ligada a la novedad
OK    la acción nueva se abre con su noticia
OK    la novedad pasa a revisada
OK    la acción nueva queda lista para escribir
OK    escribe sobre el texto sugerido
OK    agrega una acción con Enter
OK    guarda la fecha
OK    la acción vencida se ve en rojo
OK    el resumen cuenta las vencidas
OK    la vencida sube primera
OK    la acción nueva puede nacer ligada a una noticia
OK    marca la acción como hecha
OK    pasa a Hechas
OK    desmarcar la devuelve a pendientes
OK    no quedó ninguna otra marcada
OK    descartar la saca de Activas
OK    aparece en Descartadas
OK    recuperar la devuelve
OK    la novedad nueva queda lista para escribir
OK    crea la novedad arriba
OK    rechaza un enlace que no es web
OK    completa https en el enlace
OK    muestra el enlace para abrir
OK    el primer clic de Borrar no borra
OK    borra la novedad
OK    sus acciones quedan, sin el vínculo
OK    borra la acción
OK    los cambios siguen al recargar
OK    guarda historial de versiones (22)
OK    texto pegado: detecta la empresa (Cannon Home)
OK    texto pegado: saca la cifra (57 tiendas)
OK    texto pegado: queda como expansión nueva, sin fuente
OK    texto pegado: fecha de hoy
OK    texto pegado: título corto y el texto entero en el detalle
OK    queda listo para corregir el título
OK    la caja se limpia
OK    enlace: toma el título de la página sin el nombre del diario (Cannon Home acelera su expansión y apunta a 70 tiendas)
OK    enlace: toma la fecha de publicación en hora de Chile (2026-11-28)
OK    enlace: guarda la fuente
OK    enlace: saca monto y m² (US$ 12 millones · 20.000 m²)
OK    enlace: bajada de la página más el texto pegado
OK    enlace: detecta la empresa
OK    pegar vacío da error (400)
OK    muestra el archivo elegido antes de subir
OK    PDF: toma el titular (Cannon Home acelera su expansión y apunta a 70 tiendas en 18 meses)
OK    PDF: toma la fecha de la firma (2026-12-01)
OK    PDF: empresa y cifras (Cannon Home; US$ 12 millones · 20.000 m²)
OK    PDF: el cuerpo de la nota, sin el ruido de la página
OK    PDF: guarda el original
OK    PDF: se abre desde la novedad (200)
OK    fotos: lee el titular con OCR (Cannon Home acelera su expansión y apunta a 70 tiendas en 18 meses)
OK    fotos: guarda las dos capturas
OK    fotos: junta las capturas sin repetir lo que se solapa
OK    fotos: se abren como JPG (200)
OK    subida desde la acción: queda vinculada y como revisada
OK    la ficha muestra la noticia nueva con su foto
OK    elige una noticia que ya estaba en el radar
OK    la ficha deja leer la nota para llamar informado
OK    quitar la saca de la acción, no del radar
OK    también se puede pegar texto o enlace dentro de la acción
OK    rechaza un archivo que no es PDF ni foto (400)
OK    no deja archivos sueltos al rechazar
OK    subir vacío da error (400)
OK    no abre archivos que no son adjuntos (404, 404)
OK    borrar la novedad borra sus fotos
OK    IA: muestra el borrador de LinkedIn, sin markdown ('Invitación:\nHola [nombre], vi la nota de')
OK    IA: llama a la API de Anthropic con la clave de Railway
OK    IA: usa Claude Opus 5.5 (claude-opus-5-5)
OK    IA: reglas de estilo (Chile, sin voseo) y de no inventar
OK    IA: recibe el registro de obras de Forax para citar una real
OK    IA: recibe la noticia y la tarea
OK    IA: copia la invitación sola, para pegarla en LinkedIn ('Hola [nombre], vi la nota de C')
OK    IA: copia el mensaje aparte
OK    IA: crea la acción con el borrador corregido en sus notas
OK    IA desde la ficha: recibe la acción y mis notas
OK    IA: guarda el borrador al final de mis notas
OK    IA: Otra versión pide un borrador distinto
OK    IA: acepta un pedido libre
OK    IA: rechaza tareas y noticias que no existen (400, 400)
OK    pedido desde otro sitio rechazado (403)
OK    operación desconocida rechazada (400)
OK    id inexistente da un error claro
OK    el radar no se puede leer por /media (404, 404)
OK    el sitio público sigue respondiendo
OK    en el teléfono no se sale de la pantalla (390px)
OK    la ficha abierta tampoco se sale en el teléfono (390px)
OK    después de salir la API pide sesión (401)
OK    sin sesión los PDF y fotos no se abren (401)
OK    sin sesión la IA no responde (401)
OK    sin errores de JavaScript ([])

120/120 pruebas OK
```

# Pruebas del radar comercial (1-dic-2026, acciones con ficha y noticias en PDF o foto)

1. `npm ci`, `npx tsc --noEmit` y `npx next build` sin errores.
2. Servidor con carpeta de datos vacía, `RADAR_CLAVE` y `RADAR_PERMITIR_LOCAL=1` (solo en
   la prueba, para leer la página local de `scripts/prueba/nota-cannon-home.html`). Carga
   el radar inicial (18 novedades, 12 acciones) y `content/radar-agregar.enc` (Cannon Home),
   que traen el vínculo antiguo de una noticia por acción: pasa solo a la lista nueva.
3. Archivos de prueba en `scripts/prueba/`: `nota-df.pdf` (una nota estilo DF impresa a
   PDF) y `captura-df-1.png` y `captura-df-2.png` (la misma nota en dos capturas de
   teléfono que se solapan, la segunda parte con una línea cortada por la mitad). Salen de
   `scripts/prueba/nota-df.html`.
4. `scripts/prueba_radar.py` con `N_NOVEDADES=19 N_ACCIONES=13 AGREGADO=cannon-home-2026-11
   NOTA=http://127.0.0.1:8765/nota-cannon-home.html`: acciones arriba, fichas, notas,
   vincular y quitar noticias, subir PDF y fotos a novedades y a una acción, archivos
   inválidos, acceso a los adjuntos con y sin sesión, borrado de archivos y teléfono.
5. `scripts/prueba_intranet.py` de la v5 otra vez: 106/106 OK.

```
OK    sin sesión el radar redirige a entrar
OK    sin sesión la API del radar pide entrar (401)
OK    el menú de la intranet tiene Marketing
OK    Marketing marca las acciones para hoy o atrasadas (0)
OK    abre el radar
OK    el menú marca Marketing
OK    /intranet/marketing/ lleva al radar
OK    carga las novedades de la semilla (19)
OK    carga las acciones de la semilla (13)
OK    acciones ordenadas por fecha
OK    las acciones salen primero, las novedades abajo
OK    las fichas parten cerradas
OK    radar.json creado desde la semilla
OK    suma arriba lo de radar-agregar.enc y lo anota (cannon-home-2026-11)
OK    el vínculo antiguo (una novedad) pasa a la lista nueva
OK    cada acción dice cuántas noticias tiene (12)
OK    al tocar la acción se abre su ficha
OK    la ficha muestra la noticia vinculada
OK    guarda mis notas en la acción
OK    se cierra con la flecha
OK    la fila avisa que tiene notas
OK    filtro Permisos (2)
OK    edita el título y guarda con Enter
OK    guarda solo al dejar de escribir
OK    el detalle crece con el texto (104px)
OK    Escape deshace sin guardar
OK    cambia el fit
OK    cambia el radar
OK    marca la novedad como revisada
OK    se va la marca de nueva
OK    crea una acción ligada a la novedad
OK    la acción nueva se abre con su noticia
OK    la novedad pasa a revisada
OK    la acción nueva queda lista para escribir
OK    escribe sobre el texto sugerido
OK    agrega una acción con Enter
OK    guarda la fecha
OK    la acción vencida se ve en rojo
OK    el resumen cuenta las vencidas
OK    la vencida sube primera
OK    la acción nueva puede nacer ligada a una noticia
OK    marca la acción como hecha
OK    pasa a Hechas
OK    desmarcar la devuelve a pendientes
OK    no quedó ninguna otra marcada
OK    descartar la saca de Activas
OK    aparece en Descartadas
OK    recuperar la devuelve
OK    la novedad nueva queda lista para escribir
OK    crea la novedad arriba
OK    rechaza un enlace que no es web
OK    completa https en el enlace
OK    muestra el enlace para abrir
OK    el primer clic de Borrar no borra
OK    borra la novedad
OK    sus acciones quedan, sin el vínculo
OK    borra la acción
OK    los cambios siguen al recargar
OK    guarda historial de versiones (22)
OK    texto pegado: detecta la empresa (Cannon Home)
OK    texto pegado: saca la cifra (57 tiendas)
OK    texto pegado: queda como expansión nueva, sin fuente
OK    texto pegado: fecha de hoy
OK    texto pegado: título corto y el texto entero en el detalle
OK    queda listo para corregir el título
OK    la caja se limpia
OK    enlace: toma el título de la página sin el nombre del diario (Cannon Home acelera su expansión y apunta a 70 tiendas)
OK    enlace: toma la fecha de publicación en hora de Chile (2026-11-28)
OK    enlace: guarda la fuente
OK    enlace: saca monto y m² (US$ 12 millones · 20.000 m²)
OK    enlace: bajada de la página más el texto pegado
OK    enlace: detecta la empresa
OK    pegar vacío da error (400)
OK    muestra el archivo elegido antes de subir
OK    PDF: toma el titular (Cannon Home acelera su expansión y apunta a 70 tiendas en 18 meses)
OK    PDF: toma la fecha de la firma (2026-12-01)
OK    PDF: empresa y cifras (Cannon Home; US$ 12 millones · 20.000 m²)
OK    PDF: el cuerpo de la nota, sin el ruido de la página
OK    PDF: guarda el original
OK    PDF: se abre desde la novedad (200)
OK    fotos: lee el titular con OCR (Cannon Home acelera su expansión y apunta a 70 tiendas en 18 meses)
OK    fotos: guarda las dos capturas
OK    fotos: junta las capturas sin repetir lo que se solapa
OK    fotos: se abren como JPG (200)
OK    subida desde la acción: queda vinculada y como revisada
OK    la ficha muestra la noticia nueva con su foto
OK    elige una noticia que ya estaba en el radar
OK    la ficha deja leer la nota para llamar informado
OK    quitar la saca de la acción, no del radar
OK    también se puede pegar texto o enlace dentro de la acción
OK    rechaza un archivo que no es PDF ni foto (400)
OK    no deja archivos sueltos al rechazar
OK    subir vacío da error (400)
OK    no abre archivos que no son adjuntos (404, 404)
OK    borrar la novedad borra sus fotos
OK    pedido desde otro sitio rechazado (403)
OK    operación desconocida rechazada (400)
OK    id inexistente da un error claro
OK    el radar no se puede leer por /media (404, 404)
OK    el sitio público sigue respondiendo
OK    en el teléfono no se sale de la pantalla (390px)
OK    la ficha abierta tampoco se sale en el teléfono (390px)
OK    después de salir la API pide sesión (401)
OK    sin sesión los PDF y fotos no se abren (401)
OK    sin errores de JavaScript ([])

105/105 pruebas OK
```

# Pruebas del radar comercial (30-nov-2026, con pegar noticia)

1. Sobre la v5 (menú Marketing). `npm ci`, `npx tsc --noEmit` y `npx next build` sin errores.
2. Servidor con carpeta de datos vacía, clave de prueba, `RADAR_CLAVE` y
   `RADAR_PERMITIR_LOCAL=1` (solo en la prueba, para poder leer una página local). Carga
   el radar inicial (18 novedades, 12 acciones) y luego `content/radar-agregar.enc`
   (Cannon Home: 1 novedad, 1 acción). Log del servidor:
   `Radar inicial cargado: 18 novedades y 12 acciones.` y
   `Radar: se agregaron 1 novedades y 1 acciones de content/radar-agregar.enc.`
3. Una página de diario de prueba (`scripts/prueba/nota-cannon-home.html`, con etiquetas
   og: y fecha de publicación) servida con `python3 -m http.server 8765 -d scripts/prueba`.
4. `scripts/prueba_radar.py` con `N_NOVEDADES=19 N_ACCIONES=13 AGREGADO=cannon-home-2026-11
   NOTA=http://127.0.0.1:8765/nota-cannon-home.html`: lo de antes más pegar un texto,
   pegar un enlace con comentario y pegar vacío.
5. Reinicio aparte: se borró Cannon Home (novedad y acción) por la API, se reinició el
   servidor sin `RADAR_PERMITIR_LOCAL` y se abrió el radar. Resultado: Cannon Home no
   volvió (`importados` lo recuerda), y pegar un enlace a 127.0.0.1 no leyó la página:
   la novedad quedó con el título sacado del enlace (`Cannon home acelera su expansion`)
   y la fecha de hoy.
6. `scripts/prueba_intranet.py` de la v5 otra vez: 78/78 OK.

```
OK    sin sesión el radar redirige a entrar
OK    sin sesión la API del radar pide entrar (401)
OK    el menú de la intranet tiene Marketing
OK    Marketing marca las acciones para hoy o atrasadas (0)
OK    abre el radar
OK    el menú marca Marketing
OK    /intranet/marketing/ lleva al radar
OK    carga las novedades de la semilla (19)
OK    carga las acciones de la semilla (13)
OK    acciones ordenadas por fecha
OK    radar.json creado desde la semilla
OK    suma arriba lo de radar-agregar.enc y lo anota (cannon-home-2026-11)
OK    cada acción muestra su novedad (12)
OK    filtro Permisos (2)
OK    edita el título y guarda con Enter
OK    guarda solo al dejar de escribir
OK    el detalle crece con el texto (104px)
OK    Escape deshace sin guardar
OK    cambia el fit
OK    cambia el radar
OK    marca la novedad como revisada
OK    se va la marca de nueva
OK    crea una acción ligada a la novedad
OK    la novedad pasa a revisada
OK    la acción nueva queda lista para escribir
OK    escribe sobre el texto sugerido
OK    agrega una acción con Enter
OK    guarda la fecha
OK    la acción vencida se ve en rojo
OK    el resumen cuenta las vencidas
OK    la vencida sube primera
OK    marca la acción como hecha
OK    pasa a Hechas
OK    desmarcar la devuelve a pendientes
OK    no quedó ninguna otra marcada
OK    descartar la saca de Activas
OK    aparece en Descartadas
OK    recuperar la devuelve
OK    la novedad nueva queda lista para escribir
OK    crea la novedad arriba
OK    rechaza un enlace que no es web
OK    completa https en el enlace
OK    muestra el enlace para abrir
OK    el primer clic de Borrar no borra
OK    borra la novedad
OK    sus acciones quedan, sin el vínculo
OK    borra la acción
OK    los cambios siguen al recargar
OK    guarda historial de versiones (20)
OK    texto pegado: detecta la empresa (Cannon Home)
OK    texto pegado: saca la cifra (57 tiendas)
OK    texto pegado: queda como expansión nueva, sin fuente
OK    texto pegado: fecha de hoy
OK    texto pegado: título corto y el texto entero en el detalle
OK    queda listo para corregir el título
OK    la caja se limpia
OK    enlace: toma el título de la página sin el nombre del diario (Cannon Home acelera su expansión y apunta a 70 tiendas)
OK    enlace: toma la fecha de publicación en hora de Chile (2026-11-28)
OK    enlace: guarda la fuente
OK    enlace: saca monto y m² (US$ 12 millones · 20.000 m²)
OK    enlace: bajada de la página más el texto pegado
OK    enlace: detecta la empresa
OK    pegar vacío da error (400)
OK    pedido desde otro sitio rechazado (403)
OK    operación desconocida rechazada (400)
OK    id inexistente da un error claro
OK    el radar no se puede leer por /media (404, 404)
OK    el sitio público sigue respondiendo
OK    en el teléfono no se sale de la pantalla (390px)
OK    después de salir la API pide sesión (401)
OK    sin errores de JavaScript ([])

71/71 pruebas OK
```

# Pruebas del radar comercial (30-nov-2026, primera versión)

Repetidas con la v5: el radar cuelga del menú **Marketing** (`/intranet/radar/`) y el aviso
rojo del menú cuenta las acciones para hoy o atrasadas. Datos de prueba propios en
`radar.json` (18 novedades, 12 acciones), sin la semilla cifrada.

1. `npm ci`, `npx tsc --noEmit` y `npx next build` sin errores.
2. Servidor con carpeta de datos vacía, clave de prueba y el radar inicial cifrado
   (`content/radar-semilla.enc` + `RADAR_CLAVE`) con 18 novedades y 12 acciones.
3. `scripts/prueba_radar.py` maneja un Chrome real: edita en el lugar, filtra, crea,
   marca, borra y revisa en cada paso lo que quedó guardado en `radar.json`.
4. Se volvió a correr `scripts/prueba_intranet.py` (40/40 OK): el radar no cambió nada de
   obras, fotos ni logos. Sin `RADAR_CLAVE`, el radar parte vacío.

```
OK    sin sesión el radar redirige a entrar
OK    sin sesión la API del radar pide entrar (401)
OK    el menú de la intranet tiene Marketing
OK    Marketing marca las acciones para hoy o atrasadas (0)
OK    abre el radar
OK    el menú marca Marketing
OK    /intranet/marketing/ lleva al radar
OK    carga las novedades de la semilla (18)
OK    carga las acciones de la semilla (12)
OK    acciones ordenadas por fecha
OK    radar.json creado desde la semilla
OK    cada acción muestra su novedad (4)
OK    filtro Permisos (4)
OK    edita el título y guarda con Enter
OK    guarda solo al dejar de escribir
OK    el detalle crece con el texto (80px)
OK    Escape deshace sin guardar
OK    cambia el fit
OK    cambia el radar
OK    marca la novedad como revisada
OK    se va la marca de nueva
OK    crea una acción ligada a la novedad
OK    la novedad pasa a revisada
OK    la acción nueva queda lista para escribir
OK    escribe sobre el texto sugerido
OK    agrega una acción con Enter
OK    guarda la fecha
OK    la acción vencida se ve en rojo
OK    el resumen cuenta las vencidas
OK    la vencida sube primera
OK    marca la acción como hecha
OK    pasa a Hechas
OK    desmarcar la devuelve a pendientes
OK    no quedó ninguna otra marcada
OK    descartar la saca de Activas
OK    aparece en Descartadas
OK    recuperar la devuelve
OK    la novedad nueva queda lista para escribir
OK    crea la novedad arriba
OK    rechaza un enlace que no es web
OK    completa https en el enlace
OK    muestra el enlace para abrir
OK    el primer clic de Borrar no borra
OK    borra la novedad
OK    sus acciones quedan, sin el vínculo
OK    borra la acción
OK    los cambios siguen al recargar
OK    guarda historial de versiones (19)
OK    pedido desde otro sitio rechazado (403)
OK    operación desconocida rechazada (400)
OK    id inexistente da un error claro
OK    el radar no se puede leer por /media (404, 404)
OK    el sitio público sigue respondiendo
OK    en el teléfono no se sale de la pantalla (390px)
OK    después de salir la API pide sesión (401)
OK    sin errores de JavaScript ([])

56/56 pruebas OK
```
