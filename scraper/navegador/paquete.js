// Generado por scraper/navegador.mjs (node navegador.mjs paquete). No editar a mano.
// Se inyecta en cada página: radar.correr([ids], bases, commit) corre los extractores en segundo plano, radar.estado()
// muestra el avance y radar.exportar([ids]) devuelve el resultado como JSON comprimido (gzip + base64) con su SHA-256.
// Si se pasa el crudo anterior de una tarea (bases), solo viaja la diferencia contra él.
(() => {
/* ayudas de portales.mjs y noticias.mjs */
const ALIAS = {"villa la angostura":"","puerto":"Puerto Manzano","faldeo manzano":"Puerto Manzano","lomas de correntoso":"Lomas del Correntoso","epulaufquen":"Epulafquen","peumayen":"Peumayén","altos de cumelen":"Cumelén","cumelen":"Cumelén","el mallin":"El Mallín","rincon del totoral":"Rincón del Totoral","faldeo del bayo":"Faldeo del Bayo","la villa":"La Villa (Puerto)","barrio norte":"Barrio Norte"};
const KEYWORDS = [["puerto manzano","Puerto Manzano"],["las balsas","Las Balsas"],["piedritas","Las Piedritas"],["barrio norte","Barrio Norte"],["peumay","Peumayén"],["tres cerros","Tres Cerros"],["3 cerros","Tres Cerros"],["epulaf","Epulafquen"],["epulauf","Epulafquen"],["lomas del correntoso","Lomas del Correntoso"],["villa correntoso","Villa Correntoso"],["correntoso","Villa Correntoso"],["cumel","Cumelén"],["faldeo del bayo","Faldeo del Bayo"],["el mallin","El Mallín"],["el once","El Once"],["barrio once","El Once"],["los volcanes","Los Volcanes"],["totoral","Rincón del Totoral"],["el cruce","El Cruce"]];
const plain = s => (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const num = s => { const m = String(s || "").match(/(\d[\d.]*)/); return m ? Number(m[1].replace(/\./g, "")) : null; };
function barrioDe(raw, desc) {
  const k = plain(raw);
  let b = k in ALIAS ? ALIAS[k] : (raw || "").trim();
  if (b && !/neuquen/.test(plain(b))) return b;
  const d = plain(desc);
  for (const [kw, name] of KEYWORDS) if (d.includes(kw)) return name;
  return "Sin barrio";
}
function filasArgenprop(items) {
  const out = new Map();
  for (const it of items) {
    if (it.moneda !== "2") continue;
    const slug = it.href.replace(/^\//, "").replace("casa-en-venta-en-", "").replace(/--\d+$/, "");
    out.set(it.id, ["a", it.id, it.price, barrioDe(it.address.split(",").pop(), it.desc),
      num((it.feats.match(/(\d+)\s*m² cub/) || [])[1]), num((it.feats.match(/(\d+)\s*m² tot/) || [])[1]),
      it.dorm ? Number(it.dorm) : null, slug]);
  }
  return [...out.values()];
}
function filasZonaprop(items) {
  const out = new Map();
  for (const it of items) {
    const m = it.price.match(/USD\s*([\d.]+)/);
    if (!m) continue;
    const price = Number(m[1].replace(/\./g, ""));
    if (price < 20000) continue;
    if (/nordelta|tigre|zona-norte/i.test(it.href)) continue; // avisos mal ubicados
    const locParts = it.loc.split(",").map(s => s.trim());
    const raw = /angostura/i.test(locParts[0]) ? "" : locParts[0];
    let tot = num((it.feats.match(/(\d+)\s*m² tot/) || [])[1]); if (tot > 200000) tot = null;
    const cub = (it.feats.match(/(\d+)\s*m² cub/) || [])[1] || (it.desc.match(/(\d{2,3})(?:[.,]\d+)?\s*m(?:2|²|ts)\s*(?:cubiertos|construidos)/i) || [])[1];
    out.set(it.id, ["z", it.id, price, barrioDe(raw, it.desc), cub ? Number(cub) : null, tot,
      num((it.feats.match(/(\d+)\s*dorm/) || [])[1]), null]);
  }
  return [...out.values()];
}
const NALIAS = {"lomas del correntoso":"Lomas del Correntoso","lomas de correntoso":"Lomas del Correntoso","villa correntoso":"Villa Correntoso","barrio norte":"Barrio Norte","barrio el once":"El Once","barrio once":"El Once","tres cerros":"Tres Cerros","3 cerros":"Tres Cerros","peumayen":"Peumayén","epulafquen":"Epulafquen","epulaufquen":"Epulafquen","las balsas":"Las Balsas","las piedritas":"Las Piedritas","los volcanes":"Los Volcanes","barrio el cruce":"El Cruce","barrio cruce":"El Cruce","las margaritas":"Las Margaritas","el mallin":"El Mallín","barrio mallin":"El Mallín","puerto manzano":"Puerto Manzano","altos de manzano":"Puerto Manzano","peninsula manzano":"Puerto Manzano","rio bonito":"Puerto Manzano","manzano chico":"Puerto Manzano","cumelen":"Cumelén","faldeo del bayo":"Faldeo del Bayo","barrio belvedere":"Belvedere","cuyen co":"Cuyén Có","barrio siete lagos":"Siete Lagos","barrio 7 lagos":"Siete Lagos","macrolote":"Macrolotes","cahuin hue":"Cahuín Hué","bandurrias":"Bandurrias","barrio la cabana":"La Cabaña","76 viviendas":"76 Viviendas","puertos de la villa":"Puertos de la Villa","barrio la villa":"La Villa (Puerto)","barrio el puerto":"La Villa (Puerto)","bahia brava":"La Villa (Puerto)","barrio arauco":"Arauco","del cipres":"Del Ciprés","maikana":"Maikana","loma guacha":"Loma Guacha","antilhue":"Antilhue","muelle de piedra":"Muelle de Piedra","microcentro":"Centro","zona centrica":"Centro","avenida arrayanes":"Centro","av arrayanes":"Centro","casco centrico":"Centro"};
const nplain = s => " " + String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, " ") + " ";
const barriosDe = t => { const s = nplain(t); return [...new Set(Object.keys(NALIAS).filter(k => s.includes(" " + k + " ")).map(k => NALIAS[k]))]; };
const notas = xs => xs.map(x => ({ ...x, b: barriosDe(x.t + " . " + (x.lead || "")), lead: String(x.lead || "").slice(0, 220) }));
async function dolarNav() {
  const j = await (await fetch("https://dolarapi.com/v1/dolares/oficial")).json();
  return { oficial: j.venta, fuente: "dolarapi.com (oficial, venta)", fecha: j.fechaActualizacion };
}
const T = {
  "zonaprop": [async function zonapropNav({ op }) {
  const sleep = ms => new Promise(r => setTimeout(r, ms + Math.random() * 800));
  const listados = op === "alquiler" ? ["casas-alquiler-villa-la-angostura"]
    : ["casas-venta-villa-la-angostura", "casas-venta-villa-la-angostura-orden-precio-descendente", "casas-venta-villa-la-angostura-orden-precio-ascendente"];
  const out = new Map();
  let total = null;
  for (const l of listados) {
    for (let n = 1; n <= 9; n++) {
      const r = await fetch(`/${l}${n > 1 ? "-pagina-" + n : ""}.html`); if (!r.ok) break;
      const d = new DOMParser().parseFromString(await r.text(), "text/html");
      total ??= Number((d.querySelector("h1")?.textContent.match(/^\s*([\d.]+)/) || [])[1]?.replace(/\./g, "")) || null;
      const items = [...d.querySelectorAll('[data-qa="posting PROPERTY"]')].map(c => {
        const q = s => (c.querySelector(`[data-qa="${s}"]`)?.textContent || "").trim().replace(/\s+/g, " ");
        return { id: c.dataset.id, price: q("POSTING_CARD_PRICE"), loc: q("POSTING_CARD_LOCATION"),
          feats: [...(c.querySelector('[data-qa="POSTING_CARD_FEATURES"]')?.children || [])].map(e => e.textContent.trim().replace(/\s+/g, " ")).join("|"),
          desc: q("POSTING_CARD_DESCRIPTION"), href: c.dataset.toPosting || "" };
      });
      const before = out.size;
      for (const it of items) out.set(it.id, it);
      if (!items.length || out.size === before) break;
      await sleep(1200);
    }
    if (total && out.size >= total) break;
  }
  const items = [...out.values()];
  if (op === "alquiler") return items.map(i => [i.id, i.price, i.loc, i.feats, i.desc.slice(0, 300), i.href.split("?")[0]]);
  // antigüedad de 8 avisos repartidos por número de aviso
  const s = items.map(i => Number(i.id)).sort((a, b) => a - b), pick = new Set(), fechas = [];
  for (let i = 0; i < 8 && s.length; i++) pick.add(s[Math.round(i * (s.length - 1) / 7)]);
  for (const id of pick) {
    try {
      const h = await (await fetch(`/propiedades/clasificado/veclcain-casa-${id}.html`)).text();
      const a = (h.match(/const antiquity\s*=\s*'([^']*)'/) || [])[1] || "";
      const dias = /hoy/.test(a) ? 0 : /ayer/.test(a) ? 1 : +((a.match(/hace (\d+) d/) || [])[1] ?? NaN);
      if (!isNaN(dias)) fechas.push([id, dias]);
    } catch (e) {}
    await sleep(1500);
  }
  return { total, items, fechas };
}, {"op":"venta"}, filasZonaprop],
  "alq-zonaprop": [async function zonapropNav({ op }) {
  const sleep = ms => new Promise(r => setTimeout(r, ms + Math.random() * 800));
  const listados = op === "alquiler" ? ["casas-alquiler-villa-la-angostura"]
    : ["casas-venta-villa-la-angostura", "casas-venta-villa-la-angostura-orden-precio-descendente", "casas-venta-villa-la-angostura-orden-precio-ascendente"];
  const out = new Map();
  let total = null;
  for (const l of listados) {
    for (let n = 1; n <= 9; n++) {
      const r = await fetch(`/${l}${n > 1 ? "-pagina-" + n : ""}.html`); if (!r.ok) break;
      const d = new DOMParser().parseFromString(await r.text(), "text/html");
      total ??= Number((d.querySelector("h1")?.textContent.match(/^\s*([\d.]+)/) || [])[1]?.replace(/\./g, "")) || null;
      const items = [...d.querySelectorAll('[data-qa="posting PROPERTY"]')].map(c => {
        const q = s => (c.querySelector(`[data-qa="${s}"]`)?.textContent || "").trim().replace(/\s+/g, " ");
        return { id: c.dataset.id, price: q("POSTING_CARD_PRICE"), loc: q("POSTING_CARD_LOCATION"),
          feats: [...(c.querySelector('[data-qa="POSTING_CARD_FEATURES"]')?.children || [])].map(e => e.textContent.trim().replace(/\s+/g, " ")).join("|"),
          desc: q("POSTING_CARD_DESCRIPTION"), href: c.dataset.toPosting || "" };
      });
      const before = out.size;
      for (const it of items) out.set(it.id, it);
      if (!items.length || out.size === before) break;
      await sleep(1200);
    }
    if (total && out.size >= total) break;
  }
  const items = [...out.values()];
  if (op === "alquiler") return items.map(i => [i.id, i.price, i.loc, i.feats, i.desc.slice(0, 300), i.href.split("?")[0]]);
  // antigüedad de 8 avisos repartidos por número de aviso
  const s = items.map(i => Number(i.id)).sort((a, b) => a - b), pick = new Set(), fechas = [];
  for (let i = 0; i < 8 && s.length; i++) pick.add(s[Math.round(i * (s.length - 1) / 7)]);
  for (const id of pick) {
    try {
      const h = await (await fetch(`/propiedades/clasificado/veclcain-casa-${id}.html`)).text();
      const a = (h.match(/const antiquity\s*=\s*'([^']*)'/) || [])[1] || "";
      const dias = /hoy/.test(a) ? 0 : /ayer/.test(a) ? 1 : +((a.match(/hace (\d+) d/) || [])[1] ?? NaN);
      if (!isNaN(dias)) fechas.push([id, dias]);
    } catch (e) {}
    await sleep(1500);
  }
  return { total, items, fechas };
}, {"op":"alquiler"}, null],
  "argenprop": [async function argenpropNav({ op }) {
  const sleep = ms => new Promise(r => setTimeout(r, ms + Math.random() * 800));
  const base = `/casas/${op}/villa-la-angostura`, out = new Map();
  for (let n = 1; n <= 20; n++) {
    const r = await fetch(n === 1 ? base : `${base}?pagina-${n}`); if (!r.ok) break;
    const d = new DOMParser().parseFromString(await r.text(), "text/html");
    const items = [...d.querySelectorAll("a.card[idaviso]")].map(c => {
      const t = s => (c.querySelector(s)?.textContent || "").trim().replace(/\s+/g, " ");
      return { id: c.getAttribute("idaviso"), href: c.getAttribute("href"), moneda: c.getAttribute("idmoneda"), price: Number(c.getAttribute("montooperacion")),
        dorm: c.getAttribute("dormitorios"), address: t(".card__address"), feats: [...c.querySelectorAll(".card__main-features li")].map(l => l.textContent.trim().replace(/\s+/g, " ")).join("|"),
        desc: t(".card__title") + " " + t(".card__info") };
    });
    const before = out.size;
    for (const it of items) out.set(it.id, it);
    if (!items.length || out.size === before) break;
    await sleep(1200);
  }
  const items = [...out.values()];
  // alquiler: mismo formato de lista que usaba alquileres.mjs
  return op === "alquiler" ? items.map(i => [i.id, i.moneda, i.price, i.dorm, i.address, i.feats, i.desc, i.href]) : items;
}, {"op":"venta"}, filasArgenprop],
  "alq-argenprop": [async function argenpropNav({ op }) {
  const sleep = ms => new Promise(r => setTimeout(r, ms + Math.random() * 800));
  const base = `/casas/${op}/villa-la-angostura`, out = new Map();
  for (let n = 1; n <= 20; n++) {
    const r = await fetch(n === 1 ? base : `${base}?pagina-${n}`); if (!r.ok) break;
    const d = new DOMParser().parseFromString(await r.text(), "text/html");
    const items = [...d.querySelectorAll("a.card[idaviso]")].map(c => {
      const t = s => (c.querySelector(s)?.textContent || "").trim().replace(/\s+/g, " ");
      return { id: c.getAttribute("idaviso"), href: c.getAttribute("href"), moneda: c.getAttribute("idmoneda"), price: Number(c.getAttribute("montooperacion")),
        dorm: c.getAttribute("dormitorios"), address: t(".card__address"), feats: [...c.querySelectorAll(".card__main-features li")].map(l => l.textContent.trim().replace(/\s+/g, " ")).join("|"),
        desc: t(".card__title") + " " + t(".card__info") };
    });
    const before = out.size;
    for (const it of items) out.set(it.id, it);
    if (!items.length || out.size === before) break;
    await sleep(1200);
  }
  const items = [...out.values()];
  // alquiler: mismo formato de lista que usaba alquileres.mjs
  return op === "alquiler" ? items.map(i => [i.id, i.moneda, i.price, i.dorm, i.address, i.feats, i.desc, i.href]) : items;
}, {"op":"alquiler"}, null],
  "loc-patagonica": [async function plantillaListado() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const field = (t, l) => { const m = t.match(new RegExp(l + ":\\s*\\n?\\s*([\\d.,]+)")); return m ? parseFloat(m[1].replace(/\./g, "").replace(",", ".")) : null; };
  const out = [];
  for (let p = 1; p <= 25; p++) {
    const d = new DOMParser().parseFromString(await (await fetch(location.pathname + "?page=" + p)).text(), "text/html");
    const cards = [...d.querySelectorAll(".details")].filter(c => c.querySelector("h5 a"));
    let nuevas = 0;
    for (const c of cards) {
      const href = c.querySelector("h5 a").getAttribute("href"), id = href.match(/--(\d+)/)?.[1];
      if (!id || out.some(r => r[0] === id)) continue; nuevas++;
      const pr = c.querySelector("[data-price]"); // el precio de la tarjeta es el confiable
      const r = [id, pr ? +pr.dataset.price : null, pr?.dataset.currency, null, null, null, null, null, href.replace("/propiedad/", "").replace(/--\d+$/, "")];
      try {
        const hh = await (await fetch(href)).text();
        const g = hh.match(/"geo":\{"@type":"GeoCoordinates","latitude":(-?[\d.]+),"longitude":(-?[\d.]+)/);
        if (g) { r[6] = +g[1]; r[7] = +g[2]; }
        const dd = new DOMParser().parseFromString(hh, "text/html"); dd.querySelectorAll("script,style").forEach(s => s.remove());
        const t = dd.body.textContent.replace(/\s*\n\s*/g, "\n");
        r[3] = field(t, "Dormitorios"); r[4] = field(t, "Sup. Cubierta"); r[5] = field(t, "Sup. del Terreno");
      } catch (e) {}
      out.push(r); await sleep(600);
    }
    if (!nuevas) break; await sleep(900);
  }
  return out;
}, null, null],
  "loc-coldwell": [async function plantillaListado() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const field = (t, l) => { const m = t.match(new RegExp(l + ":\\s*\\n?\\s*([\\d.,]+)")); return m ? parseFloat(m[1].replace(/\./g, "").replace(",", ".")) : null; };
  const out = [];
  for (let p = 1; p <= 25; p++) {
    const d = new DOMParser().parseFromString(await (await fetch(location.pathname + "?page=" + p)).text(), "text/html");
    const cards = [...d.querySelectorAll(".details")].filter(c => c.querySelector("h5 a"));
    let nuevas = 0;
    for (const c of cards) {
      const href = c.querySelector("h5 a").getAttribute("href"), id = href.match(/--(\d+)/)?.[1];
      if (!id || out.some(r => r[0] === id)) continue; nuevas++;
      const pr = c.querySelector("[data-price]"); // el precio de la tarjeta es el confiable
      const r = [id, pr ? +pr.dataset.price : null, pr?.dataset.currency, null, null, null, null, null, href.replace("/propiedad/", "").replace(/--\d+$/, "")];
      try {
        const hh = await (await fetch(href)).text();
        const g = hh.match(/"geo":\{"@type":"GeoCoordinates","latitude":(-?[\d.]+),"longitude":(-?[\d.]+)/);
        if (g) { r[6] = +g[1]; r[7] = +g[2]; }
        const dd = new DOMParser().parseFromString(hh, "text/html"); dd.querySelectorAll("script,style").forEach(s => s.remove());
        const t = dd.body.textContent.replace(/\s*\n\s*/g, "\n");
        r[3] = field(t, "Dormitorios"); r[4] = field(t, "Sup. Cubierta"); r[5] = field(t, "Sup. del Terreno");
      } catch (e) {}
      out.push(r); await sleep(600);
    }
    if (!nuevas) break; await sleep(900);
  }
  return out;
}, null, null],
  "loc-camposhaedo": [async function camposHaedo() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const num = (t, l) => { const x = t.match(new RegExp(l + "\\n([\\d.,]+)")); return x ? parseFloat(x[1].replace(/\./g, "").replace(",", ".")) : null; };
  const out = [];
  for (let p = 1; p <= 8; p++) {
    const r0 = await fetch("/propiedades/" + (p > 1 ? "page/" + p + "/" : "") + "?filter_tipo%5B0%5D=casa"); if (!r0.ok) break;
    const cs = [...new DOMParser().parseFromString(await r0.text(), "text/html").querySelectorAll("article.propiedad-card")]; if (!cs.length) break;
    for (const c of cs) {
      const r = [c.id.replace("post-", ""), c.dataset.price, c.className.match(/operacion-(\w+)/)?.[1], null, null, null, null, null, c.dataset.url.replace(/^.*\/propiedades\//, "").replace(/\/$/, ""), c.dataset.title];
      try {
        const h = await (await fetch(c.dataset.url)).text();
        const g = h.match(/q=(-40\.\d+),(-71\.\d+)/); if (g) { r[6] = +g[1]; r[7] = +g[2]; }
        const dd = new DOMParser().parseFromString(h, "text/html"); dd.querySelectorAll("script,style").forEach(s => s.remove());
        const t = dd.body.textContent.replace(/\s*\n\s*/g, "\n");
        r[3] = num(t, "Dormitorios"); r[4] = num(t, "Superficie construida") || num(t, "Superficie cubierta"); r[5] = num(t, "Superficie del terreno");
      } catch (e) {}
      out.push(r); await sleep(600);
    }
    await sleep(800);
  }
  return out;
}, null, null],
  "loc-fanelli": [async function fanelli() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const j = await (await fetch("/wp-json/wp/v2/propiedad?per_page=100&_fields=id,link,title,class_list")).json();
  const out = [];
  for (const p of j.filter(p => p.class_list.includes("property-type-casas") && p.class_list.includes("property-status-venta"))) {
    const r = [String(p.id), null, null, null, null, null, null, null, p.link.replace(/^.*\/propiedad\//, "").replace(/\/$/, ""), null, p.class_list.filter(x => x.startsWith("property-city-")).join(",")];
    try {
      const h = await (await fetch(p.link)).text();
      const g = h.match(/(-40\.\d{4,})["',\s]+(-71\.\d{4,})/); if (g) { r[6] = +g[1]; r[7] = +g[2]; }
      const dd = new DOMParser().parseFromString(h, "text/html"); dd.querySelectorAll("script,style").forEach(s => s.remove());
      const t = dd.body.textContent.replace(/\s*\n\s*/g, "\n");
      const m = t.match(/\n(Venta|Alquiler)\n(USD|\$|U\$S)\s*([\d.,]+)/); if (m) { r[2] = m[2]; r[1] = +m[3].replace(/[.,]/g, ""); }
      const n = l => { const x = t.match(new RegExp("\\n" + l + "\\n([\\d.,]+)")); return x ? +x[1].replace(/[.,](?=\d{3}\b)/g, "").replace(",", ".") : null; };
      r[3] = n("Habitaciones"); r[4] = n("Área"); r[5] = n("Tamaño del Lote"); r[9] = (t.match(/\nUbicación:\n([^\n]+)/) || [])[1] || null;
    } catch (e) {}
    out.push(r); await sleep(600);
  }
  return out;
}, null, null],
  "loc-vilaterra": [async function vilaterra() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const L = new Set();
  for (let p = 1; p <= 10; p++) {
    const r0 = await fetch("/lista-de-propiedades/" + (p > 1 ? "page/" + p + "/" : "")); if (!r0.ok) break;
    const n0 = L.size; for (const m of (await r0.text()).matchAll(/https:\/\/vilaterra\.com\.ar\/properties\/[^\/"]+\//g)) L.add(m[0]);
    if (L.size === n0) break; await sleep(700);
  }
  const out = [];
  for (const u of L) {
    try {
      const d = new DOMParser().parseFromString(await (await fetch(u)).text(), "text/html"); d.querySelectorAll("script,style").forEach(s => s.remove());
      const t = d.body.textContent.replace(/\s*\n\s*/g, "\n");
      const pm = t.match(/\n\$([\d,]+)\s+(Venta|Alquiler)\n([^\n]+)\n/);
      if (!pm || pm[2] !== "Venta" || !/Casa/i.test(pm[3])) { await sleep(400); continue; }
      const cub = t.match(/([\d.,]+)\s*m(?:2|²|ts2)?\s*(?:cubiertos|cub)/i);
      out.push([(t.match(/Propiedad ID:\s*(\d+)/) || [])[1], +pm[1].replace(/,/g, ""), +((t.match(/(\d+)\s*Bedrooms?/) || [])[1] || 0) || null,
        cub ? +cub[1].replace(/[.,]/g, "") : null, +((t.match(/\n([\d.,]+)\s*mts2/) || [])[1] || "").replace(/[.,]/g, "") || null,
        null, null, u.replace(/^.*\/properties\//, "").replace(/\/$/, ""), (t.match(/Propiedad ID:\s*\d+\n([^\n]+)/) || [])[1] || ""]);
    } catch (e) {}
    await sleep(600);
  }
  return out;
}, null, null],
  "loc-rimos": [async function rimos() {
  await new Promise(r => setTimeout(r, 2500)); // la lista se arma con JavaScript
  const seen = new Set(), rows = [];
  for (const a of document.querySelectorAll('a[href*="/propiedad/"]')) {
    const id = a.href.match(/propiedad\/(\d+)/)?.[1]; if (!id || seen.has(id)) continue;
    let c = a; for (let i = 0; i < 5 && c && !/USD|Consultar/.test(c.innerText); i++) c = c.parentElement;
    seen.add(id); rows.push([id, (c ? c.innerText : a.innerText).split("\n").map(s => s.trim()).filter(Boolean).join(" | ")]);
  }
  return rows.filter(r => /\| (CASA|CABAÑA|DUPLEX|PH) \|/.test(r[1]));
}, null, null],
  "loc-ampropiedades": [async function amPropiedades() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const out = [];
  for (let p = 1; p <= 20; p++) {
    const r0 = await fetch("/e/casas/" + (p > 1 ? "page/" + p + "/" : "")); if (!r0.ok) break;
    const d = new DOMParser().parseFromString(await r0.text(), "text/html");
    const us = [...new Set([...d.querySelectorAll('a[href*="/propiedades/"]')].map(a => a.href))].filter(u => !/\/propiedades\/$/.test(u));
    let nuevas = 0;
    for (const u of us) {
      if (out.some(r => r[0] === u)) continue; nuevas++;
      let c = d.querySelector(`a[href="${u}"]`); for (let i = 0; i < 6 && c && !/Valor/.test(c.textContent); i++) c = c.parentElement;
      out.push([u, (c ? c.textContent : "").replace(/\s+/g, " ").trim().slice(0, 300)]);
    }
    if (!nuevas) break; await sleep(800);
  }
  return out.map(([u, t]) => [u.replace(/^.*\/propiedades\//, "").replace(/\/$/, ""), t.replace(/^CASAS\s*/, "").replace(/Solo a través de Ariel Martin Propiedades/g, "")]);
}, null, null],
  "alq-patagonica": [async function plantillaAlquiler() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const field = (t, l) => { const m = t.match(new RegExp(l + ":\\s*\\n?\\s*([\\d.,]+)")); return m ? parseFloat(m[1].replace(/\./g, "").replace(",", ".")) : null; };
  const out = [], seen = new Set();
  for (let p = 1; p <= 25; p++) {
    const d = new DOMParser().parseFromString(await (await fetch(location.pathname + "?page=" + p)).text(), "text/html");
    let nuevas = 0;
    for (const c of [...d.querySelectorAll(".details")].filter(c => c.querySelector("h5 a"))) {
      const href = c.querySelector("h5 a").getAttribute("href"), id = href.match(/--(\d+)/)?.[1];
      if (!id || seen.has(id)) continue; seen.add(id); nuevas++;
      const txt = c.innerText, pr = c.querySelector("[data-price]");
      if (!/alquil|renta/i.test(txt + href) && pr?.dataset.currency !== "2") continue;
      const r = [id, pr ? +pr.dataset.price : null, pr?.dataset.currency || "", null, null, null, null, null, href.replace("/propiedad/", "").replace(/--\d+$/, ""), txt.replace(/\s+/g, " ").trim().slice(0, 200)];
      try {
        const hh = await (await fetch(href)).text();
        const g = hh.match(/"geo":\{"@type":"GeoCoordinates","latitude":(-?[\d.]+),"longitude":(-?[\d.]+)/);
        if (g) { r[6] = +g[1]; r[7] = +g[2]; }
        const dd = new DOMParser().parseFromString(hh, "text/html"); dd.querySelectorAll("script,style").forEach(s => s.remove());
        const t = dd.body.textContent.replace(/\s*\n\s*/g, "\n");
        r[3] = field(t, "Dormitorios"); r[4] = field(t, "Sup. Cubierta"); r[5] = field(t, "Sup. del Terreno");
      } catch (e) {}
      out.push(r); await sleep(500);
    }
    if (!nuevas) break; await sleep(700);
  }
  return out;
}, null, null],
  "alq-coldwell": [async function plantillaAlquiler() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const field = (t, l) => { const m = t.match(new RegExp(l + ":\\s*\\n?\\s*([\\d.,]+)")); return m ? parseFloat(m[1].replace(/\./g, "").replace(",", ".")) : null; };
  const out = [], seen = new Set();
  for (let p = 1; p <= 25; p++) {
    const d = new DOMParser().parseFromString(await (await fetch(location.pathname + "?page=" + p)).text(), "text/html");
    let nuevas = 0;
    for (const c of [...d.querySelectorAll(".details")].filter(c => c.querySelector("h5 a"))) {
      const href = c.querySelector("h5 a").getAttribute("href"), id = href.match(/--(\d+)/)?.[1];
      if (!id || seen.has(id)) continue; seen.add(id); nuevas++;
      const txt = c.innerText, pr = c.querySelector("[data-price]");
      if (!/alquil|renta/i.test(txt + href) && pr?.dataset.currency !== "2") continue;
      const r = [id, pr ? +pr.dataset.price : null, pr?.dataset.currency || "", null, null, null, null, null, href.replace("/propiedad/", "").replace(/--\d+$/, ""), txt.replace(/\s+/g, " ").trim().slice(0, 200)];
      try {
        const hh = await (await fetch(href)).text();
        const g = hh.match(/"geo":\{"@type":"GeoCoordinates","latitude":(-?[\d.]+),"longitude":(-?[\d.]+)/);
        if (g) { r[6] = +g[1]; r[7] = +g[2]; }
        const dd = new DOMParser().parseFromString(hh, "text/html"); dd.querySelectorAll("script,style").forEach(s => s.remove());
        const t = dd.body.textContent.replace(/\s*\n\s*/g, "\n");
        r[3] = field(t, "Dormitorios"); r[4] = field(t, "Sup. Cubierta"); r[5] = field(t, "Sup. del Terreno");
      } catch (e) {}
      out.push(r); await sleep(500);
    }
    if (!nuevas) break; await sleep(700);
  }
  return out;
}, null, null],
  "alq-ampropiedades": [async function amAlquiler() {
  const out = [];
  for (let p = 1; p <= 20; p++) {
    const r0 = await fetch("/e/casas/" + (p > 1 ? "page/" + p + "/" : "")); if (!r0.ok) break;
    const d = new DOMParser().parseFromString(await r0.text(), "text/html");
    const us = [...new Set([...d.querySelectorAll('a[href*="/propiedades/"]')].map(a => a.href))].filter(u => /alquil/i.test(u));
    for (const u of us) {
      if (out.some(r => r[0] === u)) continue;
      const dd = new DOMParser().parseFromString(await (await fetch(u)).text(), "text/html"); dd.querySelectorAll("script,style").forEach(s => s.remove());
      out.push([u.replace(/^.*\/propiedades\//, "").replace(/\/$/, ""), dd.body.textContent.replace(/\s+/g, " ").trim().slice(0, 1500)]);
    }
    if (!d.querySelector('a[href*="/page/' + (p + 1) + '/"]')) break;
  }
  return out;
}, null, null],
  "dolar": [async function dolarNav() {
  const j = await (await fetch("https://dolarapi.com/v1/dolares/oficial")).json();
  return { oficial: j.venta, fuente: "dolarapi.com (oficial, venta)", fecha: j.fechaActualizacion };
}, null, null],
  "not-da": [async function diarioAndino({ claves, desde }) {
  const plain = s => " " + String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, " ") + " ";
  const dec = s => { let x = String(s || ""); for (let i = 0; i < 2; i++) { const ta = document.createElement("textarea"); ta.innerHTML = x; x = ta.value; } return x; };
  const parse = h => [...new DOMParser().parseFromString(h || "", "text/html").querySelectorAll("article")].map(a => { const l = a.querySelector('a[href*="/noticias/"]'); return l ? { u: l.getAttribute("href"), t: (a.querySelector("h2")?.textContent || l.getAttribute("aria-label") || "").trim() } : null; }).filter(Boolean);
  const fecha = u => u.split("/").slice(2, 5).join("-");
  const lista = new Map();
  // 1) Policiales completas del período (paginado del sitio)
  for (const x of parse(await (await fetch("/policiales/")).text())) lista.set(x.u, x);
  for (let q = 1; q < 20; q++) {
    const j = await (await fetch("/api/noticias/resultados?" + new URLSearchParams({ qpage: q, role: "categorias", qs: "policiales" }))).json();
    const xs = parse(j.html); if (!xs.length) break;
    for (const x of xs) lista.set(x.u, x);
    if (fecha(xs.at(-1).u) < desde) break;
  }
  // 2) Buscador del sitio, una búsqueda por nombre de barrio
  for (const k of claves) for (const x of parse(await (await fetch("/buscador/?s=" + encodeURIComponent(k))).text())) if (!lista.has(x.u)) lista.set(x.u, x);
  // 3) Cuerpo de cada nota
  const items = [...lista.values()].filter(x => fecha(x.u) >= desde), out = []; let i = 0;
  const worker = async () => {
    while (i < items.length) {
      const x = items[i++];
      try {
        const d = new DOMParser().parseFromString(await (await fetch(x.u)).text(), "text/html");
        let ld = null;
        for (const s of d.querySelectorAll('script[type="application/ld+json"]')) { try { const j = JSON.parse(s.textContent); const a = [j].flat().concat(j["@graph"] || []).find(o => o && /Article/.test(o["@type"])); if (a) { ld = a; break; } } catch (e) {} }
        const t = dec(ld?.headline || d.querySelector("h1")?.textContent || x.t).trim();
        const lead = dec(ld?.articleBody || [...d.querySelectorAll("article p")].map(p => p.textContent).join(" ")).replace(/\s+/g, " ").trim().slice(0, 600);
        const s = plain(t + " " + lead);
        if (claves.some(k => s.includes(" " + k + " "))) out.push({ id: x.u.split("/").pop().split("-")[0], d: fecha(x.u), u: location.origin + x.u, t, lead });
      } catch (e) {}
    }
  };
  await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
  return out;
}, {"claves":["lomas del correntoso","lomas de correntoso","villa correntoso","barrio norte","barrio el once","barrio once","tres cerros","3 cerros","peumayen","epulafquen","epulaufquen","las balsas","las piedritas","los volcanes","barrio el cruce","barrio cruce","las margaritas","el mallin","barrio mallin","puerto manzano","altos de manzano","peninsula manzano","rio bonito","manzano chico","cumelen","faldeo del bayo","barrio belvedere","cuyen co","barrio siete lagos","barrio 7 lagos","macrolote","cahuin hue","bandurrias","barrio la cabana","76 viviendas","puertos de la villa","barrio la villa","barrio el puerto","bahia brava","barrio arauco","del cipres","maikana","loma guacha","antilhue","muelle de piedra","microcentro","zona centrica","avenida arrayanes","av arrayanes","casco centrico"],"meses":12}, notas],
  "not-lad": [async function laAngosturaDigital({ claves, desde }) {
  const plain = s => " " + String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]+/g, " ") + " ";
  const txt = h => { const d = document.createElement("div"); d.innerHTML = String(h || "").replace(/<(script|style)[\s\S]*?<\/\1>/g, ""); return d.textContent.replace(/\s+/g, " ").trim(); };
  const fuera = new Set([5, 29, 4, 67, 30, 21, 17]); // regionales, paso, deportes, agenda, mascotas, cartas, gastronomía
  const out = [];
  const leer = j => { for (const x of j) {
    if (x.categories.every(c => fuera.has(c))) continue;
    const t = txt(x.title.rendered), lead = txt(x.content.rendered).slice(0, 600), s = plain(t + " " + lead);
    if (claves.some(k => s.includes(" " + k + " "))) out.push({ id: String(x.id), d: x.date.slice(0, 10), u: x.link, t, lead });
  } };
  // cada página de 100 notas con contenido tarda ~25 s: se piden de a 4 en paralelo
  const pagina = p => fetch(`/wp-json/wp/v2/posts?per_page=100&page=${p}&after=${desde}T00:00:00&_fields=id,date,link,title,content,categories`);
  const r1 = await pagina(1); if (!r1.ok) return out;
  const total = Math.min(80, +r1.headers.get("x-wp-totalpages") || 1); leer(await r1.json());
  let sig = 2;
  const worker = async () => { while (sig <= total) { const p = sig++; const r = await pagina(p); if (r.ok) leer(await r.json()); } };
  await Promise.all([1, 2, 3, 4].map(worker));
  return out;
}, {"claves":["lomas del correntoso","lomas de correntoso","villa correntoso","barrio norte","barrio el once","barrio once","tres cerros","3 cerros","peumayen","epulafquen","epulaufquen","las balsas","las piedritas","los volcanes","barrio el cruce","barrio cruce","las margaritas","el mallin","barrio mallin","puerto manzano","altos de manzano","peninsula manzano","rio bonito","manzano chico","cumelen","faldeo del bayo","barrio belvedere","cuyen co","barrio siete lagos","barrio 7 lagos","macrolote","cahuin hue","bandurrias","barrio la cabana","76 viviendas","puertos de la villa","barrio la villa","barrio el puerto","bahia brava","barrio arauco","del cipres","maikana","loma guacha","antilhue","muelle de piedra","microcentro","zona centrica","avenida arrayanes","av arrayanes","casco centrico"],"meses":12}, notas]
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
