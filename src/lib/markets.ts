import type { Market } from "./types";

/**
 * Auswählbare Märkte mit getrennten Quellen je Format.
 * `priceScope` nennt kurz den Filial- oder Onlinebezug direkt beim Preis.
 * `note` nennt Herkunft, Region und Grenzen des jeweiligen Datenbestands.
 */
export const MARKETS: Market[] = [
  {
    id: "billa",
    name: "BILLA",
    dataKey: "billa",
    priceScope: "Allgemeines Online-Angebot",
    coverage: "voll",
    color: "#e2001a",
    note: "Preise aus dem BILLA Online-Shop",
  },
  {
    id: "billaplus",
    name: "BILLA PLUS",
    dataKey: "billapluscatalog",
    priceScope: "Referenz: Abholshop Wien 1140",
    coverage: "voll",
    color: "#b30016",
    note: "Referenz: Abholshop BILLA PLUS Hütteldorfer Straße 112, 1140 Wien. Geprüfte Tagespreise; Regal-, Liefer- und andere Filialpreise können abweichen",
  },
  {
    id: "spar",
    name: "SPAR",
    dataKey: "sparcatalog",
    priceScope: "Referenzfiliale: Wien 1060",
    coverage: "teilsortiment",
    color: "#00843d",
    note: "Referenz: SPAR Gumpendorfer Straße 121, 1060 Wien. Lokaler Produktwelt-Tagesstand (Alltagskategorien), reguläre Packungspreise nur am Quelltag; andere Filialen können abweichen",
  },
  {
    id: "eurospar",
    name: "EUROSPAR",
    dataKey: "eurosparcatalog",
    priceScope: "Referenzfiliale: Wien 1220",
    coverage: "teilsortiment",
    color: "#006b31",
    note: "Referenz: EUROSPAR Wagramer Straße 171, 1220 Wien. Lokaler Produktwelt-Tagesstand (Alltagskategorien), reguläre Packungspreise nur am Quelltag; andere Filialen können abweichen",
  },
  {
    id: "interspar",
    name: "INTERSPAR",
    dataKey: "intersparcatalog",
    priceScope: "Referenzfiliale: Wien 1010",
    coverage: "teilsortiment",
    color: "#d6001c",
    note: "Referenz: INTERSPAR Schottentor, Schottengasse 6–8, 1010 Wien. Lokaler Produktwelt-Tagesstand (Alltagskategorien), reguläre Packungspreise nur am Quelltag; andere Filialen können abweichen",
  },
  {
    id: "hofer",
    name: "HOFER",
    dataKey: "hofer",
    priceScope: "Online-Teilsortiment (allgemein)",
    coverage: "teilsortiment",
    color: "#1b3c8c",
    note: "Paginierte Produktübersicht auf hofer.at; nur ein Teil des Filialsortiments mit eindeutiger Packungsgröße, Preise nur am Abrufstag freigegeben",
  },
  {
    id: "lidl",
    name: "LIDL",
    dataKey: "lidl",
    priceScope: "Online-Angebote Österreich (allgemein)",
    coverage: "teilsortiment",
    color: "#0050aa",
    note: "Paginierte öffentliche AT-Suche (Lebensmittel, Obst/Gemüse & Haushalt); Teilsortiment mit einheitlichen Regionalpreisen, nur am Abrufstag gültig",
  },
  {
    id: "penny",
    name: "PENNY",
    dataKey: "penny",
    priceScope: "Online-Teilsortiment (allgemein)",
    coverage: "teilsortiment",
    color: "#cd1414",
    note: "Nur das online gelistete Teilsortiment",
  },
  {
    id: "dm",
    name: "dm",
    dataKey: "dm",
    priceScope: "Online-Katalog Österreich (allgemein)",
    coverage: "teilsortiment",
    color: "#243b31",
    note: "Drogerie Österreich: öffentliche Preise (Ernährung & Alltag); keine bestätigte Filialverfügbarkeit",
  },
  {
    id: "bipa",
    name: "BIPA",
    dataKey: "bipa",
    priceScope: "Online-Katalog Österreich (allgemein)",
    coverage: "teilsortiment",
    color: "#243b31",
    note: "Drogerie Österreich: reguläre Preise (Ernährung, Haushalt, Baby & Tier), Teilsortiment; keine reinen Online-Angebote",
  },
];

export const marketById = (id: string) => MARKETS.find((m) => m.id === id);

/** Klare Unterscheidung: fehlende Preisdaten bedeuten nicht, dass das Produkt im Markt fehlt. */
export function missingOfferMessage(market: Market, reason: "keine-daten" | "nicht-gefunden" | undefined): string {
  if (reason === "keine-daten") return "Keine Preisdaten für diesen Markt vorhanden";
  if (market.coverage === "teilsortiment") {
    return "Kein Preis im erfassten Teilsortiment – heißt nicht, dass es vor Ort nicht erhältlich ist";
  }
  return "Kein passender Preis in den Online-Daten – kann vor Ort dennoch erhältlich sein";
}
