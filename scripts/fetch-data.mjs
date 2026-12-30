// Holt Produkt- und Preisdaten und schreibt sie kompakt nach public/data/<markt>.json.
// Schlägt ein Abruf fehl, bleibt die bisherige Datei unverändert (inkl. altem Zeitstempel),
// damit die App den Datenstand ehrlich als "älter"/"veraltet" anzeigen kann.
//
// Aufruf: node scripts/fetch-data.mjs [billa] [penny] [hofer] [lidl] [mpreis] [dm] [bipa] [billaplusoffers] [sparoffers] [eurosparoffers] [intersparoffers]

import { mkdir, writeFile, readFile, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fetchHofer, fetchLidl } from "./catalog-data.mjs";
import { fetchBillaPlus, fetchSparFlyer } from "./flyer-data.mjs";
import { fetchMpreis, fetchDm, fetchBipa } from "./shop-data.mjs";

const OUT_DIR = path.resolve("public/data");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getBody(url, format = "json", attempts = 3) {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: format === "text" ? "text/html" : "application/json" }, signal: AbortSignal.timeout(25000) });
      if (!res.ok) {
        const retryAfter = res.headers.get("retry-after");
        const seconds = /^\d+$/.test(retryAfter ?? "") ? Number(retryAfter) : retryAfter ? (Date.parse(retryAfter) - Date.now()) / 1000 : 0;
        throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status, retryMs: Math.max(0, seconds * 1000) });
      }
      return await res[format]();
    } catch (e) {
      if (attempt === attempts || [400, 401, 403, 404].includes(e.status) || e.retryMs > 60000) throw Object.assign(new Error(`${url}: ${e.message}`), { status: e.status });
      await sleep(e.status === 429 ? Math.max(e.retryMs || 0, 15000 * attempt) : 2000 * attempt);
    }
  }
}

const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();

// ---------------------------------------------------------------------------
// Kompaktes Format pro Produkt (Array, um Dateigröße zu sparen):
// [id, name, brand, priceCents, normalPriceCents, quantity, unit, unitPriceCents, condition, cardHint, url]
//   unit: "g" | "ml" | "stk"; unitPriceCents: pro kg / l / Stück
//   Position 14 optional: true für lose Ware; Preis/Menge sind dann Referenzwerte für 1 kg.
//   normalPriceCents: Normalpreis, falls price eine Aktion ist, sonst 0
//   condition: Text, falls ein günstigerer Preis an eine Bedingung geknüpft ist (z. B. Mehrkauf), sonst ""
//   cardHint: Hinweis auf Kundenkarten-/App-Preis, sonst ""
// ---------------------------------------------------------------------------

function normUnit(rawUnit, qty) {
  const u = (rawUnit ?? "").toLowerCase().replace(".", "");
  if (["g", "gr", "gramm"].includes(u)) return { unit: "g", quantity: qty };
  if (["kg", "kilogramm"].includes(u)) return { unit: "g", quantity: qty * 1000 };
  if (["ml", "milliliter"].includes(u)) return { unit: "ml", quantity: qty };
  if (["cl"].includes(u)) return { unit: "ml", quantity: qty * 10 };
  if (["l", "liter"].includes(u)) return { unit: "ml", quantity: qty * 1000 };
  if (["stk", "stueck", "stück", "st"].includes(u)) return { unit: "stk", quantity: qty || 1 };
  return null;
}

const euro = (cents) => (cents / 100).toFixed(2).replace(".", ",") + " €";

// --- REWE-Shops (BILLA, PENNY) ---------------------------------------------
export function mapRewe(item, baseUrl) {
  if (item.weightPieceArticle || item.published === false) return null;
  const soldByWeight = item.weightArticle === true;
  const p = item.price;
  if (!p?.regular?.value) return null;
  const regular = p.regular;
  const standard = p.standard;
  const tags = regular.tags ?? [];
  const isConditional =
    !!regular.promotionType || tags.some((t) => /multi|plus\d|\dplus|jo|jö/i.test(t));
  if (isConditional && !standard?.value) return null;

  let price, normal = 0, condition = "";
  if (isConditional && standard?.value) {
    price = standard.value;
    condition = clean(`${regular.promotionText ?? "Mehrkauf:"} ${euro(regular.value)}`);
  } else {
    price = regular.value;
    if (standard?.value && standard.value > regular.value) normal = standard.value;
  }
  const cardHint = tags.some((t) => /jo|joe|jö/i.test(t)) ? "mit jö billiger" : "";
  if (soldByWeight) {
    const reference = isConditional ? standard : regular;
    if (p.baseUnitShort !== "kg" || ![1, "1"].includes(p.basePriceFactor) ||
        !Number.isInteger(reference?.perStandardizedQuantity) || reference.perStandardizedQuantity <= 0) return null;
    price = reference.perStandardizedQuantity;
    normal = Number.isInteger(standard?.perStandardizedQuantity) && standard.perStandardizedQuantity > price ? standard.perStandardizedQuantity : 0;
  }
  const pack = soldByWeight ? { unit: "g", quantity: 1000 } : normUnit(item.volumeLabelShort, parseFloat(item.amount));
  if (!pack || !Number.isFinite(pack.quantity) || pack.quantity <= 0) return null;
  const { unit, quantity } = pack;
  const unitPrice = unit === "stk" ? Math.round(price / quantity) : Math.round((price * 1000) / quantity);
  return [
    String(item.sku),
    clean(item.name),
    clean(item.brand?.name),
    price,
    normal,
    quantity,
    unit,
    unitPrice,
    condition,
    cardHint,
    item.slug ? `${baseUrl}/produkte/${item.slug}` : "",
    p.validityStart ?? "",
    p.validityEnd ?? "",
    clean((item.parentCategories ?? []).map((path) => path.map((c) => c.name).join(" > ")).join(" | ") || item.category),
    ...(soldByWeight ? [true] : []),
  ];
}

