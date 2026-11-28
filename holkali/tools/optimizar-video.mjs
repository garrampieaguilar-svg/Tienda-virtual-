#!/usr/bin/env node
/*
 * Holkali · optimizar videos para la tienda
 * ------------------------------------------------------------------
 * Los videos del celular pesan 50 a 300 MB: la tienda tarda en abrir y se come los datos del cliente.
 * Este programa los convierte a un .mp4 liviano (1 a 6 MB) que se ve bien en cualquier celular,
 * y lo deja en la carpeta videos/ listo para usar.
 *
 * Necesita ffmpeg instalado (https://ffmpeg.org/download.html, o "brew install ffmpeg" / "winget install ffmpeg").
 *
 * Uso:
 *   node tools/optimizar-video.mjs mi-video.mov
 *   node tools/optimizar-video.mjs video1.mp4 video2.mov --sin-audio     (para videos que giran: sin sonido pesan menos)
 *   node tools/optimizar-video.mjs mi-video.mov --ancho 540              (más liviano todavía)
 *
 * Después, en la planilla, en la columna Video escribí el nombre que se muestra al final (ej: mi-video.mp4).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, statSync, existsSync } from "node:fs";
import { basename, extname, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "videos");
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i > -1 && args[i + 1] ? args[i + 1] : d; };
const width = Math.max(240, Math.min(1080, parseInt(opt("--ancho", "720"), 10) || 720));
const noAudio = flag("--sin-audio");
const optValues = new Set([opt("--ancho", null)].filter(Boolean));
const files = args.filter((a) => !a.startsWith("--") && !optValues.has(a));

if (!files.length) {
  console.log("Uso: node tools/optimizar-video.mjs <video> [otro-video ...] [--sin-audio] [--ancho 720]");
  process.exit(1);
}
if (spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status !== 0) {
  console.error("No encontré ffmpeg. Instalalo desde https://ffmpeg.org/download.html y volvé a probar.");
  process.exit(1);
}
mkdirSync(OUT_DIR, { recursive: true });

const mb = (f) => (statSync(f).size / 1048576).toFixed(1) + " MB";
let failed = 0;
for (const f of files) {
  if (!existsSync(f)) { console.error("✗ No existe: " + f); failed++; continue; }
  // nombre simple para la planilla: sin tildes, espacios ni símbolos
  const name = basename(f, extname(f)).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "video";
  const out = join(OUT_DIR, name + ".mp4");
  if (out === f) { console.error("✗ " + f + " ya está en videos/ con ese nombre: renombralo antes."); failed++; continue; }
  console.log("→ " + f + " (" + mb(f) + ")");
  const r = spawnSync("ffmpeg", [
    "-y", "-loglevel", "error", "-i", f,
    // ancho máximo (sin agrandar), medidas pares, orientación respetada
    "-vf", `scale='min(${width},iw)':-2`,
    "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p", "-crf", "28", "-preset", "slow",
    "-movflags", "+faststart", // empieza a reproducirse antes de bajar todo el archivo
    ...(noAudio ? ["-an"] : ["-c:a", "aac", "-b:a", "96k"]),
    out,
  ], { stdio: "inherit" });
  if (r.status !== 0) { console.error("✗ No se pudo convertir " + f); failed++; continue; }
  console.log("✓ " + name + ".mp4 (" + mb(out) + ")   → en la planilla, columna Video: " + name + ".mp4");
}
process.exit(failed ? 1 : 0);
