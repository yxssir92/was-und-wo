import type { Market } from "./types";

/**
 * Auswählbare Märkte. Mehrere Formate können sich eine Datenquelle teilen –
 * das wird über `note` offen angezeigt (Annahme: gleiche Online-Preise).
 */
export const MARKETS: Market[] = [
  { id: "billa", name: "BILLA", dataKey: "billa", color: "#e2001a", note: "Preise aus dem BILLA Online-Shop" },
  {
    id: "billaplus",
    name: "BILLA PLUS",
    dataKey: null,
    color: "#b30016",
    note: "Keine getrennten Preisdaten für BILLA PLUS",
  },
  { id: "spar", name: "SPAR", dataKey: null, color: "#00843d", note: "Keine getrennten Preisdaten für dieses Marktformat" },
  { id: "eurospar", name: "EUROSPAR", dataKey: null, color: "#006b31", note: "Keine getrennten Preisdaten für dieses Marktformat" },
  { id: "interspar", name: "INTERSPAR", dataKey: "spar", color: "#d6001c", note: "Historischer Datenbestand aus dem INTERSPAR-Shop; nur zur Ansicht" },
  { id: "hofer", name: "HOFER", dataKey: null, color: "#1b3c8c", note: "Derzeit keine frei verfügbaren Daten" },
  { id: "lidl", name: "LIDL", dataKey: null, color: "#0050aa", note: "Derzeit keine geprüfte Datenquelle angebunden" },
  { id: "penny", name: "PENNY", dataKey: "penny", color: "#cd1414", note: "Nur das online gelistete Teilsortiment" },
];

export const marketById = (id: string) => MARKETS.find((m) => m.id === id);
