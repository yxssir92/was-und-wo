// Holt Produkt- und Preisdaten und schreibt sie kompakt nach public/data/<markt>.json.
// Schlägt ein Abruf fehl, bleibt die bisherige Datei unverändert (inkl. altem Zeitstempel),
// damit die App den Datenstand ehrlich als "älter"/"veraltet" anzeigen kann.
//
// Aufruf: node scripts/fetch-data.mjs [Quellenschlüssel, z. B. sparcatalog billapluscatalog]

import { mkdir, writeFile, readFile, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fetchHofer, fetchLidl } from "./catalog-data.mjs";
import { fetchDm, fetchBipa } from "./shop-data.mjs";
import { fetchSparCatalog, SPAR_BRANCHES } from "./format-data.mjs";

const OUT_DIR = path.resolve("public/data");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rateLimits = new Map();

export async function getBody(url, format = "json", attempts = 3) {
  const origin = new URL(url).origin;
  const until = rateLimits.get(origin);
  if (until > Date.now()) throw new Error(`${origin}: Ratenbegrenzung, nächster Abruf frühestens ${new Date(until).toISOString()}`);
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await fetch(url, { headers: { Accept: format === "text" ? "text/html" : "application/json, */*" }, signal: AbortSignal.timeout(25000) });
      if (!res.ok) {
        const retryAfter = res.headers.get("retry-after");
        const seconds = /^\d+$/.test(retryAfter ?? "") ? Number(retryAfter) : retryAfter ? (Date.parse(retryAfter) - Date.now()) / 1000 : 0;
        if (res.status === 429) rateLimits.set(origin, Date.now() + Math.max(seconds * 1000 || 0, 15000 * attempt));
        throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status, retryMs: Math.max(0, seconds * 1000) });
      }
      const body = await res[format]();
      rateLimits.delete(origin);
      return body;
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

export function mapBillaPlus(item, now = new Date()) {
  const row = mapRewe(item, "https://shop.billa.at");
  if (!row || !Number.isSafeInteger(row[3]) || !Number.isSafeInteger(row[4])) return null;
  if (row.slice(11, 13).some((value) => value !== "" && (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value))) return null;
  const p = item.price, reference = row[8] ? p.standard : p.regular;
  const base = ["string", "number"].includes(typeof p.basePriceFactor) ? normUnit(p.baseUnitShort, Number(p.basePriceFactor)) : null;
  if (!base || !Number.isFinite(base.quantity) || base.quantity <= 0 || base.unit !== row[6] || !Number.isInteger(reference?.perStandardizedQuantity) || reference.perStandardizedQuantity <= 0 ||
      Math.abs(Math.round(row[3] * base.quantity / row[5]) - reference.perStandardizedQuantity) > 1) return null;
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(now);
  if ((row[11] && row[11] > day) || (row[12] && row[12] < day)) return null;
  row[12] = day;
  return row;
}

async function fetchRewe(baseUrl, storeId, getJson = getBody) {
  const out = [];
  const seen = new Set();
  let received = 0, expectedTotal;
  for (let page = 0; page < 100; page++) {
    const data = await getJson(`${baseUrl}/api/product-discovery/products?page=${page}&pageSize=500${storeId ? `&storeId=${encodeURIComponent(storeId)}` : ""}`);
    const results = data.results ?? [];
    if (!Array.isArray(results) || !Number.isFinite(data.total)) throw new Error("Unerwartetes Datenformat");
    if (page === 0) expectedTotal = data.total;
    if (storeId && (!Number.isInteger(data.total) || data.total < 1 || data.total !== expectedTotal || data.isTotalTruncated !== false || data.offset !== page * 500 || data.count !== results.length)) throw new Error("Unvollständiger Abholmarkt-Katalog");
    if (results.length === 0) {
      if (received < data.total) throw new Error("Unvollständiger Abruf");
      break;
    }
    for (const r of results) {
      if (seen.has(r.sku)) throw new Error("Doppelte Seite erhalten");
      seen.add(r.sku);
      received++;
      const m = storeId ? mapBillaPlus(r) : mapRewe(r, baseUrl);
      if (m) out.push(m);
    }
    console.log(`  ${baseUrl}: ${received}/${data.total} Artikel geprüft`);
    if (received >= data.total) return out;
    if (page === 99) throw new Error("Seitenlimit erreicht");
    await sleep(600);
  }
  return out;
}

