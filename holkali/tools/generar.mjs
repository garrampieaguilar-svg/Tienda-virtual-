#!/usr/bin/env node
/*
 * Holkali · generador para redes
 * ------------------------------------------------------------------
 * Lee la misma planilla que la tienda (los links están en index.html) y arma:
 *
 *   p/<producto>/index.html   Página por producto con foto, nombre y precio en la vista previa.
 *                             Cuando compartís el link en WhatsApp, Instagram o Facebook se ve el producto.
 *                             Al abrirla, lleva sola a la tienda con ese producto abierto.
 *   catalogo/meta.csv         Catálogo para Meta (Instagram Shopping, tienda de Facebook y anuncios de catálogo).
 *   catalogo/tiktok.csv       Catálogo para TikTok (anuncios de catálogo / TikTok Shop).
 *   sitemap.xml               Para que Google encuentre cada producto.
 *
 * Uso:   node tools/generar.mjs            (desde la carpeta de la tienda, necesita Node 18 o más nuevo)
 * En Netlify corre solo en cada publicación (ver netlify.toml).
 *
 * Si la planilla no responde, avisa y termina sin romper la publicación: la tienda sigue andando
 * y los links /p/... que no existan los resuelve 404.html.
 */
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/* ---------- configuración: se lee de index.html para no repetirla ---------- */
const html = await readFile(join(ROOT, "index.html"), "utf8");
function configVar(name) {
  const m = html.match(new RegExp("var\\s+" + name + "\\s*=\\s*\"([^\"]*)\""));
  return m ? m[1] : "";
}
// Se pueden pisar con variables de entorno (útil para probar con otra planilla)
const SHEET_CSV_URL = process.env.SHEET_CSV_URL ?? configVar("SHEET_CSV_URL");
const VENDORS_CSV_URL = process.env.VENDORS_CSV_URL ?? configVar("VENDORS_CSV_URL");
const SITE_URL = (process.env.SITE_URL || configVar("SITE_URL") || process.env.URL || "").replace(/\/+$/, "");
const BRAND = "Holkali";
// Si en index.html SHOW_PRICES = false, la vista previa al compartir tampoco muestra el precio
// (los catálogos de Meta y TikTok sí lo llevan: es obligatorio para ellos).
const SHOW_PRICES = !/var\s+SHOW_PRICES\s*=\s*false/.test(html);

/* ---------- mismas reglas que la tienda (rowsToProducts en index.html) ---------- */
function normKey(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function slugify(s) { return normKey(s).replace(/ /g, "-") || "producto"; }

function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  text = String(text).replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => String(x).trim() !== ""));
}

function parsePrice(v) {
  let s = String(v == null ? "" : v).replace(/[^\d.,]/g, "");
  if (!s) return NaN;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  const n = parseFloat(s);
  return Number.isFinite(n) ? Math.round(n) : NaN;
}

