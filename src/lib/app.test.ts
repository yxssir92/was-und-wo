import { afterEach, describe, expect, it, vi } from "vitest";
import { compareItem, findSameProduct, search, splitList, priceValid } from "./compare";
import { parseStoreFile } from "./data";
import { freshness } from "./freshness";
import { loadState, saveState } from "./storage";
import { words } from "./text";
import type { Product, StoreData, Market, ListItem } from "./types";

const now = new Date("2026-12-29T12:00:00Z");
const markets: Market[] = [
  { id: "billa", name: "BILLA", dataKey: "billa", color: "red" },
  { id: "penny", name: "PENNY", dataKey: "penny", color: "red" },
  { id: "hofer", name: "HOFER", dataKey: null, color: "blue" },
];
function product(patch: Partial<Product> = {}): Product {
  const p = { id: "milk", name: "Vollmilch", brand: "", price: 150, normalPrice: 0, quantity: 1000, unit: "ml" as const, unitPrice: 150, condition: "", cardHint: "", url: "", words: [] as string[], category: "Kühlwaren > Milchprodukte > Milch", ...patch };
  p.words = words(`${p.brand} ${p.name}`);
  return p;
}
function store(key: string, products: Product[], fetchedAt = now): StoreData {
  return { key, source: "Testquelle", fetchedAt, products };
}
const item: ListItem = { id: "1", term: "Milch", count: 2 };
const data = (billa: Product[], penny: Product[]) => new Map([
  ["billa", store("billa", billa)], ["penny", store("penny", penny)],
]);

describe("Suche und Vergleich", () => {
  it("findet Vollmilch, aber keine Milchschokolade", () => {
    const found = search("Milch", store("billa", [product(), product({ id: "choc", name: "Milchschokolade" })]));
    expect(found.map((s) => s.product.id)).toEqual(["milk"]);
  });
  it("behält die Einschränkung Bio bei", () => {
    expect(search("Bio Milch", store("billa", [product(), product({ id: "bio", name: "Bio Vollmilch" })])).map((s) => s.product.id)).toEqual(["bio"]);
  });
  it("empfiehlt niedrigsten Grundpreis und rechnet ganze Packungen", () => {
    const c = compareItem(item, markets, data([product()], [product({ price: 240, quantity: 2000, unitPrice: 120 })]), now);
    expect(c.suggestion).toBe("penny");
    expect(c.offers.get("penny")?.status).toBe("aehnlich");
    expect(c.missing.get("hofer")).toBe("keine-daten");
    expect(splitList([c], markets).total).toBe(480);
  });
  it("schließt Seife, Tierfutter, Buttertoast und Schokobananen bei Oberbegriffen aus", () => {
    for (const [term, name, category] of [
      ["Milch", "Cremeseife Milch Honig", "Drogerie & Kosmetik > Seife"],
      ["Nudeln", "Rind & Nudeln in Sauce", "Haustier > Tiernahrung > Hund > Nassfutter"],
      ["Butter", "Butter Toast", "Brot & Gebäck > Toastbrot"],
      ["Bananen", "Schokobananen", "Süßes & Salziges > Schokolade"],
      ["Salz", "Rama ungesalzen", "Kühlwaren > Milchprodukte"],
      ["Salz", "Popcorn Salz", "Süßes & Salziges > Chips & Knabbereien"],
      ["Bananen", "Bananen Chips", "Obst & Gemüse > Trockenfrüchte & Nüsse"],
      ["Äpfel", "Erdäpfel", "Obst & Gemüse > Gemüse > Kartoffeln"],
      ["Käse", "Börek Spinat Käse", "Brot & Gebäck > Ofenfrisches Gebäck"],
    ]) expect(search(term, store("billa", [product({ name, category })]))).toHaveLength(0);
  });
  it("findet Spaghetti als Nudeln über die Pasta-Kategorie", () => {
    expect(search("Nudeln", store("billa", [product({ name: "Spaghetti", category: "Vorratsschrank > Reis, Pasta & Beilagen > Pasta ungekühlt > Spaghetti" })]))).toHaveLength(1);
  });
  it("empfiehlt günstigere Vollmilch auch neben einem teureren exakten Milch-Namen", () => {
    const c = compareItem(item, markets, data([product({ name: "Bergbauern Milch", price: 157, unitPrice: 157 }), product({ id: "cheap", name: "Clever Haltbar-Vollmilch", price: 94, unitPrice: 94 })], [product({ price: 132, unitPrice: 132 })]), now);
    expect(c.suggestion).toBe("billa");
    expect(c.offers.get("billa")?.product.id).toBe("cheap");
  });
  it("begrenzt sich auf ausgewählte Märkte", () => {
    expect(compareItem(item, [markets[0]], data([product()], [product({ price: 99, unitPrice: 99 })]), now).chosen).toBe("billa");
  });
  it("meldet Gleichstand", () => {
    expect(compareItem(item, markets, data([product()], [product()]), now).tiedWith).toEqual(["penny"]);
  });
  it("verwendet veraltete Preise auch nach manueller Wahl nicht", () => {
    const d = data([product()], [product({ price: 99, unitPrice: 99 })]);
    d.get("penny")!.fetchedAt = new Date("2026-09-27");
    const c = compareItem({ ...item, marketOverride: "penny" }, markets, d, now);
    expect(c.chosen).toBe("billa");
    expect(c.offers.get("penny")?.freshness).toBe("veraltet");
  });
  it("schließt abgelaufene und zukünftige Aktionen aus", () => {
    const c = compareItem(item, markets, data([product({ validUntil: "2026-12-28" })], [product({ validFrom: "2026-12-30" })]), now);
    expect(c.suggestion).toBeNull();
    expect(splitList([c], markets).unassigned).toHaveLength(1);
  });
  it("wählt einen gültigen Treffer statt eines abgelaufenen billigeren Treffers", () => {
    const c = compareItem(item, markets, data([product({ id: "old", price: 50, unitPrice: 50, validUntil: "2026-12-28" }), product()], []), now);
    expect(c.offers.get("billa")?.product.id).toBe("milk");
    expect(c.suggestion).toBe("billa");
  });
  it("beachtet Wiener Tagesgrenzen", () => {
    expect(priceValid(product({ validUntil: "2026-12-29" }), new Date("2026-12-29T23:30:00Z"))).toBe(false);
  });
  it("vergleicht Liter nicht mit Kilo", () => {
    const c = compareItem(item, markets, data([product(), product({ id: "skim", name: "Magermilch" })], [product({ id: "powder", name: "Milch", unit: "g", unitPrice: 10 })]), now);
    expect(c.offers.has("penny")).toBe(false);
  });
  it("setzt ähnliche Namen nicht mit Produktidentität gleich", () => {
    const p = product({ brand: "Beispiel" });
    expect(findSameProduct(p, store("penny", [p]))).toBeNull();
    expect(findSameProduct({ ...p, ean: "1234567890123" }, store("penny", [{ ...p, ean: "1234567890123" }]))).not.toBeNull();
  });
  it("behält nicht gefundene Einträge ohne Nullpreis im offenen Block", () => {
    const c = compareItem({ ...item, term: "Unbekannt" }, markets, data([product()], []), now);
    const split = splitList([c], markets);
    expect(split.groups).toHaveLength(0);
    expect(split.unassigned).toHaveLength(1);
  });
});

