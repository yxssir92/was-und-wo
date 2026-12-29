import { categorySearch, matchesCategory } from "./categories";
import { freshness, usableForSuggestion, type Freshness } from "./freshness";
import { termWords, wordScore } from "./text";
import type { BaseUnit, ListItem, Market, Product, StoreData } from "./types";

/**
 * Wie verlässlich ist der Vergleich eines Angebots?
 *  gewaehlt        – das vom Nutzer gezielt gewählte Produkt
 *  identisch       – dasselbe Produkt in derselben Packungsgröße
 *  andere-packung  – dasselbe Produkt, andere Packungsgröße (Vergleich über Grundpreis)
 *  aehnlich        – automatisch zum Suchbegriff gefunden; verschiedene Produkte werden nach Grundpreis verglichen
 *  alternative     – für ein gezielt gewähltes Produkt gibt es hier nichts Gleiches, nur etwas Ähnliches
 */
export type MatchStatus = "gewaehlt" | "identisch" | "andere-packung" | "aehnlich" | "alternative";

export const STATUS_LABEL: Record<MatchStatus, string> = {
  gewaehlt: "Gewähltes Produkt",
  identisch: "Identisch",
  "andere-packung": "Gleiches Produkt, andere Packung",
  aehnlich: "Ähnliches Produkt",
  alternative: "Anderes Produkt",
};

export interface Offer {
  market: Market;
  product: Product;
  status: MatchStatus;
  freshness: Freshness;
  fetchedAt: Date;
  /** weitere passende Produkte dieses Markts, nach Grundpreis sortiert */
  alternatives: Product[];
}

export type MissingReason = "keine-daten" | "nicht-gefunden";

export interface ItemComparison {
  item: ListItem;
  unit: BaseUnit | null;
  offers: Map<string, Offer>;
  missing: Map<string, MissingReason>;
  /** günstigster Markt (nur aus aktuellen/älteren, vergleichbaren Preisen) */
  suggestion: string | null;
  /** weitere Märkte mit exakt gleichem Grundpreis wie der Vorschlag */
  tiedWith: string[];
  /** tatsächlich verwendeter Markt: manuelle Wahl oder Vorschlag */
  chosen: string | null;
}

// ---------------------------------------------------------------------------
// Suche

interface Scored {
  product: Product;
  score: number;
}

/** Wortsuche mit Kategorienfilter; Nudeln werden auch über die Pasta-Kategorie gefunden. */
export function search(term: string, store: StoreData): Scored[] {
  const tw = termWords(term);
  if (tw.length === 0) return [];
  const out: Scored[] = [];
  for (const p of store.products) {
    if (p.price <= 0 || p.unitPrice <= 0 || !matchesCategory(term, p)) continue;
    if (categorySearch(term) && (!tw.includes("bio") || p.words.includes("bio"))) {
      out.push({ product: p, score: 3 });
      continue;
    }
    let min = 3;
    for (const t of tw) {
      let best = 0;
      for (const w of p.words) {
        const s = wordScore(t, w);
        if (s > best) best = s;
        if (best === 3) break;
      }
      if (best === 0) {
        min = 0;
        break;
      }
      if (best < min) min = best;
    }
    if (min > 0) out.push({ product: p, score: min });
  }
  return out;
}

/** Bevorzugt exakte Treffer ("Milch") vor zusammengesetzten ("Vollmilch"), falls vorhanden. */
function bestTier(list: Scored[]): Product[] {
  const exact = list.filter((s) => s.score >= 3);
  return (exact.length ? exact : list).map((s) => s.product);
}

/** Häufigste Grundeinheit der Treffer – nur Gleichartiges wird verglichen (€/l nicht mit €/kg). */
function dominantUnit(lists: Product[][]): BaseUnit | null {
  const count: Record<BaseUnit, number> = { g: 0, ml: 0, stk: 0 };
  for (const l of lists) {
    const seen = new Set<BaseUnit>();
    for (const p of l) seen.add(p.unit);
    for (const u of seen) count[u]++;
    for (const p of l) count[p.unit] += 0.001; // Gleichstand: mehr Treffer gewinnt
  }
  const best = (Object.keys(count) as BaseUnit[]).sort((a, b) => count[b] - count[a])[0];
  return count[best] > 0 ? best : null;
}

const byUnitPrice = (a: Product, b: Product) => a.unitPrice - b.unitPrice || a.price - b.price;

// ---------------------------------------------------------------------------
// "Gleiches Produkt" in einem anderen Markt finden

/** Nur eine gemeinsame EAN bestätigt Identität; Namen allein reichen nicht. */
export function findSameProduct(target: Product, store: StoreData): Product | null {
  if (!target.ean) return null;
  return store.products.find((p) => p.ean === target.ean && p.unit === target.unit && p.price > 0) ?? null;
}

