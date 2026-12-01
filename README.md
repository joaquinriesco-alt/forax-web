# FORAX — web con intranet (v5, diciembre 2026)

Versiones anteriores: v1, v2 y v3 sin intranet (`../forax-web-v1.zip` a `v3.zip`); v4 en el historial de git.

Next.js 14 con servidor. La web pública se arma en cada visita con el contenido que se
edita en `/intranet`, así que lo que cambias se ve al instante.

## Qué trae

| Página | Ruta | Contenido |
| --- | --- | --- |
| Inicio | `/` | Titular, portada que rota entre 2 y 10 fotos, cinta de logos, 40 años y cifras, obras, servicios |
| Obras | `/obras/` | Obras con fotos, en el orden de la intranet |
| Obra | `/obras/<slug>/` | Fotos, ficha, alcance, logo del cliente, otras obras |
| Registro | `/registro/` | Todas las obras del registro con filtro y buscador, y el PDF |
| Servicios | `/servicios/` y 3 páginas | Oficinas, sucursales bancarias, locales comerciales |
| Quiénes somos | `/quienes-somos/` | Historia, cifras, cinta de logos, proceso |
| Contacto | `/contacto/` | WhatsApp, correo, reunión |
| **Intranet** | `/intranet/` | Con clave. Menús Web y Marketing (radar comercial). Ver abajo |

## Intranet

Entra en `/intranet/` con la clave (variable `ADMIN_PASSWORD`). Tiene dos menús.

**Web**

| Sección | Qué se hace |
| --- | --- |
| Registro de obras | La base que manda: las obras entregadas con cliente, rubro, tipo, año, m², comuna y plazo. **Agregar obra**, corregir cualquier dato o sacar una obra. De aquí salen las cifras de la web, el registro público y el PDF, al instante |
| Fichas con fotos | Una ficha es la carpeta de fotos de una obra del registro y su página en la web. Se crea desde la obra (**Crear ficha y subir fotos**) o desde **Crear ficha**. Una ficha puede juntar varias etapas del mismo cliente. Flechas ↑ ↓ para el orden: las 6 primeras salen en el inicio |
| Ficha | Subir fotos (varias a la vez, también desde el teléfono), **Primera** (portada de la ficha), **Al inicio** (la suma a la portada del inicio), flechas, borrar. Título, tipo de obra, ubicación, alcance y si se muestra |
| Portada | Elige de 2 a 10 fotos de las fichas y su orden. En el inicio pasan con un fundido cada 6 segundos, con pausa, y no se mueven solas si el sistema pide menos movimiento |
| Logos de clientes | Nombre, cliente del registro (opcional) e imagen. Se convierten solos a gris y quedan primeros en la cinta. Flechas, Ocultar, Borrar |
| Logo y contacto | Dos logos de FORAX: para fondo claro (encabezado, pie, intranet, PDF) y para fondo oscuro (franja azul al final de cada página; sin él, la franja va sin logo). SVG, PNG o JPG: un fondo parejo, blanco u oscuro, se vuelve transparente y se recortan los márgenes. Además el correo, el WhatsApp (también es el teléfono), la agenda, LinkedIn e Instagram. Al guardar cambia toda la web: encabezado, pie, contacto, botones de WhatsApp, franja final, datos para Google, `llms.txt` y el PDF. Un enlace opcional vacío deja de aparecer |

**Marketing**: el radar comercial (`/intranet/radar/`), explicado más abajo.

Una obra con ficha no se puede sacar del registro: primero se borra la ficha. Borrar pide
confirmar con un segundo clic. Cada cambio guarda una copia del estado anterior en
`historial/` (las últimas 60).

Al subir una foto se gira según el teléfono, se borran sus datos EXIF (incluida la
ubicación) y se guardan: tamaños para la web, la imagen para compartir el link y una
versión 4:5 lista para LinkedIn e Instagram (`posts/`).

### Radar comercial (`/intranet/radar/`)

Una página tipo Notion con dos partes: arriba las **acciones** por hacer (llamar,
escribir, contactar, reunión, buscar, revisar) y abajo las **novedades** que traen los
radares (expansión de empresas, brokers, permisos municipales, arquitectos). Cada acción
tiene su ficha con las noticias que la explican y notas propias, para llamar informado.

