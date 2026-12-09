// Arma data/snapshot-<fecha>.json con las filas leídas, arrastra las fuentes caídas y lo suma al índice data/snapshots.json.
// Lo usan scrape.mjs (Playwright) y navegador.mjs (navegador integrado de Claude).
import fs from "node:fs";
import path from "node:path";
import { sourcesMeta } from "./locales.mjs";
import { estimar } from "./publicacion.mjs";
import { arrastrar, anterior } from "./arrastre.mjs";

export function escribirSnapshot(outDir, date, rows) {
  // Fuentes caídas: se mantienen sus avisos del relevamiento anterior en vez de darlos de baja
  const conPub = rows.map(r => r[0] === "z" ? [...r, estimar(r[1]), 1] : [...r, null, null]);
  const fresh = conPub.length;
  const { rows: finales, arrastradas, log } = arrastrar(conPub, anterior(outDir, "snapshots.json", date));
  for (const l of log) console.error(`Fuente caída · ${l}`);
  const leidas = new Set(finales.filter(r => !(r[0] in arrastradas)).map(r => r[0]));
  if (!fresh || !leidas.size) throw new Error(`Relevamiento vacío (${fresh} avisos leídos): no se escribe el snapshot`);
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, `snapshot-${date}.json`);
  const snap = { date, fields: ["src", "id", "price", "barrio", "m2cub", "m2tot", "dorm", "slug", "pub", "pubEst"], rows: finales, sources: sourcesMeta() };
  if (Object.keys(arrastradas).length) snap.arrastradas = arrastradas;
  fs.writeFileSync(file, JSON.stringify(snap));
  // índice de relevamientos publicados que lee la app
  const idxFile = path.join(outDir, "snapshots.json");
  const idx = fs.existsSync(idxFile) ? JSON.parse(fs.readFileSync(idxFile, "utf8")) : { files: [] };
  if (!idx.files.includes(path.basename(file))) { idx.files.push(path.basename(file)); idx.files.sort(); }
  fs.writeFileSync(idxFile, JSON.stringify(idx));
  console.log(`Listo: ${finales.length} avisos (${fresh} leídos hoy${Object.keys(arrastradas).length ? ", arrastradas: " + Object.keys(arrastradas).join(", ") : ""}) → ${file}`);
  return { file, total: finales.length, fresh, arrastradas };
}