export function priceValid(product: Product, now: Date): boolean {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(now);
  return (!product.validFrom || product.validFrom <= day) && (!product.validUntil || product.validUntil >= day);
}

// ---------------------------------------------------------------------------
// Vergleich eines Listeneintrags über die gewählten Märkte

export function compareItem(
  item: ListItem,
  markets: Market[],
  data: Map<string, StoreData>,
  now: Date = new Date(),
): ItemComparison {
  const offers = new Map<string, Offer>();
  const missing = new Map<string, MissingReason>();

  // Treffer je Datenquelle (Billa und Billa Plus teilen sich dieselbe Quelle)
  const hits = new Map<string, Product[]>();
  const activeHits = new Map<string, Product[]>();
  for (const m of markets) {
    if (!m.dataKey || !data.has(m.dataKey) || hits.has(m.dataKey)) continue;
    const found = search(item.term, data.get(m.dataKey)!);
    hits.set(m.dataKey, bestTier(found));
    activeHits.set(m.dataKey, bestTier(found.filter((s) => priceValid(s.product, now))));
  }

  const pinnedStore = item.pinned ? data.get(item.pinned.dataKey) : undefined;
  const pinnedProduct = pinnedStore?.products.find((p) => p.id === item.pinned!.productId);

  const unit: BaseUnit | null = pinnedProduct?.unit ?? dominantUnit([...activeHits.values()]) ?? dominantUnit([...hits.values()]);

  for (const m of markets) {
    const store = m.dataKey ? data.get(m.dataKey) : undefined;
    if (!store) {
      missing.set(m.id, "keine-daten");
      continue;
    }
    const f = freshness(store.fetchedAt, now);
    const candidates = (activeHits.get(store.key)?.length ? activeHits.get(store.key)! : hits.get(store.key) ?? []).filter((p) => !unit || p.unit === unit).sort(byUnitPrice);

    let product: Product | undefined;
    let status: MatchStatus = "aehnlich";

    if (pinnedProduct) {
      if (store.key === item.pinned!.dataKey) {
        product = pinnedProduct;
        status = "gewaehlt";
      } else {
        const same = findSameProduct(pinnedProduct, store);
        if (same) {
          product = same;
          status = same.quantity === pinnedProduct.quantity ? "identisch" : "andere-packung";
        } else if (candidates[0]) {
          product = candidates[0];
          status = "alternative";
        }
      }
    } else {
      product = candidates.find((p) => priceValid(p, now)) ?? candidates[0];
    }

    if (!product) {
      missing.set(m.id, "nicht-gefunden");
      continue;
    }
    offers.set(m.id, {
      market: m,
      product,
      status,
      freshness: f,
      fetchedAt: store.fetchedAt,
      alternatives: candidates.filter((p) => p.id !== product!.id).slice(0, 30),
    });
  }

  // Vorschlag: niedrigster Grundpreis unter den vergleichbaren, nicht veralteten Angeboten
  const eligible = [...offers.values()].filter(
    (o) => usableForSuggestion(o.freshness) && priceValid(o.product, now) && (!pinnedProduct || o.status !== "alternative"),
  );
  eligible.sort((a, b) => byUnitPrice(a.product, b.product));
  const top = eligible[0];
  const suggestion = top?.market.id ?? null;
  const tiedWith = top
    ? eligible.slice(1).filter((o) => o.product.unitPrice === top.product.unitPrice).map((o) => o.market.id)
    : [];

  const manual = item.marketOverride ? offers.get(item.marketOverride) : undefined;
  const override = manual && usableForSuggestion(manual.freshness) && priceValid(manual.product, now) ? manual.market.id : null;

  return { item, unit, offers, missing, suggestion, tiedWith, chosen: override ?? suggestion };
}

// ---------------------------------------------------------------------------
// Aufteilung der Liste auf Märkte

export interface SplitGroup {
  market: Market;
  entries: { comparison: ItemComparison; offer: Offer; total: number }[];
  total: number;
}

export interface Split {
  groups: SplitGroup[];
  unassigned: ItemComparison[];
  total: number;
}

export function splitList(comparisons: ItemComparison[], markets: Market[]): Split {
  const groups: SplitGroup[] = markets.map((market) => ({ market, entries: [], total: 0 }));
  const unassigned: ItemComparison[] = [];
  for (const c of comparisons) {
    const offer = c.chosen ? c.offers.get(c.chosen) : undefined;
    if (!offer) {
      unassigned.push(c);
      continue;
    }
    const g = groups.find((x) => x.market.id === offer.market.id);
    if (!g) { unassigned.push(c); continue; }
    const total = offer.product.price * Math.max(1, c.item.count);
    g.entries.push({ comparison: c, offer, total });
    g.total += total;
  }
  const used = groups.filter((g) => g.entries.length > 0);
  return { groups: used, unassigned, total: used.reduce((s, g) => s + g.total, 0) };
}
