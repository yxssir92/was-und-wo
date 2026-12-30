import { words } from "./text";
import type { Product, StoreData, StoreIndex, StoreIndexEntry } from "./types";

export function parseStoreFile(raw: unknown): StoreData {
  if (!raw || typeof raw !== "object") throw new Error("Ungültige Preisdaten");
  const file = raw as Record<string, unknown>;
  if (typeof file.store !== "string" || typeof file.source !== "string" ||
      typeof file.fetchedAt !== "string" || !Number.isFinite(Date.parse(file.fetchedAt)) || !Array.isArray(file.items)) {
    throw new Error("Ungültiger Datenbestand");
  }
  const products: Product[] = [];
  const date = (value: unknown) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined;
  for (const r of file.items) {
    if (!Array.isArray(r) || typeof r[0] !== "string" || typeof r[1] !== "string" || !r[1].trim() ||
        typeof r[2] !== "string" || ![3, 4, 5, 7].every((i) => typeof r[i] === "number" && Number.isFinite(r[i])) ||
        r[3] <= 0 || !Number.isInteger(r[3]) || r[4] < 0 || r[5] <= 0 || r[7] <= 0 || !["g", "ml", "stk"].includes(r[6]) ||
        ![8, 9, 10].every((i) => typeof r[i] === "string") ||
        (r[11] && !date(r[11])) || (r[12] && !date(r[12])) ||
        (r[14] !== undefined && typeof r[14] !== "boolean") ||
        (r[14] === true && (r[5] !== 1000 || r[6] !== "g" || r[3] !== r[7]))) continue;
    const url = /^https:\/\//.test(r[10]) ? r[10] : "";
    products.push({ id: r[0], name: r[1], brand: r[2], price: r[3], normalPrice: r[4], quantity: r[5],
      unit: r[6], unitPrice: r[7], soldByWeight: r[14] === true, condition: r[8], cardHint: r[9], url,
      validFrom: date(r[11]), validUntil: date(r[12]), category: typeof r[13] === "string" ? r[13] : "", words: words(`${r[2]} ${r[1]}`) });
  }
  if (!products.length) throw new Error("Keine gültigen Produkte");
  return { key: file.store, source: file.source, fetchedAt: new Date(file.fetchedAt), products };
}

export function parseStoreIndex(raw: unknown): StoreIndex {
  if (!raw || typeof raw !== "object") throw new Error("Ungültiger Datenindex");
  const file = raw as Record<string, unknown>;
  if (typeof file.generatedAt !== "string" || !Number.isFinite(Date.parse(file.generatedAt)) || !file.stores || typeof file.stores !== "object") {
    throw new Error("Ungültiger Datenindex");
  }
  const stores = new Map<string, StoreIndexEntry>();
  for (const [key, value] of Object.entries(file.stores as Record<string, unknown>)) {
    if (!value || typeof value !== "object") continue;
    const e = value as Record<string, unknown>;
    if (typeof e.store !== "string" || typeof e.source !== "string" || typeof e.fetchedAt !== "string" ||
        !Number.isFinite(Date.parse(e.fetchedAt)) || typeof e.count !== "number" || !Number.isInteger(e.count) || e.count < 0) continue;
    const validRanges: [string, string][] = Array.isArray(e.validRanges)
      ? e.validRanges.filter((r): r is [string, string] => Array.isArray(r) && typeof r[0] === "string" && typeof r[1] === "string")
      : [["", ""]];
    stores.set(key, {
      store: e.store,
      source: e.source,
      fetchedAt: new Date(e.fetchedAt),
      count: e.count,
      previousCount: typeof e.previousCount === "number" && Number.isInteger(e.previousCount) ? e.previousCount : undefined,
      validRanges,
      lastAttemptAt: typeof e.lastAttemptAt === "string" && Number.isFinite(Date.parse(e.lastAttemptAt)) ? new Date(e.lastAttemptAt) : undefined,
      lastError: typeof e.lastError === "string" ? e.lastError : "",
    });
  }
  return { generatedAt: new Date(file.generatedAt), stores };
}

/** Prüft anhand des kompakten Index, ob am Wiener Tag mindestens ein gültiger Preis vorhanden ist. */
export function indexHasValidPrices(entry: StoreIndexEntry, now: Date): boolean {
  if (entry.count <= 0) return false;
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(now);
  return entry.validRanges.some(([from, until]) => (!from || from <= day) && (!until || until >= day));
}

/** Erkennt einen deutlichen Produktzahl-Einbruch (z. B. >= 30 % weniger Artikel als beim vorherigen Lauf). */
export function countDropPercent(entry: StoreIndexEntry): number | null {
  if (!entry.previousCount || entry.previousCount < 20) return null;
  const drop = Math.round(((entry.previousCount - entry.count) / entry.previousCount) * 100);
  return drop >= 30 ? drop : null;
}

let indexCache: Promise<StoreIndex | null> | null = null;
export function loadStoreIndex(): Promise<StoreIndex | null> {
  if (!indexCache) {
    indexCache = fetch(`${import.meta.env.BASE_URL}data/index.json`, { cache: "no-cache" })
      .then((r) => r.ok ? r.json() : null)
      .then((j) => j ? parseStoreIndex(j) : null)
      .catch(() => null);
  }
  return indexCache;
}

const cache = new Map<string, Promise<StoreData | null>>();
export function loadStore(key: string): Promise<StoreData | null> {
  if (!/^[a-z]+$/.test(key)) return Promise.resolve(null);
  if (!cache.has(key)) {
    cache.set(key, fetch(`${import.meta.env.BASE_URL}data/${key}.json`, { cache: "no-cache" })
      .then((r) => r.ok ? r.json() : null)
      .then((j) => j ? parseStoreFile(j) : null)
      .then((store) => store?.key === key ? store : null)
      .catch(() => null));
  }
  return cache.get(key)!;
}
