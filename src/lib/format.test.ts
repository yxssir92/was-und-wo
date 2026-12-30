import { expect, it, vi } from "vitest";
import { MARKETS } from "./markets";
import { parseStoreFile } from "./data";
import { compareItem, search } from "./compare";
import { loadState } from "./storage";

const now = new Date("2026-12-30T12:00Z");
const markets = MARKETS.filter((m) => ["spar", "eurospar", "interspar"].includes(m.id));
const rows = [
  ["milk", "Haltbare Vollmilch", "S-BUDGET", 99, 0, 1000, "ml", 99, "", "", "", "2026-12-30", "2026-12-30", "Milchprodukte > Milch > Frisch- & Haltbarmilch"],
  ["pasta", "Spaghetti", "S-BUDGET", 79, 0, 500, "g", 158, "", "", "", "2026-12-30", "2026-12-30", "Beilagen > Nudeln & Teigwaren"],
  ["rice", "Langkornreis", "S-BUDGET", 199, 0, 1000, "g", 199, "", "", "", "2026-12-30", "2026-12-30", "Beilagen > Reis & Hülsenfrüchte"],
];
const data = new Map(markets.map((m) => [m.dataKey!, parseStoreFile({ store: m.dataKey, source: m.note, fetchedAt: now.toISOString(), items: rows })]));

it("drei Formate haben unabhängige Quellen und benannte Wiener Referenzfilialen", () => {
  expect(MARKETS.find((m) => m.id === "billaplus")).toMatchObject({ dataKey: "billapluscatalog", note: expect.stringContaining("Abholshop BILLA PLUS Hütteldorfer Straße 112") });
  expect(markets.map((m) => m.dataKey)).toEqual(["sparcatalog", "eurosparcatalog", "intersparcatalog"]);
  for (const [i, market] of markets.entries()) {
    expect(market.note).toContain(["Gumpendorfer Straße 121", "Wagramer Straße 171", "Schottengasse 6–8"][i]);
    expect(market.note).toContain("Wien");
    expect(data.get(market.dataKey!)?.products).toHaveLength(3);
  }
});
it("echte Produktwelt-Kategorien finden Milch, Nudeln und Reis; Tagespreise enden um Wiener Mitternacht", () => {
  for (const market of markets) {
    for (const term of ["Milch", "Nudeln", "Reis"]) {
      expect(search(term, data.get(market.dataKey!)!)).toHaveLength(1);
      const item = { id: term, term, count: 1, marketOverride: market.id };
      expect(compareItem(item, [market], data, new Date("2026-12-30T22:59:59Z")).chosen).toBe(market.id);
      expect(compareItem(item, [market], data, new Date("2026-12-30T23:00:00Z")).chosen).toBeNull();
    }
  }
});
it("Quellenwechsel erhält vorhandene Markt-IDs, Listen, Häkchen und gespeicherte Zuordnungen", () => {
  const state = { selectedMarkets: ["spar", "eurospar", "interspar", "billaplus"], activeListId: "l", lists: [{ id: "l", name: "Vorhanden", updatedAt: "2026-12-29", items: [{ id: "i", term: "Milch", count: 3, checked: true, marketOverride: "spar" }] }] };
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(state) });
  try { expect(loadState()).toEqual(state); } finally { vi.unstubAllGlobals(); }
});
