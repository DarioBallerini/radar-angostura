// Relevamiento con el navegador integrado de Claude (la tarea programada semanal; ver NAVEGADOR.md).
// Los sitios no se leen desde Node: Claude abre cada página en su navegador, inyecta navegador/paquete.js,
// corre los extractores ahí (fetch + DOMParser, como un visitante más) y trae el resultado comprimido.
//
//   node navegador.mjs paquete              regenera navegador/paquete.js a partir de los extractores de cada módulo
//   node navegador.mjs plan FECHA           páginas a abrir, tareas de cada una y crudo anterior de cada tarea
//   node navegador.mjs recibir FECHA A.b64 SHA   decodifica lo traído del navegador y guarda los crudos en data/
//   node navegador.mjs armar FECHA          arma snapshot, alquileres y noticias de esa fecha con los crudos guardados
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import * as locales from "./locales.mjs";
import * as alquileres from "./alquileres.mjs";
import * as noticias from "./noticias.mjs";
import * as portales from "./portales.mjs";
const { argenpropNav, zonapropNav, filasArgenprop, filasZonaprop } = portales;
import { escribirSnapshot } from "./armado.mjs";

const DIR = path.dirname(new URL(import.meta.url).pathname);
const DATA = path.resolve(DIR, "../data");
const PAQUETE = path.join(DIR, "navegador", "paquete.js");

const ZP = "https://www.zonaprop.com.ar/casas-venta-villa-la-angostura.html";
const AP = "https://www.argenprop.com/casas/venta/villa-la-angostura";
async function dolarNav() {
  const j = await (await fetch("https://dolarapi.com/v1/dolares/oficial")).json();
  return { oficial: j.venta, fuente: "dolarapi.com (oficial, venta)", fecha: j.fechaActualizacion };
}

// id → [página donde corre, extractor, argumento, dónde se guarda el crudo, posproceso en el navegador]
// Posproceso: en venta los portales devuelven directo las filas del relevamiento y las noticias solo lo que usa
// la clasificación (barrios ya calculados y bajada corta), para que viaje poco desde el navegador.
export function tareas() {
  const T = {
    zonaprop: [ZP, zonapropNav, { op: "venta" }, "portales/zonaprop", "filasZonaprop"],
    "alq-zonaprop": [ZP, zonapropNav, { op: "alquiler" }, "alquileres/zonaprop"],
    argenprop: [AP, argenpropNav, { op: "venta" }, "portales/argenprop", "filasArgenprop"],
    "alq-argenprop": [AP, argenpropNav, { op: "alquiler" }, "alquileres/argenprop"],
  };
  for (const [f, url, fn] of locales.SITIOS) T["loc-" + f] = [url, fn, null, "locales/" + f];
  for (const [f, url, fn] of alquileres.SITIOS) T["alq-" + f] = [url, fn, null, "alquileres/" + f];
  T.dolar = ["https://dolarapi.com/v1/dolares/oficial", dolarNav, null, "alquileres/dolar"];
  // el argumento de noticias (fecha desde) se completa en el navegador con la fecha del día
  const { claves } = noticias.argumento("2000-01-01");
  for (const [m, url, fn] of noticias.SITIOS) T["not-" + m] = [url, fn, { claves, meses: 12 }, "noticias/" + m, "notas"];
  return T;
}

// Último crudo guardado de una tarea antes de `fecha` (el navegador manda solo la diferencia contra él).
function base(dest, fecha) {
  const dir = path.join(DATA, path.dirname(dest)), pre = path.basename(dest) + "-";
  if (!fs.existsSync(dir)) return null;
  const fs_ = fs.readdirSync(dir).filter(f => f.startsWith(pre) && /^\d{4}-\d{2}-\d{2}\.json$/.test(f.slice(pre.length)) && f.slice(pre.length, -5) < fecha).sort();
  return fs_.length ? path.posix.join("data", path.dirname(dest), fs_.at(-1)) : null;
}

// Páginas en orden, con las tareas que corren en cada una y el crudo anterior de cada tarea.
export function plan(fecha) {
  const g = new Map();
  for (const [id, [url, , , dest]] of Object.entries(tareas())) {
    const x = g.get(url) || { url, ids: [], bases: {} };
    x.ids.push(id); const b = fecha && base(dest, fecha); if (b) x.bases[id] = b;
    g.set(url, x);
  }
  return [...g.values()];
}

