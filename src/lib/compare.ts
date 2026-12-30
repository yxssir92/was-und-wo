import { parseDairyQuery } from "./dairy";
import { categorySearch, matchesCategory, parseMilkQuery } from "./categories";
import { freshness, usableForSuggestion, type Freshness } from "./freshness";
import { parseDesiredQuery, termWords, wordScore } from "./text";
import type { BaseUnit, DesiredQuantity, ListItem, Market, Product, StoreData } from "./types";

/**
 * Wie verlässlich ist der Vergleich eines Angebots?
 *  gewaehlt        – das vom Nutzer gezielt gewählte Produkt
 *  identisch       – dasselbe Produkt in derselben Packungsgröße
 *  andere-packung  – dasselbe Produkt, andere Packungsgröße (Vergleich über Grundpreis oder Einkaufsmenge)
 *  aehnlich        – automatisch zum Suchbegriff gefunden; verschiedene Produkte werden verglichen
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
  /** Anzahl der nötigen Packungen (bei loser Ware 1) */
  packsNeeded: number;
  /** Tatsächliche Einkaufskosten in Cent für die gewünschte Menge / Anzahl */
  purchaseTotal: number;
  /** Tatsächlich gekaufte Menge in g / ml / Stk */
  boughtQuantity: number;
  /** Falls im selben Markt eine größere Packung einen niedrigeren Grundpreis hat, für diese Menge aber teurer wäre */
  lowerUnitPriceAlternative?: Product;
  /** weitere passende Produkte dieses Markts, nach Vergleichskriterium sortiert */
  alternatives: Product[];
}

export type MissingReason = "keine-daten" | "nicht-gefunden";

