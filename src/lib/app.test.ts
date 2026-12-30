import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeSingleMarketOptions, compareItem, findSameProduct, priceValid, search, splitList } from "./compare";
import { productAttributeTags } from "./categories";
import { countDropPercent, indexHasValidPrices, parseStoreFile, parseStoreIndex } from "./data";
import { freshness } from "./freshness";
import { missingOfferMessage } from "./markets";
import { loadState, saveState } from "./storage";
import { parseDesiredQuery, words } from "./text";
import { purchaseQuantityLabel, quantityLabel } from "./format";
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
  it("akzeptiert die Kaffee-Endkategorie neuer Shops, weiterhin keinen trinkfertigen Kaffee", () => {
    expect(search("Kaffee", store("dm", [product({ name: "Gemahlener Kaffee", category: "Ernährung > Kaffee" })]))).toHaveLength(1);
    expect(search("Kaffee", store("dm", [product({ name: "Trinkfertiger Kaffee", category: "Kaffee > Trinkfertiger Kaffee" })]))).toHaveLength(0);
  });
  it("findet Olivenöl aus der erweiterten SPAR-Kategorie, keine Sauce mit Olivenöl", () => {
    expect(search("Olivenöl", store("sparcatalog", [product({name:"Natives Olivenöl",category:"Essig & Öl"})]))).toHaveLength(1);
    expect(search("Olivenöl", store("sparcatalog", [product({name:"Pesto mit Olivenöl",category:"Essig & Öl"})]))).toHaveLength(0);
  });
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
  it("verwechselt gewöhnliche Milch und Butter nicht mit Getränken oder Mischfetten", () => {
    for (const name of ["Buttermilch", "Schokomilch", "Kokosmilch", "Kondensmilch"])
      expect(search("Milch", store("billa", [product({ name })]))).toHaveLength(0);
    expect(search("Butter", store("penny", [product({ name: "Rama mit Butter ungesalzen", category: "Kühlwaren > Milchprodukte" })]))).toHaveLength(0);
    expect(search("Butter", store("lidl", [product({ name: "Kräuterbutter", category: "Milchprodukte > Butter" })]))).toHaveLength(0);
    expect(search("Schokomilch", store("billa", [product({ name: "Schokomilch" })]))).toHaveLength(1);
  });
  it("versteht die geprüften HOFER- und LIDL-Kategorien", () => {
    for (const category of ["Milchprodukte > Milch und Milchgetränke", "Bedürfniswelten > Food und Near Food > Käse, Milchprodukte & Eier > Milch & Schlagobers", "Bedürfniswelten > Food und Near Food > Käse, Milchprodukte & Eier > Milch & Sahne"])
      expect(search("Milch", store("hofer", [product({ category })]))).toHaveLength(1);
  });
  it("schließt Butterkäse und Butter-Rahm-Schmelzkäse bei Butter aus", () => {
    const found = search("Butter", store("hofer", [
      product({ id: "butter", name: "Butter, Standard", category: "Milchprodukte > Schlagobers und Butter" }),
      product({ name: "Schmelzkäse, Butter-Rahm", category: "Milchprodukte > Käse und Aufstriche" }),
      product({ name: "Butterkäse", category: "Kühlwaren > Milchprodukte" }),
    ]));
    expect(found.map((s) => s.product.id)).toEqual(["butter"]);
  });
  it("findet Hendl- und Hühnerfilet als ähnliche Hühnerbrust, ohne andere Fleischteile", () => {
    const found = search("Hühnerbrust", store("billa", [
      product({ id: "filet", name: "Clever Hendl Filet", category: "Fleisch, Wurst & Fisch > Fleisch > Geflügel > Huhn" }),
      product({ id: "penny-filet", name: "Hühnerfilet natur", category: "Kühlwaren > Fleisch" }),
      product({ id: "hofer-filet", name: "Maishendl-Filetschnitzel", category: "Fleisch und Wurstwaren > Geflügel" }),
      product({ name: "Hühner-Keulenviertel", category: "Kühlwaren > Fleisch" }),
      product({ name: "Putenbrustfilet", category: "Fleisch und Wurstwaren > Geflügel" }),
      product({ name: "Hühnerbrust Aufstrich", category: "Kühlwaren > Aufstriche" }),
      product({ name: "Hühnerfilet für Katzen", category: "Haustier > Tiernahrung" }),
    ]));
    expect(found.map((s) => s.product.id)).toEqual(["filet", "penny-filet", "hofer-filet"]);
    expect(search("Bio Hühnerbrust", store("billa", found.map((s) => s.product)))).toHaveLength(0);
    const c = compareItem({ ...item, term: "Hühnerbrust" }, [markets[0]], data(found.map((s) => s.product), []), now);
    expect(c.offers.get("billa")?.status).toBe("aehnlich");
  });
  it("übernimmt falsch kategorisiertes Hendlfilet nicht als Kartoffeln", () => {
    const found = search("Kartoffeln", store("billa", [
      product({ id: "potato", name: "Wunderlinge Erdäpfel", category: "Obst & Gemüse > Gemüse > Kartoffeln" }),
      product({ name: "Hofstädter Fair zum Tier Hendl Filet", category: "Obst & Gemüse > Gemüse > Kartoffeln" }),
    ]));
    expect(found.map((s) => s.product.id)).toEqual(["potato"]);
  });
  it("erkennt HOFER-Gouda, Rindfleisch und LIDL-Kaffee über ihre Kategorien", () => {
    expect(search("Gouda", store("hofer", [product({ name: "Holländischer Gouda", unit: "g", category: "Milchprodukte > Käse und Aufstriche" })]))).toHaveLength(1);
    expect(search("Rindfleisch", store("hofer", [product({ name: "Rinderfaschiertes", category: "Fleisch und Wurstwaren > Rind" }), product({ name: "Hühnerfilet", category: "Fleisch und Wurstwaren > Geflügel" })])).map((s) => s.product.name)).toEqual(["Rinderfaschiertes"]);
    expect(search("Kaffee", store("lidl", [product({ name: "Kaffee Gold", category: "Bedürfniswelten > Food und Near Food > Kaffee, Tee & Kakao" })]))).toHaveLength(1);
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
  it("verwendet ältere Preise weder automatisch noch über eine manuelle Zuordnung", () => {
    const d = data([product()], [product({price:99,unitPrice:99})]);
    d.get("penny")!.fetchedAt = new Date(now.getTime() - 49 * 36e5);
    for (const marketOverride of [undefined, "penny"]) {
      const c = compareItem({...item,marketOverride},markets,d,now);
      expect(c.chosen).toBe("billa");
      expect(splitList([c],markets).total).toBe(300);
    }
    d.get("billa")!.fetchedAt = new Date(now.getTime() - 49 * 36e5);
    expect(compareItem(item,markets,d,now).chosen).toBeNull();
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
  it("berücksichtigt Milch-Merkmale: Fettgehalt, Frisch-/Haltbarmilch, Bio und Laktosefrei", () => {
    const milks = [
      product({ id: "frisch35", name: "Vollmilch länger frisch 3,5% Fett" }),
      product({ id: "haltbar15", name: "Haltbare Fettarme Milch 1,5% Fett" }),
      product({ id: "biofrisch35", name: "Bio-Vollmilch länger frisch 3,5 % Fett" }),
      product({ id: "lfree", name: "L-Free Milch 1,5% Fett länger frisch" }),
    ];
    const st = store("billa", milks);
    expect(search("Milch 3,5%", st).map((s) => s.product.id)).toEqual(["frisch35", "biofrisch35"]);
    expect(search("Haltbarmilch 1,5%", st).map((s) => s.product.id)).toEqual(["haltbar15"]);
    expect(search("Bio Frischmilch 3,5%", st).map((s) => s.product.id)).toEqual(["biofrisch35"]);
    expect(search("Milch laktosefrei", st).map((s) => s.product.id)).toEqual(["lfree"]);
    expect(productAttributeTags(milks[2])).toEqual(["Bio", "Länger frisch", "3,5 % Fett"]);
  });
  it("vergleicht Packungsgrößen anhand der gewünschten Einkaufsmenge statt blind nach Kilopreis", () => {
    expect(parseDesiredQuery("500 g Butter")).toEqual({ searchTerm: "Butter", desired: { quantity: 500, unit: "g" } });
    expect(parseDesiredQuery("Bio Vollmilch 3,5% 1 l")).toEqual({ searchTerm: "Bio Vollmilch 3,5%", desired: { quantity: 1000, unit: "ml" } });
    const butter250 = product({ id: "b250", name: "Teebutter", category: "Milchprodukte > Butter", unit: "g", quantity: 250, price: 219, unitPrice: 876 });
    const butter1kg = product({ id: "b1000", name: "Großpackung Butter", category: "Milchprodukte > Butter", unit: "g", quantity: 1000, price: 799, unitPrice: 799 });
    const c = compareItem({ id: "b", term: "500 g Butter", count: 1 }, markets, data([butter250, butter1kg], [butter1kg]), now);
    expect(c.suggestion).toBe("billa");
    expect(c.offers.get("billa")?.product.id).toBe("b250");
    expect(c.offers.get("billa")?.packsNeeded).toBe(2);
    expect(c.offers.get("billa")?.purchaseTotal).toBe(438);
    expect(c.offers.get("billa")?.lowerUnitPriceAlternative?.id).toBe("b1000");
    expect(c.offers.get("penny")?.purchaseTotal).toBe(799);
    expect(splitList([c], markets).total).toBe(438);
  });
  it("berechnet Mehrkosten für Alles-bei-einem-Markt ehrlich", () => {
    const milkB = product({ id: "mb", name: "Vollmilch", price: 120, unitPrice: 120 });
    const milkP = product({ id: "mp", name: "Vollmilch", price: 150, unitPrice: 150 });
    const butterB = product({ id: "bb", name: "Teebutter", category: "Milchprodukte > Butter", unit: "g", quantity: 250, price: 260, unitPrice: 1040 });
    const butterP = product({ id: "bp", name: "Teebutter", category: "Milchprodukte > Butter", unit: "g", quantity: 250, price: 200, unitPrice: 800 });
    const d = data([milkB, butterB], [milkP, butterP]);
    const c1 = compareItem({ id: "1", term: "Milch", count: 1 }, markets, d, now);
    const c2 = compareItem({ id: "2", term: "Butter", count: 1 }, markets, d, now);
    const sp = splitList([c1, c2], markets);
    expect(sp.total).toBe(320); // Milch Billa (120) + Butter Penny (200)
    const sm = analyzeSingleMarketOptions([c1, c2], markets, sp, now);
    expect(sm.bestFull?.market.id).toBe("penny");
    expect(sm.bestFull?.total).toBe(350);
    expect(sm.bestFull?.extraCost).toBe(30);
  });
  it("unterscheidet fehlende Preisdaten klar von nicht erhältlich und prüft Index-Überwachung", () => {
    expect(missingOfferMessage({ id: "hofer", name: "HOFER", dataKey: "hofer", coverage: "teilsortiment", color: "blue" }, "nicht-gefunden")).toContain("Teilsortiment");
    const idx = parseStoreIndex({
      generatedAt: now.toISOString(),
      stores: {
        billa: { store: "billa", source: "BILLA", fetchedAt: now.toISOString(), count: 60, previousCount: 100, validRanges: [["2026-12-29", "2026-12-29"]], lastError: "" },
      },
    });
    const entry = idx.stores.get("billa")!;
    expect(indexHasValidPrices(entry, now)).toBe(true);
    expect(indexHasValidPrices(entry, new Date("2026-12-30T12:00:00Z"))).toBe(false);
    expect(countDropPercent(entry)).toBe(40);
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
  it("liest lose Ware rückwärtskompatibel und weist falsche Referenzmengen zurück", () => {
    const row = ["banana", "Bananen", "", 159, 0, 1000, "g", 159, "", "", "", "", "", "Obst & Gemüse > Obst", true];
    const raw = { store: "billa", source: "Test", fetchedAt: now.toISOString(), items: [row] };
    expect(parseStoreFile(raw).products[0].soldByWeight).toBe(true);
    for (const [index, value] of [[5, 500], [6, "stk"], [7, 80], [14, "true"]] as const) {
      const bad = [...row]; bad[index] = value;
      expect(() => parseStoreFile({ ...raw, items: [bad] })).toThrow();
    }
    expect(parseStoreFile({ ...raw, items: [row.slice(0, 14)] }).products[0].soldByWeight).toBe(false);
  });
  it("schätzt zwei kg lose Ware und erhält feste Packungen und gespeicherte Mengen", () => {
    const bananas = product({ name: "Bananen", category: "Obst & Gemüse > Obst", unit: "g", quantity: 1000, price: 159, unitPrice: 159, soldByWeight: true });
    const comparison = compareItem({ ...item, term: "Bananen", count: 2 }, [markets[0]], data([bananas], []), now);
    expect(splitList([comparison], markets).total).toBe(318);
    expect(purchaseQuantityLabel(bananas, 2)).toBe("2 kg");
    expect(quantityLabel(bananas)).toContain("Preisbasis 1 kg");
    expect(purchaseQuantityLabel(product(), 2)).toBe("2 ×");
    expect(quantityLabel(product())).toBe("1 l");
    vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ selectedMarkets: ["billa"], activeListId: "l", lists: [{ id: "l", name: "Alt", updatedAt: now.toISOString(), items: [{ ...item, term: "Bananen", count: 2, checked: true }] }] }) });
    expect(loadState().lists[0].items[0]).toMatchObject({ count: 2, checked: true });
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