function paquete() {
  const T = tareas();
  const defs = Object.entries(T).map(([id, [, fn, arg, , post]]) => `  ${JSON.stringify(id)}: [${fn.toString()}, ${JSON.stringify(arg)}, ${post || "null"}]`).join(",\n");
  const js = `// Generado por scraper/navegador.mjs (node navegador.mjs paquete). No editar a mano.
// Se inyecta en cada página: radar.correr([ids], bases, commit) corre los extractores en segundo plano, radar.estado()
// muestra el avance y radar.exportar([ids]) devuelve el resultado como JSON comprimido (gzip + base64) con su SHA-256.
// Si se pasa el crudo anterior de una tarea (bases), solo viaja la diferencia contra él.
(() => {
/* ayudas de portales.mjs y noticias.mjs */
const ALIAS = ${JSON.stringify(portales.ALIAS)};
const KEYWORDS = ${JSON.stringify(portales.KEYWORDS)};
const plain = ${portales.plain.toString()};
const num = ${portales.num.toString()};
${portales.barrioDe.toString()}
${filasArgenprop.toString()}
${filasZonaprop.toString()}
const NALIAS = ${JSON.stringify(noticias.NALIAS)};
const nplain = ${noticias.plain.toString()};
const barriosDe = t => { const s = nplain(t); return [...new Set(Object.keys(NALIAS).filter(k => s.includes(" " + k + " ")).map(k => NALIAS[k]))]; };
const notas = xs => xs.map(x => ({ ...x, b: barriosDe(x.t + " . " + (x.lead || "")), lead: String(x.lead || "").slice(0, 220) }));
${dolarNav.toString()}
const T = {
${defs}
};
const R = window.radar?.res || {};
const S = k => JSON.stringify(k);
// diferencia de una lista contra la anterior: índices que siguen (en rangos) y registros nuevos
// (las notas se comparan por id: una nota publicada no cambia)
function dif(xs, prev, porId) {
  if (!Array.isArray(xs) || !Array.isArray(prev)) return null;
  const k = porId ? r => "id:" + r.id : S;
  const idx = new Map(prev.map((r, i) => [k(r), i])), keep = [], add = [];
  for (const r of xs) { const i = idx.get(k(r)); if (i == null) add.push(r); else keep.push(i); }
  keep.sort((a, b) => a - b);
  const rangos = []; for (const i of keep) { const l = rangos.at(-1); if (l && l[1] === i - 1) l[1] = i; else rangos.push([i, i]); }
  return { keep: rangos, add };
}
async function correr(ids, bases = {}, commit = "main") {
  for (const id of ids) {
    if (!T[id]) { R[id] = { estado: "error", error: "tarea desconocida" }; continue; }
    const [fn, arg0, post] = T[id], t0 = Date.now();
    let arg = arg0;
    if (arg && arg.meses) { const d = new Date(); d.setMonth(d.getMonth() - arg.meses); arg = { claves: arg.claves, desde: d.toISOString().slice(0, 10) }; }
    R[id] = { estado: "corriendo" };
    try {
      let data = await fn(arg);
      if (post) data = data && data.items ? { total: data.total, fechas: data.fechas, filas: post(data.items) } : post(data);
      const lista = Array.isArray(data) ? data : data && data.filas;
      const n = Array.isArray(lista) ? lista.length : 1;
      let envio = data;
      if (bases[id] && Array.isArray(lista)) {
        try {
          const prev = await (await fetch("https://raw.githubusercontent.com/DarioBallerini/radar-angostura/" + commit + "/" + bases[id])).json();
          const d = dif(lista, Array.isArray(prev) ? prev : prev.filas, post === notas);
          if (d) envio = { base: bases[id], ...(Array.isArray(data) ? {} : { total: data.total, fechas: data.fechas }), ...d };
        } catch (e) {}
      }
      R[id] = { estado: "ok", n, data: envio, s: Math.round((Date.now() - t0) / 1000) };
    } catch (e) { R[id] = { estado: "error", error: String(e && e.message || e), s: Math.round((Date.now() - t0) / 1000) }; }
  }
}
const b64 = buf => { let s = ""; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
async function exportar(ids) {
  const o = {}; for (const id of ids) if (R[id]?.estado === "ok") o[id] = R[id].data;
  const txt = JSON.stringify(o), bytes = new TextEncoder().encode(txt);
  const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map(b => b.toString(16).padStart(2, "0")).join("");
  const gz = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
  window.radar.ultimo = b64(gz);
  return { ids: Object.keys(o), sha, largo: window.radar.ultimo.length, partes: Math.ceil(window.radar.ultimo.length / 20000) };
}
const parte = k => window.radar.ultimo.slice(k * 20000, (k + 1) * 20000);
const estado = () => Object.fromEntries(Object.entries(R).map(([id, r]) => [id, r.estado === "ok" ? "ok " + r.n + " (" + r.s + " s)" : r.estado === "error" ? "error: " + r.error : r.estado]));
window.radar = { T, res: R, correr: (ids, bases, commit) => { correr(ids, bases, commit); return "corriendo " + ids.join(", "); }, estado, exportar, parte };
return "radar listo: " + Object.keys(T).length + " tareas";
})();
`;
  fs.mkdirSync(path.dirname(PAQUETE), { recursive: true });
  fs.writeFileSync(PAQUETE, js);
  console.log(`${PAQUETE}: ${js.length} bytes, ${Object.keys(T).length} tareas`);
}