export interface ItemComparison {
  item: ListItem;
  /** Bereinigter Suchbegriff (ohne erkannte Mengenangabe wie "500 g") */
  searchTerm: string;
  /** Gewünschte Gesamteinkaufsmenge, falls angegeben (z. B. 500 g oder 1 l) */
  desiredQuantity: DesiredQuantity | null;
  unit: BaseUnit | null;
  offers: Map<string, Offer>;
  missing: Map<string, MissingReason>;
  /** günstigster Markt (nur aus aktuellen, vergleichbaren Preisen) */
  suggestion: string | null;
  /** weitere Märkte mit exakt gleichem Vergleichswert wie der Vorschlag */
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

/** Wortsuche mit Kategorienfilter und Attributprüfung (z. B. Milch: Fettgehalt, frisch/haltbar, Bio). */
export function search(term: string, store: StoreData): Scored[] {
  const { searchTerm } = parseDesiredQuery(term);
  const dq = parseDairyQuery(searchTerm);
  const mq = dq ? null : parseMilkQuery(searchTerm);
  const tw = mq?.extraWords ?? dq?.extraWords ?? termWords(searchTerm);
  if (!mq && !dq && tw.length === 0) return [];
  const out: Scored[] = [];
  for (const p of store.products) {
    if (p.price <= 0 || p.unitPrice <= 0 || !matchesCategory(searchTerm, p)) continue;
    if (mq || dq) {
      if (tw.length === 0) {
        out.push({ product: p, score: 3 });
        continue;
      }
      // Zusätzliche Marken-/Sortenwörter wie "Nöm" oder "Heumilch" prüfen
      let min = 3;
      for (const t of tw) {
        let best = 0;
        for (const w of p.words) {
          const s = wordScore(t, w);
          if (s > best) best = s;
          if (best === 3) break;
        }
        if (best === 0) { min = 0; break; }
        if (best < min) min = best;
      }
      if (min > 0) out.push({ product: p, score: min });
      continue;
    }
    if (categorySearch(searchTerm) && (!tw.includes("bio") || p.words.includes("bio"))) {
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

/** Berechnet Packungsanzahl und Einkaufskosten für eine gewünschte Menge (oder Stückzahl). */
export function purchaseCost(
  product: Product,
  count: number,
  desiredQuantity: DesiredQuantity | null,
): { packsNeeded: number; purchaseTotal: number; boughtQuantity: number } {
  const mult = Math.max(1, count);
  if (desiredQuantity && product.unit === desiredQuantity.unit) {
    if (product.soldByWeight) {
      return {
        packsNeeded: 1,
        purchaseTotal: Math.round((desiredQuantity.quantity / 1000) * product.price),
        boughtQuantity: desiredQuantity.quantity,
      };
    }
    const packsNeeded = Math.max(1, Math.ceil(desiredQuantity.quantity / product.quantity));
    return {
      packsNeeded,
      purchaseTotal: packsNeeded * product.price,
      boughtQuantity: packsNeeded * product.quantity,
    };
  }
  return {
    packsNeeded: mult,
    purchaseTotal: product.price * mult,
    boughtQuantity: product.quantity * mult,
  };
}

function compareProducts(a: Product, b: Product, count: number, desired: DesiredQuantity | null): number {
  if (desired && a.unit === desired.unit && b.unit === desired.unit) {
    const ca = purchaseCost(a, count, desired);
    const cb = purchaseCost(b, count, desired);
    return ca.purchaseTotal - cb.purchaseTotal || a.unitPrice - b.unitPrice || ca.boughtQuantity - cb.boughtQuantity;
  }
  return byUnitPrice(a, b);
}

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
  const parsed = parseDesiredQuery(item.term);
  const baseDesired = item.desired ?? parsed.desired;
  const desiredQuantity: DesiredQuantity | null = baseDesired
    ? { quantity: Math.round(baseDesired.quantity * Math.max(1, item.count) * 100) / 100, unit: baseDesired.unit }
    : null;

  // Treffer je Datenquelle
  const hits = new Map<string, Product[]>();
  const activeHits = new Map<string, Product[]>();
  for (const m of markets) {
    if (!m.dataKey || !data.has(m.dataKey) || hits.has(m.dataKey)) continue;
    const found = search(parsed.searchTerm, data.get(m.dataKey)!);
    hits.set(m.dataKey, found.map((s) => s.product));
    activeHits.set(m.dataKey, found.filter((s) => priceValid(s.product, now)).map((s) => s.product));
  }

  const pinnedStore = item.pinned ? data.get(item.pinned.dataKey) : undefined;
  const pinnedProduct = pinnedStore?.products.find((p) => p.id === item.pinned!.productId);

  const hasDesiredUnit = desiredQuantity
    ? [...activeHits.values(), ...hits.values()].some((list) => list.some((p) => p.unit === desiredQuantity.unit))
    : false;
  const unit: BaseUnit | null =
    pinnedProduct?.unit ??
    (hasDesiredUnit && desiredQuantity ? desiredQuantity.unit : null) ??
    dominantUnit([...activeHits.values()]) ??
    dominantUnit([...hits.values()]);

  const activeDesired = desiredQuantity && unit === desiredQuantity.unit ? desiredQuantity : null;

  for (const m of markets) {
    const store = m.dataKey ? data.get(m.dataKey) : undefined;
    if (!store) {
      missing.set(m.id, "keine-daten");
      continue;
    }
    const f = freshness(store.fetchedAt, now);
    const candidates = (activeHits.get(store.key)?.length ? activeHits.get(store.key)! : hits.get(store.key) ?? [])
      .filter((p) => !unit || p.unit === unit)
      .sort((a, b) => compareProducts(a, b, item.count, activeDesired));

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
    const cost = purchaseCost(product, item.count, activeDesired);
    const lowerUnitPriceAlternative = activeDesired
      ? candidates.find((c) => c.id !== product!.id && priceValid(c, now) && c.unitPrice < product!.unitPrice)
      : undefined;

    offers.set(m.id, {
      market: m,
      product,
      status,
      freshness: f,
      fetchedAt: store.fetchedAt,
      ...cost,
      lowerUnitPriceAlternative,
      alternatives: candidates.filter((p) => p.id !== product!.id).slice(0, 30),
    });
  }

  // Vorschlag: günstigster Einkauf für die gewünschte Menge (sonst niedrigster Grundpreis) unter aktuellen Angeboten
  const eligible = [...offers.values()].filter(
    (o) => usableForSuggestion(o.freshness) && priceValid(o.product, now) && (!pinnedProduct || o.status !== "alternative"),
  );
  eligible.sort((a, b) => compareProducts(a.product, b.product, item.count, activeDesired));
  const top = eligible[0];
  const suggestion = top?.market.id ?? null;
  const tiedWith = top
    ? eligible
        .slice(1)
        .filter((o) =>
          activeDesired
            ? o.purchaseTotal === top.purchaseTotal
            : o.product.unitPrice === top.product.unitPrice,
        )
        .map((o) => o.market.id)
    : [];

  const manual = item.marketOverride ? offers.get(item.marketOverride) : undefined;
  const override = manual && usableForSuggestion(manual.freshness) && priceValid(manual.product, now) ? manual.market.id : null;

  return {
    item,
    searchTerm: parsed.searchTerm,
    desiredQuantity: activeDesired,
    unit,
    offers,
    missing,
    suggestion,
    tiedWith,
    chosen: override ?? suggestion,
  };
}

// ---------------------------------------------------------------------------
// Aufteilung der Liste auf Märkte & Abwägung „Alles bei einem Markt“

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
    const total = offer.purchaseTotal;
    g.entries.push({ comparison: c, offer, total });
    g.total += total;
  }
  const used = groups.filter((g) => g.entries.length > 0);
  return { groups: used, unassigned, total: used.reduce((s, g) => s + g.total, 0) };
}

export interface SingleMarketOption {
  market: Market;
  total: number;
  /** Mehrkosten gegenüber dem aufgeteilten Einkauf (kann 0 oder negativ sein, wenn Nutzer manuell teurer gewählt hat) */
  extraCost: number;
  coveredCount: number;
  totalAssigned: number;
  missingTerms: string[];
}

export interface SingleMarketSummary {
  assignedCount: number;
  /** Günstigster einzelner Markt, der alle zugeordneten Artikel abdeckt */
  bestFull: SingleMarketOption | null;
  allFull: SingleMarketOption[];
  /** Falls kein einzelner Markt alle Artikel abdeckt: der Markt mit der höchsten Abdeckung */
  bestPartial: SingleMarketOption | null;
}

/**
 * Vergleicht den aufgeteilten Einkauf mit der Alternative „Alles bei nur einem Markt“,
 * damit Nutzer Ersparnis gegen zusätzliche Wege abwägen können.
 */
export function analyzeSingleMarketOptions(
  comparisons: ItemComparison[],
  markets: Market[],
  split: Split,
  now: Date = new Date(),
): SingleMarketSummary {
  const assigned = comparisons.filter((c) => c.chosen && c.offers.has(c.chosen));
  if (!assigned.length) return { assignedCount: 0, bestFull: null, allFull: [], bestPartial: null };

  const options: SingleMarketOption[] = [];
  for (const market of markets) {
    let total = 0;
    let coveredCount = 0;
    const missingTerms: string[] = [];
    for (const c of assigned) {
      const offer = c.offers.get(market.id);
      const valid = offer && usableForSuggestion(offer.freshness) && priceValid(offer.product, now) && (!c.item.pinned || offer.status !== "alternative");
      if (valid) {
        coveredCount++;
        total += offer.purchaseTotal;
      } else {
        missingTerms.push(c.item.term);
      }
    }
    if (coveredCount > 0) {
      options.push({
        market,
        total,
        extraCost: total - split.total,
        coveredCount,
        totalAssigned: assigned.length,
        missingTerms,
      });
    }
  }

  const allFull = options.filter((o) => o.coveredCount === assigned.length).sort((a, b) => a.total - b.total);
  const partials = options.filter((o) => o.coveredCount < assigned.length).sort((a, b) => b.coveredCount - a.coveredCount || a.total - b.total);

  return {
    assignedCount: assigned.length,
    bestFull: allFull[0] ?? null,
    allFull,
    bestPartial: partials[0] ?? null,
  };
}