async function fetchRewe(baseUrl) {
  const out = [];
  const seen = new Set();
  let received = 0;
  for (let page = 0; page < 100; page++) {
    const data = await getBody(`${baseUrl}/api/product-discovery/products?page=${page}&pageSize=500`);
    const results = data.results ?? [];
    if (!Array.isArray(results) || !Number.isFinite(data.total)) throw new Error("Unerwartetes Datenformat");
    if (results.length === 0) {
      if (received < data.total) throw new Error("Unvollständiger Abruf");
      break;
    }
    for (const r of results) {
      if (seen.has(r.sku)) throw new Error("Doppelte Seite erhalten");
      seen.add(r.sku);
      received++;
      const m = mapRewe(r, baseUrl);
      if (m) out.push(m);
    }
    console.log(`  ${baseUrl}: ${received}/${data.total} Artikel geprüft`);
    if (received >= data.total) return out;
    if (page === 99) throw new Error("Seitenlimit erreicht");
    await sleep(600);
  }
  return out;
}

// ---------------------------------------------------------------------------
const STORES = {
  billa: {
    source: "BILLA Online-Shop (shop.billa.at)",
    fetch: () => fetchRewe("https://shop.billa.at"),
  },
  penny: {
    source: "PENNY Website (penny.at) – nur online gelistetes Teilsortiment",
    fetch: () => fetchRewe("https://www.penny.at"),
  },
  hofer: { source: "HOFER Website (hofer.at) – öffentlich gelistetes Teilsortiment mit eindeutiger Packungsgröße", fetch: () => fetchHofer((url) => getBody(url, "text")) },
  lidl: { source: "LIDL Website (lidl.at) – gelistete Filialangebote, nur einheitliche Regionalpreise und normale Einzelpreise", fetch: () => fetchLidl((url) => getBody(url, "text")) },
  mpreis: { source: "MPREIS Website – reguläre Standardpreise ohne Filialwahl; Teilsortiment aus öffentlichen Kategorieseiten", fetch: () => fetchMpreis((url) => getBody(url, "text")) },
  dm: { source: "dm Österreich – öffentlicher at-Katalog, Ernährung mit eindeutiger Packung und Einzelpreis; keine bestätigte Filialverfügbarkeit", fetch: () => fetchDm((url) => getBody(url)) },
  bipa: { source: "BIPA Österreich – reguläre Ernährungspreise aus öffentlichen Kategorieseiten; Teilsortiment ohne reine Online-/Aktions-/Kartenangebote", fetch: () => fetchBipa((url) => getBody(url, "text")) },
  billaplusoffers: { source: "BILLA PLUS – automatisch aus dem offiziellen Wiener Flugblatt; nur eindeutig lesbare Obst-/Gemüseangebote, Tagesprüfung, kein Vollsortiment", fetch: () => fetchBillaPlus((url) => getBody(url, "text"), (url) => getBody(url)) },
  sparoffers: { source: "SPAR – automatisch aus dem offiziellen Wiener Flugblatt; nur eindeutig lesbare Angebote, Tagesprüfung, kein Vollsortiment", fetch: () => fetchSparFlyer("spar", (url) => getBody(url, "text", 1)) },
  eurosparoffers: { source: "EUROSPAR – automatisch aus dem offiziellen Wiener Flugblatt; nur eindeutig lesbare Angebote, Tagesprüfung, kein Vollsortiment", fetch: () => fetchSparFlyer("eurospar", (url) => getBody(url, "text", 1)) },
  intersparoffers: { source: "INTERSPAR – automatisch aus dem offiziellen Wiener Flugblatt; nur eindeutig lesbare Angebote, Tagesprüfung, kein Vollsortiment", fetch: () => fetchSparFlyer("interspar", (url) => getBody(url, "text", 1)) },
};

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(STORES);
  let failures = 0;
  for (const key of wanted) {
    const store = STORES[key];
    if (!store) {
      console.warn(`Unbekannter Markt: ${key}`);
      continue;
    }
    const file = path.join(OUT_DIR, `${key}.json`);
    const t0 = Date.now();
    try {
      const items = await store.fetch();
      if (items.length === 0) throw new Error("keine Produkte erhalten");
      const payload = { store: key, source: store.source, fetchedAt: new Date().toISOString(), items };
      await writeFile(file + ".tmp", JSON.stringify(payload));
      await rename(file + ".tmp", file);
      console.log(`✓ ${key}: ${items.length} Produkte (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) {
      failures++;
      const old = existsSync(file) ? JSON.parse(await readFile(file, "utf8")).fetchedAt : "keine";
      console.error(`✗ ${key}: ${e.message} – bisherige Daten bleiben (Stand: ${old})`);
    }
  }
  if (failures === wanted.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) run();