export async function fetchBillaPlusCatalog(getJson = getBody) {
  const stores = await getJson("https://shop.billa.at/api/stores");
  const matches = Array.isArray(stores) ? stores.filter((s) => s.storeId === "00-1400") : [];
  const s = matches[0];
  if (matches.length !== 1 || s.subBrand !== "Billa Plus" || s.country !== "AT" || s.city !== "Wien" || s.zip !== "1140" ||
      s.street !== "Huetteldorfer Strasse 112" || !s.features?.includes("PickupAvailable")) throw new Error("BILLA PLUS: Referenz-Abholmarkt nicht bestätigt");
  return fetchRewe("https://shop.billa.at", s.storeId, getJson);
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
  hofer: { source: "HOFER Website (hofer.at) – vollständig paginierte öffentliche Produktübersicht, eindeutige Packungsgrößen; Preise nur am Abrufstag freigegeben", fetch: () => fetchHofer((url) => getBody(url, "text")) },
  lidl: { source: "LIDL Website (lidl.at) – paginierte öffentliche AT-Suche (Lebensmittel, Obst/Gemüse & Haushalt), nur einheitliche Regionalpreise und normale Einzelpreise; gültige Preise nur am Abrufstag freigegeben", fetch: () => fetchLidl((url) => getBody(url)) },
  dm: { source: "dm Österreich – öffentlicher at-Katalog (Ernährung & Baby/Kind) mit eindeutiger Packung und Einzelpreis; keine bestätigte Filialverfügbarkeit", fetch: () => fetchDm((url) => getBody(url)) },
  bipa: { source: "BIPA Österreich – reguläre Preise (Ernährung, Haushalt, Baby & Tier) aus öffentlichen Kategorieseiten; Teilsortiment ohne reine Online-/Aktions-/Kartenangebote", fetch: () => fetchBipa((url) => getBody(url, "text")) },
  billapluscatalog: { source: "BILLA Online-Shop mit BILLA-PLUS-Abholmarkt 00-1400 – Referenz Hütteldorfer Straße 112, 1140 Wien; geprüfte Packungs-/Kilopreise nur am Abrufstag für den Vergleich freigegeben; keine Zusage für Regal-, Liefer- oder andere Filialpreise", fetch: () => fetchBillaPlusCatalog() },
  ...Object.fromEntries(Object.entries(SPAR_BRANCHES).map(([format, branch]) => [`${format}catalog`, {
    source: `${format.toUpperCase()} Produktwelt – lokaler Tagesabruf, Referenzfiliale ${branch.post} Wien, ${branch.address} (Markt ${branch.id}); geprüfte Alltagskategorien, reguläre Packungspreise nur am Quelltag gültig; kein Vollsortiment und keine Zusage für andere Filialen`,
    fetch: () => fetchSparCatalog(format, async (url) => { await sleep(5000); return getBody(url); }),
  }])),
};

export function summarizeValidRanges(items) {
  const seen = new Set();
  const out = [];
  for (const r of items) {
    const from = typeof r[11] === "string" ? r[11] : "";
    const until = typeof r[12] === "string" ? r[12] : "";
    const key = `${from}|${until}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push([from, until]);
    }
  }
  return out.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
}

export async function updateIndex(outDir = OUT_DIR, attempts = {}) {
  const indexPath = path.join(outDir, "index.json");
  let prev = { stores: {} };
  if (existsSync(indexPath)) {
    try { prev = JSON.parse(await readFile(indexPath, "utf8")); } catch { /* neu aufbauen */ }
  }
  const stores = {};
  for (const key of Object.keys(STORES)) {
    const file = path.join(outDir, `${key}.json`);
    if (!existsSync(file)) continue;
    try {
      const data = JSON.parse(await readFile(file, "utf8"));
      const old = prev.stores?.[key];
      const attempt = attempts[key];
      const count = Array.isArray(data.items) ? data.items.length : 0;
      const changed = old && old.fetchedAt !== data.fetchedAt;
      stores[key] = {
        store: key,
        source: data.source ?? STORES[key].source,
        fetchedAt: data.fetchedAt,
        count,
        previousCount: changed ? old.count : (old?.previousCount ?? count),
        validRanges: summarizeValidRanges(data.items ?? []),
        lastAttemptAt: attempt?.at ?? old?.lastAttemptAt ?? data.fetchedAt,
        lastError: attempt ? (attempt.error ?? "") : (old?.lastError ?? ""),
      };
    } catch { /* fehlerhafte Datei ignorieren */ }
  }
  const payload = { generatedAt: new Date().toISOString(), stores };
  await writeFile(indexPath + ".tmp", JSON.stringify(payload));
  await rename(indexPath + ".tmp", indexPath);
  return payload;
}

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--index-only") {
    const idx = await updateIndex(OUT_DIR);
    console.log(`✓ index.json aktualisiert (${Object.keys(idx.stores).length} Quellen)`);
    return;
  }
  const wanted = args.length ? args : Object.keys(STORES);
  let failures = 0;
  const attempts = {};
  for (const key of wanted) {
    const store = STORES[key];
    if (!store) {
      console.warn(`Unbekannter Markt: ${key}`);
      continue;
    }
    const file = path.join(OUT_DIR, `${key}.json`);
    const t0 = Date.now();
    const at = new Date().toISOString();
    try {
      const items = await store.fetch();
      if (items.length === 0) throw new Error("keine Produkte erhalten");
      const payload = { store: key, source: store.source, fetchedAt: new Date().toISOString(), items };
      await writeFile(file + ".tmp", JSON.stringify(payload));
      await rename(file + ".tmp", file);
      attempts[key] = { at, error: "" };
      console.log(`✓ ${key}: ${items.length} Produkte (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) {
      failures++;
      attempts[key] = { at, error: String(e.message ?? e).slice(0, 240) };
      const old = existsSync(file) ? JSON.parse(await readFile(file, "utf8")).fetchedAt : "keine";
      console.error(`✗ ${key}: ${e.message} – bisherige Daten bleiben (Stand: ${old})`);
    }
  }
  await updateIndex(OUT_DIR, attempts);
  if (failures === wanted.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) run();
