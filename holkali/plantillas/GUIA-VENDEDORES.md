# Cómo sumar vendedores a Holkali

## Una sola vez (vos)
1. En tu Google Drive creá una planilla nueva llamada **Vendedores** con las columnas de `plantillas/vendedores.csv`.
2. Archivo → Compartir → Publicar en la Web → elegí la hoja → formato **CSV** → Publicar. Copiá el link.
3. En `index.html`, pegalo en `VENDORS_CSV_URL` (está debajo de `SHEET_CSV_URL`) y volvé a subir el sitio.
   Mientras esté vacío, Holkali funciona igual que antes.

## Por cada vendedor nuevo
1. El vendedor crea su planilla con las columnas de `plantillas/productos-vendedor.csv` (son las mismas que usás vos) y la publica como CSV.
2. Vos agregás una fila en **Vendedores**:
   - `slug`: su dirección. Ej: `lu-deco` → `tusitio/#v/lu-deco`
   - `nombre`, `descripcion`, `logo` (link de foto de Drive, opcional)
   - `color`: hex oscuro tipo `#1f5f4a` (si es muy claro se ignora y queda el dorado de Holkali)
   - `whatsapp`: con 54 9 + característica + número, sin 15 ni espacios
   - `planilla`: el link CSV de SU planilla
   - `instagram`: usuario, opcional. `activo`: `no` lo oculta sin borrarlo.
3. Listo: aparece en "Emprendedores en Holkali", con su página y sus productos en la colección general.

## Cómo funciona el pedido
- Cada pedido le llega al WhatsApp de **cada vendedor**. Si el cliente compra a dos vendedores, el botón manda un pedido, y después el siguiente.
- El cupón, el envío, los datos de transferencia y el punto de encuentro de Holkali solo valen para productos de Holkali. Con los vendedores, pago y envío los coordina cada uno.
- Los vendedores solo pueden cargar productos: no pueden tocar portada, galería ni "pedidos reales".

## Límites de esta etapa
- No hay login: la planilla de cada vendedor es su panel, y quien tenga el link de edición puede cambiarla. Compartila solo con el vendedor.
- Si la planilla de un vendedor falla, esa tienda desaparece hasta la próxima carga; el resto sigue andando.
- Pensado para unos 10 a 20 vendedores. Más allá conviene pasar a base de datos (Supabase).

## Control de stock por unidades

En la planilla de productos hay una columna **Unidades**: ahí va cuántas unidades tenés de ese producto (o de ese color, si cargás una fila por color).

- **Con un número** (por ejemplo 5): el cliente no puede pedir más de 5. Si quedan 5 o menos, la tienda muestra "Quedan 5" o "Última unidad".
- **Con 0**: el producto (o ese color) deja de mostrarse.
- **Vacío**: sin límite, como antes.

Importante: la tienda no descuenta sola. Cada vez que vendés, restá las unidades en la planilla.

## Videos

La columna **Video** acepta un link de YouTube, TikTok, Instagram (reel), Vimeo o Google Drive; se pueden poner varios separados por espacio.
Los vendedores no pueden subir archivos a la carpeta `videos/` de Holkali. Más detalles en `GUIA-VIDEOS.md`.
