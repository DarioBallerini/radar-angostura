// Zonaprop y Argenprop: extractores que corren dentro de la página del portal (fetch + DOMParser, sin navegar)
// y conversión de lo que devuelven a filas del relevamiento [src,id,price,barrio,m2cub,m2tot,dorm,slug].
// Los usa el relevamiento con el navegador integrado de Claude (navegador.mjs); Playwright queda bloqueado en los dos portales.

export const ALIAS = {
  "villa la angostura": "", "puerto": "Puerto Manzano", "faldeo manzano": "Puerto Manzano",
  "lomas de correntoso": "Lomas del Correntoso", "epulaufquen": "Epulafquen", "peumayen": "Peumayén",
  "altos de cumelen": "Cumelén", "cumelen": "Cumelén", "el mallin": "El Mallín", "rincon del totoral": "Rincón del Totoral",
  "faldeo del bayo": "Faldeo del Bayo", "la villa": "La Villa (Puerto)", "barrio norte": "Barrio Norte",
};
// Si el portal no trae barrio, se busca en la descripción.
export const KEYWORDS = [
  ["puerto manzano", "Puerto Manzano"], ["las balsas", "Las Balsas"], ["piedritas", "Las Piedritas"],
  ["barrio norte", "Barrio Norte"], ["peumay", "Peumayén"], ["tres cerros", "Tres Cerros"], ["3 cerros", "Tres Cerros"],
  ["epulaf", "Epulafquen"], ["epulauf", "Epulafquen"], ["lomas del correntoso", "Lomas del Correntoso"],
  ["villa correntoso", "Villa Correntoso"], ["correntoso", "Villa Correntoso"], ["cumel", "Cumelén"],
  ["faldeo del bayo", "Faldeo del Bayo"], ["el mallin", "El Mallín"], ["el once", "El Once"], ["barrio once", "El Once"],
  ["los volcanes", "Los Volcanes"], ["totoral", "Rincón del Totoral"], ["el cruce", "El Cruce"],
];
export const plain = s => (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export function barrioDe(raw, desc) {
  const k = plain(raw);
  let b = k in ALIAS ? ALIAS[k] : (raw || "").trim();
  if (b && !/neuquen/.test(plain(b))) return b;
  const d = plain(desc);
  for (const [kw, name] of KEYWORDS) if (d.includes(kw)) return name;
  return "Sin barrio";
}
export const num = s => { const m = String(s || "").match(/(\d[\d.]*)/); return m ? Number(m[1].replace(/\./g, "")) : null; };

/* ---------- Conversión a filas ---------- */

export function filasArgenprop(items) {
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

export function filasZonaprop(items) {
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

/* ---------- Extractores: corren dentro de la página del portal ---------- */
// Cada uno es autocontenido (se serializa con toString), así que repite sus ayudas.

// Argenprop, venta o alquiler. Devuelve las tarjetas tal cual; la conversión se hace afuera.
export async function argenpropNav({ op }) {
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
}

// Zonaprop, venta o alquiler. Corta en la página 9 de cada listado (la 10 da 403), por eso en venta combina
// el listado general con los ordenados por precio. En venta además lee la antigüedad de unos avisos para calibrar
// la fecha de publicación estimada (publicacion.mjs).
export async function zonapropNav({ op }) {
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
}
