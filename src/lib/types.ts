// Gemeinsames Datenmodell. Dieser Ordner (src/lib) enthält keine UI und kann später
// unverändert in einer iOS-/Android-App (z. B. React Native/Expo) weiterverwendet werden.

export type BaseUnit = "g" | "ml" | "stk";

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

/** Ein auswählbarer Markt (Kette bzw. Marktformat). */
export interface Market {
  id: string;
  name: string;
  /** Datei in public/data, oder null wenn keine Daten vorliegen */
  dataKey: string | null;
  /** Hinweis zur Herkunft, z. B. wenn Formate dieselben Daten teilen */
  note?: string;
  color: string;
}

export interface ListItem {
  id: string;
  /** Was der Nutzer geschrieben hat, z. B. "Milch" */
  term: string;
  /** Packungen; bei vorgeschlagener loser Ware ganze kg. */
  count: number;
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
