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
    dataKey: "billaplusoffers",
    color: "#b30016",
    note: "Automatischer Flugblatt-Ausschnitt Wien; nur eindeutig lesbare Obst-/Gemüseangebote, Tagesstand beachten",
  },
  { id: "spar", name: "SPAR", dataKey: "sparoffers", color: "#00843d", note: "Automatischer Flugblatt-Ausschnitt Wien; nur eindeutig lesbare Angebote, Tagesstand beachten" },
  { id: "eurospar", name: "EUROSPAR", dataKey: "eurosparoffers", color: "#006b31", note: "Automatischer Flugblatt-Ausschnitt Wien; nur eindeutig lesbare Angebote, Tagesstand beachten" },
  { id: "interspar", name: "INTERSPAR", dataKey: "intersparoffers", color: "#d6001c", note: "Automatischer Flugblatt-Ausschnitt Wien; nur eindeutig lesbare Angebote, Tagesstand beachten" },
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
