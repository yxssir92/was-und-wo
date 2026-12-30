// Quellenabgleich, kein Preisimport: Downloadzeit und letzte Preisänderung belegen keine Preisprüfung.
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const HEISSE_MARKETS = {
  billa: "AT", spar: "AT", hofer: "AT", lidl: "AT", penny: "AT",
  mpreis: "AT", unimarkt: "AT", dm: "AT", bipa: "AT", mueller: "AT",
  dmDe: "DE", reweDe: "DE", muellerDe: "DE", sparSi: "SI",
};
const SOURCE = "https://heisse-preise.io/data/latest-canonical.json";
const isoDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;

export function checkHeisseData(items, billa) {
  if (!Array.isArray(items) || !items.length || items.length > 1e6) throw new Error("Ungültiger Heiße-Preise-Export");
  const stores = Object.fromEntries(Object.entries(HEISSE_MARKETS).map(([key, country]) => [key,
    { country, products: 0, notMarkedUnavailable: 0, latestPriceChange: null }]));
  if (billa.store !== "billa" || !Array.isArray(billa.items) || !Number.isFinite(Date.parse(billa.fetchedAt))) throw new Error("BILLA-Vergleichsbestand fehlt");
  const known = new Map(billa.items.map((row) => [row[0], row]));
  const seen = new Set();
  const comparison = { directFetchedAt: billa.fetchedAt, samePack: 0, samePrice: 0, differentPrice: 0, conditionalSkipped: 0, examples: [] };
  for (const p of items) {
    if (!p || typeof p !== "object" || !Object.hasOwn(stores, p.store) ||
        !["string", "number"].includes(typeof p.id) || !String(p.id).trim() || typeof p.name !== "string" ||
        (p.unavailable !== undefined && typeof p.unavailable !== "boolean") ||
        !Array.isArray(p.priceHistory) || p.priceHistory.some((h) => !h || !isoDay(h.date))) throw new Error("Unerwartete Artikel- oder Marktstruktur");
    const identity = `${p.store}:${p.id}`;
    if (seen.has(identity)) throw new Error("Doppelter Artikel im Export");
    seen.add(identity);
    const s = stores[p.store]; s.products++;
    for (const h of p.priceHistory) if (!s.latestPriceChange || h.date > s.latestPriceChange) s.latestPriceChange = h.date;
    if (p.unavailable) continue;
    s.notMarkedUnavailable++;
    if (p.store !== "billa") continue;
    const r = known.get(String(p.id));
    if (!r) continue;
    if (r[8] || r[9]) { comparison.conditionalSkipped++; continue; }
    const factor = { g: 1, kg: 1000, ml: 1, l: 1000, stk: 1 }[p.unit];
    const unit = { kg: "g", l: "ml" }[p.unit] ?? p.unit;
    if (p.isWeighted || r[14] || !factor || typeof p.quantity !== "number" || !Number.isFinite(p.quantity) || p.quantity <= 0 ||
        typeof p.price !== "number" || !Number.isFinite(p.price) || p.price <= 0 ||
        r[6] !== unit || Math.abs(r[5] - p.quantity * factor) > .001) continue;
    comparison.samePack++;
    const price = Math.round(p.price * 100);
    if (price === r[3]) comparison.samePrice++;
    else {
      comparison.differentPrice++;
      if (comparison.examples.length < 5) comparison.examples.push({ id: String(p.id), name: p.name, exportCents: price, directCents: r[3] });
    }
  }
  return { source: SOURCE, note: "Nur Quellenprüfung. Preisänderungsdatum und Exportdatum sind keine bestätigten Beobachtungszeitpunkte. Keine Preise übernommen.", stores, comparison };
}

async function run() {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`Heiße Preise: HTTP ${response.status}`);
  const chunks = []; let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 300e6) throw new Error("Export überschreitet Größenlimit");
    chunks.push(chunk);
  }
  const items = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  const billa = JSON.parse(await readFile("public/data/billa.json", "utf8"));
  const report = { checkedAt: new Date().toISOString(), exportLastModified: response.headers.get("last-modified"), ...checkHeisseData(items, billa) };
  const file = "data-checks/heisse-preise.json";
  await mkdir("data-checks", { recursive: true });
  await writeFile(file + ".tmp", JSON.stringify(report, null, 2) + "\n");
  await rename(file + ".tmp", file);
  for (const [key, s] of Object.entries(report.stores)) console.log(`${key} (${s.country}): ${s.products} Artikel, ${s.notMarkedUnavailable} nicht als unverfügbar markiert; letzte Preisänderung ${s.latestPriceChange ?? "unbekannt"}`);
  console.log("BILLA-Abgleich (gleiche ID und Packung, ohne Gewichts-/Bedingungspreise):", report.comparison);
  console.log(`Quellenprüfung gespeichert: ${file}. Keine Preisdateien verändert.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) run().catch((e) => {
  console.error(`${e.message} – bestehende Quellenprüfung und Preise bleiben unverändert.`);
  process.exitCode = 1;
});