function photoUrl(v) {
  v = String(v || "").trim();
  if (!v) return "";
  const m = v.match(/drive\.google\.com\/(?:file\/d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=|thumbnail\?(?:.*&)?id=)([A-Za-z0-9_-]{10,})/);
  if (m) return "https://lh3.googleusercontent.com/d/" + m[1];
  if (/^https?:\/\//i.test(v)) return v;
  return "fotos/" + v.replace(/^\/+/, "").replace(/^fotos\//i, "");
}
// Un video pegado en la celda Foto no es una foto: no va a los catálogos ni a la vista previa
const looksLikeVideo = (t) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(t) || /(youtube\.com|youtu\.be|tiktok\.com|vimeo\.com)\//i.test(t) || /instagram\.com\/(?:[\w.]+\/)?(?:reels?|tv)\//i.test(t);
const photosFrom = (v) => String(v || "").split(/[\s,;|]+/).filter((t) => t && !looksLikeVideo(t)).map(photoUrl).filter(Boolean);
// Foto pública y grande, para la vista previa y los catálogos
function publicPhoto(u) {
  if (!u) return "";
  if (/lh3\.googleusercontent\.com\/d\/[A-Za-z0-9_-]+$/.test(u)) return u + "=w1200";
  if (/^https?:\/\//i.test(u)) return u;
  return SITE_URL ? SITE_URL + "/" + u : "";
}

const COLUMN_ALIASES = {
  name: ["nombre", "producto", "prenda", "name"],
  category: ["categoria", "category", "rubro", "tipo"],
  price: ["precio", "price", "valor"],
  desc: ["descripcion", "detalle", "description", "desc"],
  image: ["foto", "fotos", "imagen", "image", "link foto", "url foto", "foto link"],
  available: ["disponible", "stock", "activo", "visible", "mostrar"],
  color: ["color", "colores", "colour"],
  oldPrice: ["precio anterior", "precio antes", "antes", "precio lista", "precio original", "precio tachado"],
  units: ["unidades", "unidades en stock", "cantidad", "existencias", "stock unidades", "unidades disponibles"],
};
const SPECIAL = ["portada", "inicio", "banner", "imagen de inicio", "galeria", "sala", "museo", "bienvenida",
  "confianza", "clientes", "pedidos reales", "pedidos", "envios", "fotos reales", "resenas", "figura", "recorte", "figura portada"];
const HIDDEN = ["no", "0", "false", "falso", "agotado", "oculto", "sin stock"];

function rowsToProducts(rows, vendor) {
  if (rows.length < 2) return [];
  const header = rows[0].map(normKey), idx = {};
  for (const k of Object.keys(COLUMN_ALIASES)) idx[k] = header.findIndex((h) => COLUMN_ALIASES[k].includes(h));
  if (idx.name < 0 || idx.price < 0) throw new Error("Faltan las columnas Nombre y Precio");
  const seen = {}, out = [], groups = {};
  for (const r of rows.slice(1)) {
    const get = (k) => (idx[k] < 0 ? "" : String(r[idx[k]] == null ? "" : r[idx[k]]).trim());
    if (SPECIAL.includes(normKey(get("category")))) continue;
    const name = get("name"), price = parsePrice(get("price"));
    if (!name || !Number.isFinite(price)) continue;
    if (HIDDEN.includes(normKey(get("available")))) continue;
    let unitsRaw = get("units");
    if (!unitsRaw && /^\d+$/.test(get("available"))) unitsRaw = get("available");
    const units = /^\d+$/.test(unitsRaw) ? parseInt(unitsRaw, 10) : null;
    if (units === 0) continue;
    let oldP = parsePrice(get("oldPrice"));
    oldP = Number.isFinite(oldP) && oldP > price ? oldP : null;
    const colors = get("color") ? get("color").split(/[,;\/]+/).map((x) => x.trim()).filter(Boolean) : [];
    const category = get("category") || "Otros";
    const key = normKey(name) + "|" + normKey(category);
    let prod = colors.length ? groups[key] : null;
    if (!prod) {
      let id = (vendor ? vendor.slug + "--" : "") + slugify(name);
      if (seen[id]) { seen[id]++; id += "-" + seen[id]; } else seen[id] = 1;
      prod = { id, name, category, desc: get("desc"), price, oldPrice: oldP, images: [], colors: [], vendor: vendor ? vendor.name : "" };
      out.push(prod);
      if (colors.length) groups[key] = prod;
    }
    if (!prod.desc && get("desc")) prod.desc = get("desc");
    if (price < prod.price) { prod.price = price; prod.oldPrice = oldP; }
    for (const u of photosFrom(get("image"))) if (!prod.images.includes(u)) prod.images.push(u);
    for (const c of colors) if (!prod.colors.includes(c)) prod.colors.push(c);
  }
  return out;
}

async function fetchText(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const text = await r.text();
    if (/^\s*</.test(text)) throw new Error("el link no es una planilla publicada como CSV");
    return text;
  } finally { clearTimeout(t); }
}

async function loadVendors() {
  if (!VENDORS_CSV_URL) return [];
  let rows;
  try { rows = parseCSV(await fetchText(VENDORS_CSV_URL)); }
  catch (e) { console.warn("· No se pudo leer la planilla de vendedores:", e.message); return []; }
  if (rows.length < 2) return [];
  const header = rows[0].map(normKey);
  const col = (names) => header.findIndex((h) => names.includes(h));
  const iSlug = col(["slug", "usuario", "id"]), iName = col(["nombre", "marca", "tienda", "name"]);
  const iSheet = col(["planilla", "csv", "link planilla", "productos", "hoja"]), iActive = col(["activo", "visible", "mostrar"]);
  const out = [], seen = new Set(["holkali", ""]);
  for (const r of rows.slice(1)) {
    const g = (i) => (i < 0 ? "" : String(r[i] || "").trim());
    if (HIDDEN.includes(normKey(g(iActive)))) continue;
    const name = g(iName), sheet = g(iSheet);
    if (!name || !/^https:\/\//i.test(sheet)) continue;
    const slug = slugify(g(iSlug) || name);
    if (seen.has(slug)) continue;
    seen.add(slug);
    try { out.push(...rowsToProducts(parseCSV(await fetchText(sheet)), { slug, name: name.slice(0, 60) })); }
    catch (e) { console.warn("· No se pudo leer la planilla de " + name + ":", e.message); }
  }
  return out;
}

/* ---------- salida ---------- */
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const moneyAR = (n) => "$" + Math.round(n).toLocaleString("es-AR");
const csvCell = (v) => { const s = String(v == null ? "" : v).replace(/\r?\n/g, " "); return /[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (rows) => rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
const productLink = (p) => SITE_URL + "/?producto=" + encodeURIComponent(p.id);
const shareLink = (p) => SITE_URL + "/p/" + encodeURIComponent(p.id) + "/";

function productPage(p) {
  const title = p.name + " · " + (p.vendor || BRAND);
  const priceTxt = SHOW_PRICES ? moneyAR(p.price) + (p.oldPrice ? " (antes " + moneyAR(p.oldPrice) + ")" : "") + ". " : "";
  const desc = ((p.desc ? p.desc + ". " : "") + priceTxt + "Pedilo por WhatsApp, envíos a todo el país.").slice(0, 300);
  const img = publicPhoto(p.images[0]) || (SITE_URL ? SITE_URL + "/icons/og.png" : "");
  const target = "../../?producto=" + encodeURIComponent(p.id);
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(shareLink(p))}">
<meta property="og:type" content="product">
<meta property="og:locale" content="es_AR">
<meta property="og:site_name" content="${esc(BRAND)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(shareLink(p))}">
${img ? `<meta property="og:image" content="${esc(img)}">\n` : ""}${SHOW_PRICES ? `<meta property="product:price:amount" content="${p.price}">
<meta property="product:price:currency" content="ARS">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
${img ? `<meta name="twitter:image" content="${esc(img)}">\n` : ""}<link rel="icon" type="image/png" href="../../icons/favicon-48.png">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.desc || p.name, category: p.category,
    image: img || undefined, brand: { "@type": "Brand", name: p.vendor || BRAND },
    offers: { "@type": "Offer", priceCurrency: "ARS", price: String(p.price), availability: "https://schema.org/InStock", url: shareLink(p) },
  }).replace(/</g, "\\u003c")}</script>
<script>location.replace(${JSON.stringify(target)} + location.search.replace(/^\\?/, "&"));</script>
<style>body{font-family:system-ui,sans-serif;background:#f3f2ee;color:#111;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center}a{color:inherit}</style>
</head>
<body>
<p>Abriendo <a href="${esc(target)}">${esc(p.name)}</a>…</p>
</body>
</html>
`;
}

async function main() {
  if (!SHEET_CSV_URL) { console.log("· SHEET_CSV_URL está vacío en index.html: no hay nada que generar."); return; }
  if (!SITE_URL) console.warn("· Falta SITE_URL en index.html: los catálogos necesitan la dirección pública de la tienda.");
  let products;
  try { products = rowsToProducts(parseCSV(await fetchText(SHEET_CSV_URL))); }
  catch (e) { console.warn("· No se pudo leer la planilla de productos (" + e.message + "). No se generó nada; la tienda funciona igual."); return; }
  products = products.concat(await loadVendors());

  await rm(join(ROOT, "p"), { recursive: true, force: true });
  for (const p of products) {
    const dir = join(ROOT, "p", p.id);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "index.html"), productPage(p));
  }

  // Catálogos: un renglón por producto, con el mismo id que mandan los píxeles (así funcionan los anuncios de catálogo)
  const withPhoto = products.filter((p) => publicPhoto(p.images[0]));
  const descOf = (p) => (p.desc || p.name).slice(0, 5000);
  const meta = [["id", "title", "description", "availability", "condition", "price", "sale_price", "link", "image_link", "additional_image_link", "brand", "product_type", "color"]];
  const tiktok = [["sku_id", "title", "description", "availability", "condition", "price", "sale_price", "link", "image_link", "additional_image_link", "brand", "product_type"]];
  for (const p of withPhoto) {
    const regular = (p.oldPrice || p.price) + " ARS", sale = p.oldPrice ? p.price + " ARS" : "";
    const extra = p.images.slice(1, 10).map(publicPhoto).filter(Boolean).join(",");
    const brand = p.vendor || BRAND;
    meta.push([p.id, p.name.slice(0, 150), descOf(p), "in stock", "new", regular, sale, productLink(p), publicPhoto(p.images[0]), extra, brand, p.category, p.colors.join("/")]);
    tiktok.push([p.id, p.name.slice(0, 150), descOf(p), "in stock", "new", regular, sale, productLink(p), publicPhoto(p.images[0]), extra, brand, p.category]);
  }
  await mkdir(join(ROOT, "catalogo"), { recursive: true });
  await writeFile(join(ROOT, "catalogo", "meta.csv"), csv(meta));
  await writeFile(join(ROOT, "catalogo", "tiktok.csv"), csv(tiktok));

  if (SITE_URL) {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [SITE_URL + "/"].concat(products.map(shareLink));
    await writeFile(join(ROOT, "sitemap.xml"),
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map((u) => "  <url><loc>" + esc(u) + "</loc><lastmod>" + today + "</lastmod></url>").join("\n") + "\n</urlset>\n");
  }

  const skipped = products.length - withPhoto.length;
  console.log("✓ " + products.length + " páginas de producto en p/");
  console.log("✓ catálogo/meta.csv y catalogo/tiktok.csv con " + withPhoto.length + " productos" + (skipped ? " (" + skipped + " sin foto quedaron afuera)" : ""));
  if (SITE_URL) console.log("✓ sitemap.xml");
}

main().catch((e) => { console.warn("· El generador falló, pero la tienda funciona igual:", e); });
