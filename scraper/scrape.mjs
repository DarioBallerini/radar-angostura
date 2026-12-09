// Relevamiento de todas las casas en venta y en alquiler en Villa La Angostura.
// Uso: npm install && npx playwright install chromium && npm run scrape
// Genera ../data/snapshot-AAAA-MM-DD.json (todas las casas, sin tope de precio) para cargar en Radar Angostura (pestaña Casas → "Cargar relevamiento").
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { relevar, normalizar } from "./locales.mjs";
import { argenpropNav, zonapropNav, filasArgenprop, filasZonaprop } from "./portales.mjs";
import { escribirSnapshot } from "./armado.mjs";
import * as noticias from "./noticias.mjs";
import * as alquileres from "./alquileres.mjs";
import { calibrar } from "./publicacion.mjs";

// Se releva todo el mercado; el presupuesto se filtra en la app.
const OUT_DIR = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../data");
const PROFILE = path.resolve(path.dirname(new URL(import.meta.url).pathname), ".perfil-navegador");

const sleep = ms => new Promise(r => setTimeout(r, ms + Math.random() * 1500));

// Los portales se leen con fetch + DOMParser dentro de la página (mismo extractor que usa el navegador integrado).
async function argenprop(page) {
  await page.goto("https://www.argenprop.com/casas/venta/villa-la-angostura", { waitUntil: "domcontentloaded" });
  await sleep(2000);
  return filasArgenprop(await page.evaluate(argenpropNav, { op: "venta" }));
}

async function zonaprop(page) {
  await page.goto("https://www.zonaprop.com.ar/casas-venta-villa-la-angostura.html", { waitUntil: "domcontentloaded" });
  await sleep(3500);
  return filasZonaprop((await page.evaluate(zonapropNav, { op: "venta" })).items);
}

// Navegador: si un sitio lo cierra (Zonaprop con su verificación lo hizo), se vuelve a abrir para seguir con el resto.
let ctx = null, page = null;
async function pagina() {
  if (ctx && page && !page.isClosed()) { try { await page.evaluate(() => 1); return page; } catch {} }
  if (ctx) { console.error("El navegador se cerró: se vuelve a abrir"); await ctx.close().catch(() => {}); }
  ctx = await chromium.launchPersistentContext(PROFILE, { headless: false, viewport: { width: 1280, height: 900 }, locale: "es-AR" });
  page = ctx.pages()[0] || await ctx.newPage();
  return page;
}
const date = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
const rows = [];
for (const [name, fn] of [["Argenprop", argenprop], ["Zonaprop", zonaprop]]) {
  try { const r = await fn(await pagina()); console.log(`${name}: ${r.length} avisos`); rows.push(...r); }
  catch (e) { console.error(`${name} falló:`, e.message); }
}
// fecha de publicación de Zonaprop: se recalibra con unos avisos y se estima para todos
const zIds = rows.filter(r => r[0] === "z").map(r => r[1]);
if (zIds.length) try { console.log(`Zonaprop: ${await calibrar(await pagina(), zIds, date)} avisos con fecha leída`); } catch (e) { console.error("Calibración falló:", e.message); }
// Inmobiliarias locales: guarda data/locales/<fuente>-<fecha>.json y suma sus casas
try {
  await relevar(pagina, date);
  const { filas, descartes } = normalizar(date);
  console.log(`Inmobiliarias locales: ${filas.length} casas (descartadas ${descartes.length})`);
  rows.push(...filas);
} catch (e) { console.error("Inmobiliarias locales fallaron:", e.message); }
// Casas en alquiler permanente → data/alquiler-<fecha>.json (en pesos por mes)
try {
  await alquileres.relevar(pagina, date);
  const r = alquileres.normalizar(date);
  console.log(`Alquileres: ${r.filas.length} casas (descartados ${r.descartes.length}, temporarios incluidos)`);
  for (const l of r.log || []) console.log(`Alquileres arrastrados · ${l}`);
} catch (e) { console.error("Alquileres fallaron:", e.message); }
// Noticias por barrio de los medios locales → data/noticias.json (si no se leyó ningún medio, queda el archivo anterior)
try {
  await noticias.relevar(pagina, date);
  if (!fs.readdirSync(path.join(OUT_DIR, "noticias")).some(f => f.endsWith(`-${date}.json`))) throw new Error("no se leyó ningún medio, se mantiene data/noticias.json");
  const r = noticias.normalizar(date);
  console.log(`Noticias: ${r.notas} con barrio, ${r.hechos} hechos delictivos distintos`);
} catch (e) { console.error("Noticias fallaron:", e.message); }
if (ctx) await ctx.close().catch(() => {});

try { escribirSnapshot(OUT_DIR, date, rows); } catch (e) { console.error(e.message); process.exit(1); }
