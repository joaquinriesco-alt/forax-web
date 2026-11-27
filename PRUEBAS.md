# Pruebas de la intranet (26-nov-2026)

## Cómo se probó

1. Copia limpia del proyecto, `npm ci` y `npx next build` sin errores.
2. Servidor con carpeta de datos vacía (`DATA_DIR`) y clave de prueba (`ADMIN_PASSWORD`).
   Al arrancar, la carpeta se llenó con las 11 obras y 18 logos iniciales.
3. `scripts/prueba_intranet.py` maneja un Chrome real contra ese servidor: entra con
   clave mala y buena, crea una obra del registro, sube 4 archivos (2 fotos válidas,
   una de 300 px y un archivo que no es imagen), cambia portadas, edita textos, sube,
   oculta y borra un logo, prueba la seguridad y revisa en cada paso la web pública y
   los archivos guardados.

Las imágenes de prueba están en `scripts/prueba/`. `foto-b-exif6.jpg` viene acostada
con la marca EXIF de un teléfono vertical, para probar que se endereza.

## Resultado

```
OK    sin sesión redirige a entrar
OK    clave mala muestra error
OK    clave buena entra al panel
OK    cookie httpOnly y SameSite=Strict
OK    panel lista 11 obras (11)
OK    panel lista 18 logos (18)
OK    búsqueda deja 1 obra (1)
OK    crea página y abre el editor (entel-pcs-habilitacion-tienda-express-mall-plaza-tobalaba)
OK    avisa las 2 que no sirven, con su nombre
OK    quedan 2 fotos (2)
OK    la foto con EXIF girado queda vertical (1617x1999)
OK    genera varios tamaños webp (6 archivos)
OK    genera la imagen 4:5 para redes
OK    genera la imagen para compartir de la portada
OK    Portada deja esa foto primera
OK    Usar en el inicio cambia la portada del sitio
OK    guarda título y alcance
OK    el inicio muestra la nueva portada
OK    el pie de foto del inicio usa el título nuevo
OK    la página pública de la obra existe
OK    la página pública muestra las 2 fotos
OK    la imagen para compartir responde (200)
OK    aparece en la lista de obras
OK    el registro enlaza la nueva página
OK    logo nuevo queda primero y asociado al cliente
OK    logo convertido a gris sin fondo ((312, 66), 10236/10413 gris)
OK    el logo nuevo sale primero en la cinta del inicio
OK    el logo aparece en la página de la obra de ese cliente
OK    ocultar lo saca de la web
OK    borrar logo (dos pasos) lo elimina y borra el archivo
OK    pedido desde otro sitio rechazado (403)
OK    no se puede leer la carpeta de datos por /media (404, 404)
OK    después de 8 intentos fallidos bloquea, incluso con la clave buena (429)
OK    borrar foto la saca
OK    borrar página la saca y la portada vuelve a la de defecto
OK    el inicio vuelve a la primera obra
OK    la página borrada da 404 (404)
OK    guarda historial de versiones (11)
OK    después de salir la API pide sesión (401)
OK    sin errores de JavaScript ([])

40/40 pruebas OK
```

## Lo que no se pudo probar acá

- La imagen Docker: este equipo no tiene el servicio de Docker corriendo. El
  `Dockerfile` es estándar (node:20-slim) y `package-lock.json` incluye la librería de
  imágenes para Linux x64 (`@img/sharp-linux-x64`).
- Subir fotos HEIC de iPhone. Safari en iPhone las convierte a JPG al subirlas; si
  alguna llega en HEIC, la intranet avisa que no la pudo leer.