function recibir(fecha, archivo, sha) {
  const txt = zlib.gunzipSync(Buffer.from(fs.readFileSync(archivo, "utf8").replace(/\s+/g, ""), "base64")).toString("utf8");
  const got = crypto.createHash("sha256").update(txt).digest("hex");
  if (sha && got !== sha) throw new Error(`SHA distinto: esperado ${sha}, llegó ${got}. Volver a traer ese grupo.`);
  const T = tareas();
  for (let [id, data] of Object.entries(JSON.parse(txt))) {
    if (data && data.base) { // vino solo la diferencia contra el crudo anterior
      const prev = JSON.parse(fs.readFileSync(path.resolve(DATA, "..", data.base), "utf8"));
      const lista = Array.isArray(prev) ? prev : prev.filas;
      let filas = data.keep.flatMap(([a, b]) => lista.slice(a, b + 1));
      // notas guardadas con el formato anterior (bajada larga, sin barrios): se pasan al formato compacto
      if (T[id][4] === "notas") filas = filas.map(x => x.b ? x : { ...x, b: noticias.barriosDe(x.t + " . " + (x.lead || "")), lead: String(x.lead || "").slice(0, 220) });
      filas = filas.concat(data.add);
      console.log(`${id}: ${filas.length - data.add.length} iguales a ${path.basename(data.base)}, ${data.add.length} nuevos o cambiados`);
      data = "total" in data ? { total: data.total, fechas: data.fechas, filas } : filas;
    }
    const f = path.join(DATA, `${T[id][3]}-${fecha}.json`);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(data));
    console.log(`${id}: ${Array.isArray(data) ? data.length : data.filas ? data.filas.length : 1} → ${path.relative(DATA, f)}`);
  }
}

function armar(fecha) {
  const rd = f => { const p = path.join(DATA, `${f}-${fecha}.json`); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : null; };
  const rows = [];
  const ap = rd("portales/argenprop");
  if (ap) { const r = ap; console.log(`Argenprop: ${r.length} avisos`); rows.push(...r); } else console.error("Argenprop: sin datos");
  const zp = rd("portales/zonaprop");
  if (zp) {
    const r = zp.filas; console.log(`Zonaprop: ${r.length} avisos (el portal dice ${zp.total ?? "?"})`); rows.push(...r);
    // calibración de la fecha de publicación con la antigüedad leída hoy
    const F = path.join(DATA, "zonaprop-ids.json"), j = JSON.parse(fs.readFileSync(F, "utf8")), m = new Map(j.puntos), hoy = Date.parse(fecha + "T12:00:00Z");
    for (const [id, dias] of zp.fechas || []) m.set(id, new Date(hoy - dias * 864e5).toISOString().slice(0, 10));
    j.puntos = [...m.entries()].sort((a, b) => a[0] - b[0]); fs.writeFileSync(F, JSON.stringify(j));
    console.log(`Zonaprop: ${(zp.fechas || []).length} avisos con fecha leída`);
  } else console.error("Zonaprop: sin datos");
  const { filas, descartes } = locales.normalizar(fecha);
  const cnt = {}; for (const r of filas) cnt[r[0]] = (cnt[r[0]] || 0) + 1;
  console.log(`Inmobiliarias locales: ${filas.length} casas (descartadas ${descartes.length})`, JSON.stringify(cnt));
  rows.push(...filas);
  escribirSnapshot(DATA, fecha, rows);
  try {
    const r = alquileres.normalizar(fecha);
    console.log(`Alquileres: ${r.filas.length} casas (descartados ${r.descartes.length})`);
    for (const l of r.log || []) console.log(`Alquileres arrastrados · ${l}`);
  } catch (e) { console.error("Alquileres fallaron:", e.message); }
  if (fs.readdirSync(path.join(DATA, "noticias")).some(f => f.endsWith(`-${fecha}.json`))) {
    const r = noticias.normalizar(fecha); console.log(`Noticias: ${r.notas} con barrio, ${r.hechos} hechos delictivos distintos`);
  } else console.error("Noticias: no se leyó ningún medio, queda data/noticias.json anterior");
}

const [cmd, ...args] = process.argv.slice(2);
if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (cmd === "paquete") paquete();
  else if (cmd === "plan") console.log(JSON.stringify(plan(args[0])));
  else if (cmd === "recibir") recibir(...args);
  else if (cmd === "armar") armar(args[0]);
  else { console.error("Uso: node navegador.mjs paquete | plan FECHA | recibir FECHA archivo.b64 SHA | armar FECHA"); process.exit(1); }
}
