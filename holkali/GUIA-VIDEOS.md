# Videos en Holkali

Cada producto puede tener **uno o varios videos**. Se cargan en la planilla, en la columna **Video**
(si no existe, creá una columna con ese nombre). Varios videos van separados por espacio o coma.

## Qué podés poner

| Fuente | Qué pegar en la planilla | Cómo se ve |
| --- | --- | --- |
| **Archivo propio** (el más rápido) | El nombre del archivo, ej. `vaso.mp4`, después de copiarlo a la carpeta `videos/` | Se reproduce solo, en bucle y sin sonido (ideal para videos que giran). Botón **Sonido** para activarlo |
| **Link directo** (Cloudinary, etc.) | El link que termina en `.mp4`, `.webm` o `.mov` | Igual que el archivo propio |
| **Google Drive** | El link de compartir del video ("Cualquier persona con el enlace") | Se intenta como archivo; si Drive no lo deja (videos pesados), se abre el reproductor de Drive |
| **YouTube** | Link de un video o un Short | Reproductor de YouTube |
| **TikTok** | Link del video, ej. `tiktok.com/@usuario/video/123...` | Reproductor de TikTok |
| **Instagram** | Link de un reel | Reproductor de Instagram |
| **Vimeo** | Link del video | Reproductor de Vimeo |

También funciona pegar el video en la columna **Foto**: la tienda reconoce los `.mp4`, YouTube, TikTok,
reels y Vimeo y los trata como video. (Los videos de Drive van en la columna Video, porque desde ahí no se distingue de una foto.)

No sirven los links cortos de TikTok (`vm.tiktok.com/...`): abrilos en el navegador y copiá la dirección completa.

## Dónde aparecen

- **Página del producto**: los videos de archivo van primero, después las fotos y al final los de YouTube/TikTok/Instagram
  (pesan más, así no se cargan hasta que el cliente los elige). Cada uno tiene su miniatura.
- **Tarjetas de la colección**: si el producto tiene un video de archivo, la tarjeta muestra "Video 360°" y se anima en las
  categorías. Si solo tiene YouTube/TikTok/Instagram, dice "Video".
- **Colores**: si el producto tiene un color por fila, cada color tiene sus propios videos.

## Cómo subir un video propio (archivo)

1. **Achicalo.** Un video del celular pesa 50 a 300 MB y la tienda se pondría lenta. Con [ffmpeg](https://ffmpeg.org/download.html) instalado:

   ```
   node tools/optimizar-video.mjs mi-video.mov
   node tools/optimizar-video.mjs mi-video.mov --sin-audio   # si gira o no tiene voz: pesa menos
   ```

   Queda un `.mp4` liviano (normalmente 1 a 6 MB) en `videos/` y te dice qué escribir en la planilla.
2. **Subilo**: volvé a publicar la tienda (arrastrando la carpeta a Netlify, o con un commit si está conectada a GitHub).
3. **En la planilla**, columna Video: el nombre que te mostró (ej. `mi-video.mp4`).

Recomendado: menos de 8 MB por video, de 5 a 30 segundos, vertical o cuadrado.

## Si un video no se ve

- **Drive**: compartilo como "Cualquier persona con el enlace". Si pesa mucho, mejor `tools/optimizar-video.mjs` y subirlo a `videos/`.
- **Archivo propio**: el nombre en la planilla tiene que ser igual al del archivo (mayúsculas, guiones y `.mp4`).
- **Instagram o TikTok**: el video tiene que ser público; si la cuenta es privada o el video está restringido, no carga.
- Si un video no se puede cargar, la tienda lo saca de la galería y deja las fotos: nunca queda un cuadro roto.
- Con el ahorro de datos o "reducir movimiento" activado en el celular, los videos no se muestran (por respeto al cliente).

## Para vendedores (emprendedores)

La planilla de cada vendedor también tiene la columna **Video** (ya está en `plantillas/productos-vendedor.csv`).
Ellos no pueden subir archivos a tu carpeta `videos/`: tienen que usar YouTube, TikTok, Instagram, Vimeo o Drive.