describe("Vertrauensgrenzen", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("kennt Aktualitätsgrenzen und weist ungültige Daten zurück", () => {
    expect(freshness(new Date(now.getTime() - 48 * 36e5), now)).toBe("aktuell");
    expect(freshness(new Date(now.getTime() - 49 * 36e5), now)).toBe("aelter");
    expect(freshness(new Date(now.getTime() - 8 * 864e5), now)).toBe("veraltet");
    expect(freshness(new Date("invalid"), now)).toBe("veraltet");
    expect(freshness(new Date(now.getTime() + 864e5), now)).toBe("veraltet");
  });
  it("validiert Datenformat, positive Preise und Links", () => {
    const good = ["a", "Milch", "", 150, 0, 1000, "ml", 150, "", "", "javascript:alert(1)", "", "2026-12-30"];
    const s = parseStoreFile({ store: "billa", source: "Test", fetchedAt: now.toISOString(), items: [good, ["kaputt"], [...good.slice(0, 3), -50, ...good.slice(4)]] });
    expect(s.products).toHaveLength(1);
    expect(s.products[0].url).toBe("");
    expect(s.products[0].validUntil).toBe("2026-12-30");
    expect(() => parseStoreFile({ items: [] })).toThrow();
  });
  it("lädt gültige Listen und fängt beschädigte lokale Daten ab", () => {
    const s = { selectedMarkets: ["billa", "falsch"], activeListId: "l", lists: [{ id: "l", name: "Test", updatedAt: now.toISOString(), items: [item] }] };
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify(s) });
    expect(loadState().selectedMarkets).toEqual(["billa"]);
    s.lists[0].items = [{ ...item, count: -1 }];
    expect(loadState().lists[0].items).toHaveLength(0);
  });
  it("meldet fehlgeschlagene Speicherung", () => {
    vi.stubGlobal("localStorage", { setItem: () => { throw new Error("voll"); } });
    expect(saveState({ lists: [], activeListId: null, selectedMarkets: [] })).toBe(false);
  });
});
