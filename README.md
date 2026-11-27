# FORAX — web con intranet (v4, noviembre 2026)

Versiones anteriores, sin intranet: `../forax-web-v1.zip`, `../forax-web-v2.zip`, `../forax-web-v3.zip`.

Next.js 14 con servidor. La web pública se arma en cada visita con el contenido que se
edita en `/intranet`, así que lo que cambias se ve al instante.

## Qué trae

| Página | Ruta | Contenido |
| --- | --- | --- |
| Inicio | `/` | Titular, foto de portada, cinta de logos, resumen, obras, servicios |
| Obras | `/obras/` | Obras con fotos, en el orden de la intranet |
| Obra | `/obras/<slug>/` | Fotos, ficha, alcance, logo del cliente, otras obras |
| Registro | `/registro/` | Las 159 obras con filtro y buscador, y el PDF |
| Servicios | `/servicios/` y 3 páginas | Oficinas, sucursales bancarias, locales comerciales |
| Quiénes somos | `/quienes-somos/` | Historia, cifras, cinta de logos, proceso |
| Contacto | `/contacto/` | WhatsApp, correo, reunión |
| **Intranet** | `/intranet/` | Con clave. Ver abajo |

## Intranet

Entra en `/intranet/` con la clave (variable `ADMIN_PASSWORD`).

| Qué | Cómo |
| --- | --- |
| Subir fotos a una obra | Entra a la obra, **Subir fotos**. Puedes elegir varias a la vez, también desde el teléfono |
| Portada de la obra | **Portada** en la foto: queda primera y es la de su tarjeta |
| Portada del inicio | **Usar en el inicio** en cualquier foto de cualquier obra |
| Ordenar fotos | Flechas ← → |
| Agregar una obra | **Agregar obra**, buscas en el registro y **Crear página**. Se ve en la web apenas tenga una foto |
| Ordenar obras | Flechas ↑ ↓ en el panel. Las 6 primeras salen en el inicio |
| Ocultar una obra | Desmarca **Mostrar en la web** |
| Textos | Título, ubicación y alcance de cada obra. Año, m² y plazo salen del registro |
| Logos | Nombre, cliente del registro (opcional) e imagen. Se convierten solos a gris y quedan primeros en la cinta. Flechas para ordenar, Ocultar, Borrar |

Borrar pide confirmar con un segundo clic. Cada cambio guarda una copia del estado
anterior en `historial/` (las últimas 60).

Al subir una foto se gira según el teléfono, se borran sus datos EXIF (incluida la
ubicación) y se guardan: tamaños para la web, la imagen para compartir el link y una
versión 4:5 lista para LinkedIn e Instagram (`posts/`).

### Seguridad

- Una sola clave, en la variable `ADMIN_PASSWORD` (mínimo 8 caracteres). No está en el código.
- La sesión dura 30 días. Si cambias la clave, todas las sesiones se cierran.
- Después de 8 claves malas en 15 minutos, bloquea esa conexión 15 minutos.
- Los cambios solo se aceptan desde el mismo sitio, con sesión válida.
- `/intranet` no aparece en buscadores.

## Dónde se guardan las fotos

En la carpeta `DATA_DIR` (en tu Mac, `datos/`; en Railway, un volumen en `/data`):

```
contenido.json        obras con fotos, logos y portada
historial/            versiones anteriores de contenido.json
fotos/<obra>/         fotos en webp
logos/                logos en gris
og/                   imagen al compartir el link
posts/                imágenes 4:5 para redes
```

La primera vez que arranca, la llena con las 11 obras y 18 logos que vienen con el
código (`content/` y `public/`). **Respaldo:** copiar esa carpeta es respaldar todo.

## Ver la web en el computador

Doble clic en `ver-web-local.command`. La primera vez pide la clave de la intranet y la
guarda en `.env.local`. Abre la web y la intranet en `http://localhost:3000`.

## Publicar en Railway

1. Proyecto nuevo con este código (usa el `Dockerfile`).
2. Agregar un **volumen** montado en `/data`.
3. En **Variables**, crear `ADMIN_PASSWORD` con tu clave.
4. Conectar el dominio `forax.cl`.

## El registro de obras

`content/obras.json` (las 159 obras) no se edita en la intranet: sale de
`_build/obras_data.md` con `scripts/contenido.py`. Para agregar una obra nueva al
registro: agregar la fila en `obras_data.md`, correr

```
python3 scripts/contenido.py ../_build/obras_data.md ../FORAX_Fichas_Obras.pptx ../FORAX_Brochure_v11.pptx
```

y volver a publicar. Después le creas la página y le subes fotos desde la intranet.

El PDF del registro se regenera con la web corriendo:

```
python3 scripts/pdf_registro.py http://localhost:3000
```

## Decisiones que conviene revisar

1. **Tiendas de ENTEL.** La planilla las clasifica como oficinas; la web las muestra como
   locales comerciales (regla `tipo_web()` en `scripts/contenido.py`).
2. **BBVA El Golf** quedó fuera: tiene fotos pero no año ni superficie en el registro.
3. **1985.** El brochure dice 1984; el registro parte en 1985. Se cambia en `lib/site.ts`.
4. **Registro público** con el nombre de cada cliente, sin montos.
5. **Logos retirados en v3** (marcas antiguas): Entel PCS, Laureate, Royal Bank of
   Scotland, Leo Burnett, Banefe, Banco del Trabajo. Se pueden subir de nuevo desde la intranet.
