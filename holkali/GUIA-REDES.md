# Vender con Holkali en Instagram, TikTok y Facebook

Todo se configura arriba de todo del `<script>` de `index.html`, en el bloque **VENTAS POR REDES**.
Si dejás todo vacío, la tienda funciona igual que antes.

## 1. Saber de qué red llega cada pedido (no hace falta configurar nada)

Cada pedido por WhatsApp ahora trae dos renglones nuevos:

```
🧾 Pedido N.º: HK-2811-4821
...
📲 Llegué desde: Instagram · reel-vaso
```

- **Número de pedido**: para encontrarlo en el chat y en el comprobante de la transferencia.
- **Llegué desde**: la tienda lo detecta sola cuando la abren desde la app de Instagram, TikTok o Facebook,
  desde un anuncio, o desde Google. Se recuerda 30 días, aunque el cliente vuelva después.

Para saber exactamente **qué publicación** vendió, agregá `utm_source` y `utm_campaign` a tus links:

| Dónde | Link |
| --- | --- |
| Bio de Instagram | `https://holkali.netlify.app/?utm_source=ig&utm_campaign=bio` |
| Bio de TikTok | `https://holkali.netlify.app/?utm_source=tiktok&utm_campaign=bio` |
| Historia con sticker de link | `https://holkali.netlify.app/?producto=vaso-giratorio&utm_source=ig&utm_campaign=historia` |
| Publicación de Facebook | `https://holkali.netlify.app/?producto=vaso-giratorio&utm_source=fb` |
| Estado de WhatsApp | `https://holkali.netlify.app/?utm_source=wa&utm_campaign=estado` |

`?producto=<id>` abre ese producto directo (el id es lo que aparece en la dirección después de `#producto/`).
`?v=<vendedor>` abre la página de un vendedor. Usá este formato en anuncios: es más confiable que `#producto/...`.

## 2. Compartir y publicar desde la tienda

En cada producto, **Compartir** ahora ofrece:

- **WhatsApp**, **Facebook** y **Copiar link** (cada uno marca su origen para el punto 1).
- **Copiar texto para publicar**: descripción lista para un post, reel o TikTok, con precio, precio anterior
  si está en oferta, cupón, link y hashtags. Los hashtags fijos se cambian en `SHARE_HASHTAGS`.

Dentro de los navegadores de Instagram, TikTok y Facebook, WhatsApp ahora se abre en la misma pantalla
(antes a veces la pestaña nueva quedaba bloqueada y el cliente no podía mandar el pedido).

## 3. Vista previa con foto del producto al compartir

Cuando la tienda está publicada en Netlify conectada a GitHub, en cada publicación se corre
`tools/generar.mjs`, que arma una página por producto en `p/<producto>/`. Al pegar ese link en WhatsApp,
Instagram o Facebook se ve **la foto, el nombre y el precio** del producto (no el logo general).

**Configurar Netlify una sola vez:** Site configuration → Build & deploy → **Base directory** = `holkali`.
El resto lo lee de `netlify.toml`.

Si subís el sitio arrastrando la carpeta, antes corré en tu compu (necesitás [Node.js](https://nodejs.org) 18 o más nuevo):

```
cd holkali
node tools/generar.mjs
```

Si las páginas no están generadas, los links `/p/...` igual abren el producto (lo resuelve `404.html`);
lo único que falta es la foto en la vista previa.

## 4. Píxeles de Meta y TikTok (para anuncios)

Con el píxel, Meta y TikTok saben quién vio un producto, quién lo agregó al carrito y quién mandó el pedido.
Sirve para medir qué anuncio vende y para mostrarle anuncios a quien miró y no compró.

| Variable | Dónde se consigue |
| --- | --- |
| `META_PIXEL_ID` | Administrador de eventos de Meta → Orígenes de datos → tu píxel → ID (solo números) |
| `TIKTOK_PIXEL_ID` | TikTok Ads Manager → Herramientas → Eventos → Eventos web → ID del píxel |
| `GA4_ID` | Google Analytics → Administrar → Flujos de datos → ID de medición (`G-...`). Opcional |

Eventos que se mandan:

| Qué hace el cliente | Meta | TikTok |
| --- | --- | --- |
| Entra a la tienda | PageView | page |
| Abre un producto | ViewContent | ViewContent |
| Agrega al carrito | AddToCart | AddToCart |
| Toca "Continuar con el pedido" | InitiateCheckout | InitiateCheckout |
| Manda el pedido por WhatsApp | **Lead** | **PlaceAnOrder** |
| Abre WhatsApp para consultar | Contact | Contact |
| Busca un producto | Search | Search |

El pedido se mide como **Lead** y no como Purchase porque la venta se confirma recién en el chat.
En los anuncios de Meta, elegí optimizar por **Lead** (Clientes potenciales) o por **AddToCart**.

> Si usás píxeles, sumá una línea en los Términos y condiciones avisando que usás cookies de medición de Meta/TikTok.

## 5. Catálogo para Instagram Shopping, tienda de Facebook y TikTok

El generador también arma, con los mismos productos de la planilla:

- `https://holkali.netlify.app/catalogo/meta.csv`
- `https://holkali.netlify.app/catalogo/tiktok.csv`

**Meta (Instagram + Facebook):** Commerce Manager → Catálogo → Orígenes de datos → Agregar artículos →
**Feed de datos** → **Feed programado** → pegá el link de `meta.csv` → actualización diaria.
Con eso podés etiquetar productos en posts y reels de Instagram y hacer anuncios de catálogo.

**TikTok:** TikTok Ads Manager → Activos → Catálogos → Crear → Agregar productos → **Feed de datos** →
pegá el link de `tiktok.csv` → actualización diaria.

Los ids del catálogo son los mismos que manda el píxel, así funcionan los anuncios dinámicos
("mostrale a cada uno el producto que miró").

Notas:
- Solo entran productos **con foto**. Meta y TikTok piden JPG o PNG: si tus fotos están en `fotos/` como
  `.webp`, conviene subir una versión `.jpg` o usar fotos de Google Drive.
- Los productos de vendedores entran con su nombre como marca.
- El precio anterior (columna "Precio anterior") se publica como precio de oferta.