| Qué | Cómo |
| --- | --- |
| Ver la info de una acción | Tocar la acción. Se abre su ficha: tipo, con quién, para cuándo, **Mis notas** y **Noticias y reportajes** (resumen, la nota completa, el PDF o las fotos y el enlace). La flecha la cierra |
| Agregar una noticia a una acción | En su ficha: pegar enlace o texto, o **Subir PDF o foto**, y **Agregar a la acción**. También se puede elegir una que ya está en el radar. **Quitar** la saca de la acción, no del radar |
| Agregar una noticia al radar | En **Agregar noticia**, arriba de las novedades: enlace, texto, PDF o fotos, y **Agregar al radar**. Queda como novedad nueva (radar Expansión salvo que hable de permisos, arquitectos o brokers) |
| Noticias del DF (con suscripción) | Guardar la nota como PDF (Compartir > Imprimir > PDF) o sacar capturas. Varias capturas de la misma nota se juntan en una noticia y no repiten el pedazo que se solapa al hacer scroll. Se guarda el original |
| Qué saca solo | Titular, fecha de la nota, empresa y cifras (US$, UF, m², tiendas o sucursales). Con enlace, el título, la bajada y la fecha de la página. Lo demás se corrige a mano |
| Editar cualquier texto | Clic y escribir. Se guarda solo al dejar de escribir, al salir del campo o con Enter. Escape deshace |
| Radar, fit y tipo | Las etiquetas de color son menús: clic para cambiar |
| Filtrar novedades | Por radar (Todas, Expansión, Brokers, Permisos, Arquitectos) y por estado (Activas, Por revisar, Descartadas) |
| Crear una acción desde una novedad | **+ Acción** en la novedad. Queda ligada, se abre su ficha y la novedad pasa a revisada. Cada novedad muestra sus acciones; tocarlas abre la ficha |
| Acción nueva suelta | Escribirla en la fila de abajo de las acciones (se puede elegir la noticia) y Enter |
| Marcar hecha | El cuadro de la izquierda. Pasa a **acciones hechas**, abajo; se puede desmarcar |
| Para cuándo | Las vencidas se ven en rojo y suben primeras |

**Pedirle a la IA.** Bajo cada noticia (en novedades y dentro de la ficha de una acción)
está **✦ Pedirle a la IA**: Mensaje LinkedIn (la invitación y el mensaje, cada uno con su
botón para copiar), Mail en frío, Guion de llamada, Preguntas para la reunión, o un pedido
libre. El borrador se puede corregir ahí mismo, copiar, pedir otra versión y guardar: en la
ficha de una acción queda al final de **Mis notas**; en una novedad, **Crear acción con
esto** crea la acción con el borrador en sus notas. Nada se envía solo.

La IA recibe la noticia (con la nota completa), la acción y mis notas si viene de una
ficha, y el contexto de Forax con el registro de obras (resumen, clientes que repiten y las
70 obras más recientes), para que cite una obra real y no invente. Las reglas de estilo
(español de Chile, sin voseo, corto, sin frases hechas, texto plano) están en `lib/ia.ts`.

| Variable de Railway | Para qué |
| --- | --- |
| `ANTHROPIC_API_KEY` | Clave de la API de Anthropic (console.anthropic.com). Sin ella la caja avisa que falta conectar la IA |
| `IA_MODELO` | Opcional. Por defecto `claude-opus-5-5` |

Cada borrador cuesta del orden de 1 a 2 centavos de dólar (unos 4.000 tokens de entrada y
400 de salida). Hay un freno de 40 pedidos por hora.

**Cómo lee los archivos.** Los PDF se leen con `unpdf` (arma los párrafos según el tamaño
de la letra, así el titular no se pega con la bajada). Las fotos se leen con OCR en
español (`tesseract.js`, con el idioma incluido en `node_modules/@tesseract.js-data/spa`;
no sale a internet), una a la vez, unos segundos por foto. Un PDF escaneado (solo imagen)
no trae texto: la intranet avisa que conviene subirlo como foto. Límites: 8 archivos por
noticia, 20 MB cada uno y 60 MB en total. Las fotos se guardan como JPG de hasta 2.400 px.

Se guarda en `DATA_DIR/radar.json`, con una copia de cada versión en
`DATA_DIR/historial-radar/` (las últimas 100). Los PDF y fotos van en
`DATA_DIR/radar-adjuntos/` y solo se abren con sesión. Respaldar la carpeta de datos
respalda también el radar. Al borrar una novedad se borran sus archivos.

**Radar inicial.** El repositorio es público, así que el listado de prospectos va cifrado
en `content/radar-semilla.enc`. La clave está solo en la variable `RADAR_CLAVE` de Railway.
La primera vez que arranca sin `radar.json`, la intranet lo descifra y lo usa como radar
inicial; después ya no lo vuelve a leer. Para cambiar el radar inicial:

```
node scripts/radar_semilla.mjs radar-semilla.json   # escribe el .enc e imprime la clave nueva
```

y poner esa clave en `RADAR_CLAVE`. Los archivos `radar-semilla*.json` (sin cifrar) están
en `.gitignore`.

