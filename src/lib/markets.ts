import type { Market } from "./types";

/**
 * Auswählbare Märkte mit getrennten Quellen je Format.
 * `note` nennt Herkunft, Region und Grenzen des jeweiligen Datenbestands.
 */
export const MARKETS: Market[] = [
  { id: "billa", name: "BILLA", dataKey: "billa", color: "#e2001a", note: "Preise aus dem BILLA Online-Shop" },
  {
    id: "billaplus",
    name: "BILLA PLUS",
    dataKey: "billapluscatalog",
    color: "#b30016",
    note: "Referenz: Abholshop BILLA PLUS Hütteldorfer Straße 112, 1140 Wien. Geprüfte Tagespreise; Regal-, Liefer- und andere Filialpreise können abweichen",
  },
  { id: "spar", name: "SPAR", dataKey: "sparcatalog", color: "#00843d", note: "Referenz: SPAR Gumpendorfer Straße 121, 1060 Wien. Lokaler Produktwelt-Tagesstand, reguläre Packungspreise nur am Quelltag; andere Filialen können abweichen" },
  { id: "eurospar", name: "EUROSPAR", dataKey: "eurosparcatalog", color: "#006b31", note: "Referenz: EUROSPAR Wagramer Straße 171, 1220 Wien. Lokaler Produktwelt-Tagesstand, reguläre Packungspreise nur am Quelltag; andere Filialen können abweichen" },
  { id: "interspar", name: "INTERSPAR", dataKey: "intersparcatalog", color: "#d6001c", note: "Referenz: INTERSPAR Schottentor, Schottengasse 6–8, 1010 Wien. Lokaler Produktwelt-Tagesstand, reguläre Packungspreise nur am Quelltag; andere Filialen können abweichen" },
  { id: "hofer", name: "HOFER", dataKey: "hofer", color: "#1b3c8c", note: "Öffentlich gelistetes Teilsortiment auf hofer.at; nur eindeutige Packungsgrößen" },
  { id: "lidl", name: "LIDL", dataKey: "lidl", color: "#0050aa", note: "Online gelistete Filialangebote; Teilsortiment, Aktionszeitraum beachten" },
  { id: "penny", name: "PENNY", dataKey: "penny", color: "#cd1414", note: "Nur das online gelistete Teilsortiment" },
  { id: "mpreis", name: "MPREIS", dataKey: "mpreis", color: "#243b31", note: "Öffentliche Standardpreise ohne Filialwahl; reguläre Einzelpreise, Teilsortiment" },
  { id: "unimarkt", name: "UNIMARKT", dataKey: null, color: "#243b31", note: "Der frühere Onlineshop zeigt eine Schließungsseite; keine aktuellen Preise angebunden" },
  { id: "dm", name: "dm", dataKey: "dm", color: "#243b31", note: "Drogerie Österreich: öffentliche Ernährungspreise; keine bestätigte Filialverfügbarkeit" },
  { id: "bipa", name: "BIPA", dataKey: "bipa", color: "#243b31", note: "Drogerie Österreich: reguläre Ernährungspreise, Teilsortiment; keine reinen Online-Angebote" },
  { id: "mueller", name: "Müller", dataKey: null, color: "#243b31", note: "Drogerie Österreich. Direkter Shopabruf geschützt (HTTP 403); keine aktuelle Preisquelle angebunden" },
];

export const marketById = (id: string) => MARKETS.find((m) => m.id === id);
