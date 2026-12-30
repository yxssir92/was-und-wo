// Gemeinsames Datenmodell. Dieser Ordner (src/lib) enthält keine UI und kann später
// unverändert in einer iOS-/Android-App (z. B. React Native/Expo) weiterverwendet werden.

export type BaseUnit = "g" | "ml" | "stk";

export interface DesiredQuantity {
  quantity: number;
  unit: BaseUnit;
}

/** Ein Produkt so, wie es eine Datenquelle für eine Kette liefert. */
export interface Product {
  id: string;
  name: string;
  brand: string;
  /** Packungspreis in Cent; bei loser Ware Referenzpreis für 1 kg. */
  price: number;
  /** Lose Gewichtsware: quantity = 1000 g, count entspricht kg statt Packungen. */
  soldByWeight?: boolean;
  /** Normalpreis in Cent, wenn `price` ein Aktionspreis ist, sonst 0 */
  normalPrice: number;
  /** Menge in g / ml / Stück */
  quantity: number;
  unit: BaseUnit;
  /** Grundpreis in Cent pro kg / l / Stück */
  unitPrice: number;
  /** Günstigerer Preis nur unter Bedingung (z. B. Mehrkauf), sonst "" */
  condition: string;
  /** z. B. "mit jö billiger", sonst "" */
  cardHint: string;
  url: string;
  validFrom?: string;
  validUntil?: string;
  ean?: string;
  category?: string;
  /** vorverarbeitete Wörter des Namens für die Suche */
  words: string[];
}

/** Datenbestand einer Datenquelle (eine Datei je Kette). */
export interface StoreData {
  key: string;
  source: string;
  /** Zeitpunkt, zu dem die Preise zuletzt erfolgreich erfasst wurden */
  fetchedAt: Date;
  products: Product[];
}

/** Kompakte Übersicht einer Quelle aus public/data/index.json (für Lazy-Loading & Überwachung). */
export interface StoreIndexEntry {
  store: string;
  source: string;
  fetchedAt: Date;
  count: number;
  previousCount?: number;
  validRanges: [string, string][];
  lastAttemptAt?: Date;
  lastError?: string;
}

export interface StoreIndex {
  generatedAt: Date;
  stores: Map<string, StoreIndexEntry>;
}

/** Ein auswählbarer Markt (Kette bzw. Marktformat). */
export interface Market {
  id: string;
  name: string;
  /** Datei in public/data, oder null wenn keine Daten vorliegen */
  dataKey: string | null;
  /** Kurze Angabe direkt beim Preis, z. B. Online-Angebot vs. Wiener Referenzfiliale */
  priceScope?: string;
  /** Kennzeichnet, ob nur ein Teilsortiment/Kategorieausschnitt erfasst ist */
  coverage?: "voll" | "teilsortiment";
  /** Hinweis zur Herkunft, z. B. wenn Formate dieselben Daten teilen */
  note?: string;
  color: string;
}

export interface ListItem {
  id: string;
  /** Was der Nutzer geschrieben hat, z. B. "Milch" oder "500 g Butter" */
  term: string;
  /** Packungen (oder Multiplikator bei gewünschter Menge); bei loser Ware ganze kg. */
  count: number;
  /** Optionale gewünschte Einkaufsmenge (alternativ direkt im Text, z. B. "500 g Butter"). */
  desired?: DesiredQuantity;
  /** Vom Nutzer gezielt gewähltes Produkt (macht den Vergleich genauer) */
  pinned?: { dataKey: string; productId: string };
  /** Vom Nutzer manuell gewählter Markt für dieses Produkt */
  marketOverride?: string;
  checked?: boolean;
}

export interface ShoppingList {
  id: string;
  name: string;
  items: ListItem[];
  updatedAt: string;
}