**Sumar a un radar que ya existe.** `content/radar-agregar.enc` (mismo cifrado y misma
clave) trae novedades y acciones que se agregan al radar en uso, arriba, sin tocar lo que
ya hay. Se lee al arrancar después de cada deploy. Cada id se agrega una sola vez: queda
anotado en `importados` dentro de `radar.json`, así que si después se borra en la
intranet no vuelve. Para generarlo con la clave actual:

```
RADAR_CLAVE=... node scripts/radar_semilla.mjs nuevas.json agregar
```

Al leer un enlace, el servidor solo abre páginas públicas por http o https (nada de
direcciones internas ni de la red local), sigue hasta 3 redirecciones, espera 8 segundos y
lee como máximo 1,5 MB. Si la página no se puede leer, la novedad igual se crea con el
texto pegado y un título sacado del enlace.

### Seguridad

- Una sola clave, en la variable `ADMIN_PASSWORD` (mínimo 8 caracteres). No está en el código.
- La sesión dura 30 días. Si cambias la clave, todas las sesiones se cierran.
- Después de 8 claves malas en 15 minutos, bloquea esa conexión 15 minutos.
- Los cambios solo se aceptan desde el mismo sitio, con sesión válida.
- `/intranet` no aparece en buscadores.

## Dónde se guardan las fotos

En la carpeta `DATA_DIR` (en tu Mac, `datos/`; en Railway, un volumen en `/data`):

```
contenido.json        registro de obras, fichas, logos y fotos de la portada
historial/            versiones anteriores de contenido.json
fotos/<obra>/         fotos en webp
logos/                logos en gris
og/                   imagen al compartir el link
posts/                imágenes 4:5 para redes
```

La primera vez que arranca, la llena con el registro, las 11 fichas y los 18 logos que
vienen con el código (`content/` y `public/`). **Respaldo:** copiar esa carpeta es respaldar todo.

## Ver la web en el computador

Doble clic en `ver-web-local.command`. La primera vez pide la clave de la intranet y la
guarda en `.env.local`. Abre la web y la intranet en `http://localhost:3000`.

## Publicar en Railway

1. Proyecto nuevo con este código (usa el `Dockerfile`).
2. Agregar un **volumen** montado en `/data`.
3. En **Variables**, crear `ADMIN_PASSWORD` con tu clave.
4. Conectar el dominio `forax.cl`.

## Dominio forax.cl

El DNS de forax.cl está en Cloudflare. El correo es Google Workspace (registros MX):
no se tocan. En Railway, el servicio **web** tiene los dominios `forax.cl` y `www.forax.cl`.
En Cloudflare → DNS hay que:

| Tipo | Nombre | Contenido |
| --- | --- | --- |
| CNAME | `@` (forax.cl) | `fukjpvq1.up.railway.app` |
| CNAME | `www` | `sj1mcbgh.up.railway.app` |
| TXT | `_railway-verify` | `railway-verify=2f9774e23695d59ef51538e3a9f90bb57267b315a5e20ec432d3660dd93ba474` |
| TXT | `_railway-verify.www` | `railway-verify=2827e7f03526c0a899eff5a2a0774aae27097eb149c83dbd130d2054f4e055b4` |

Antes se borran los dos registros A viejos de `forax.cl` y `www` (149.248.202.188, Magic
Patterns). En SSL/TLS → Overview: **Full** (no Full strict). `www.forax.cl` redirige a
`forax.cl`, y las rutas viejas `/proyectos`, `/nosotros` y `/admin` redirigen a las nuevas.

## El registro de obras y el PDF

El registro vive en `contenido.json` y se edita en la intranet. `content/obras.json` es
solo la semilla: las 159 obras de `_build/obras_data.md`, que se copian la primera vez.
Un `contenido.json` de la v4 (sin registro y con una sola portada) se migra solo al
arrancar: conserva las fotos y la portada elegida, y suma tres fotos más para que rote.

El PDF (`/descargas/FORAX-registro-de-obras.pdf`) se arma al momento desde el registro,
con la letra Outfit (`assets/fuentes/`).

Las cifras grandes del inicio se redondean hacia abajo (150+, 75.000+, 30+) para que nunca
digan más de lo que hay en el registro. Los "40 años" están en `lib/site.ts` (`trayectoria`).

## Decisiones que conviene revisar

1. **Tiendas de ENTEL.** La planilla las clasifica como oficinas; la web las muestra como
   locales comerciales (regla `tipo_web()` en `scripts/contenido.py`).
2. **BBVA El Golf** quedó fuera: tiene fotos pero no año ni superficie en el registro.
3. **1985.** El brochure dice 1984; el registro parte en 1985. Se cambia en `lib/site.ts`.
4. **Registro público** con el nombre de cada cliente, sin montos.
5. **Logos retirados en v3** (marcas antiguas): Entel PCS, Laureate, Royal Bank of
   Scotland, Leo Burnett, Banefe, Banco del Trabajo. Se pueden subir de nuevo desde la intranet.
