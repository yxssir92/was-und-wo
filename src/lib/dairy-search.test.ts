import { expect, it } from "vitest";
import { search, compareItem } from "./compare";
import { parseStoreFile } from "./data";
import { productAttributeTags } from "./categories";

const now = new Date("2026-12-30T12:00Z");
type Row = [string, string, string, string?];
function store(rows: Row[]) {
  return parseStoreFile({ store: "test", source: "Test", fetchedAt: now.toISOString(), items: rows.map(([id, name, category, brand]) => [id, name, brand ?? "", 150, 0, 250, "g", 600, "", "", "", "", "", category]) });
}
const yogurt: Row[] = [
  ["plain", "Joghurt Natur", "Milchprodukte > Joghurt > Natur"],
  ["cat", "Joghurt gerührt 3,6%", "Milchprodukte > Joghurt > Natur"],
  ["fruit", "Joghurt Erdbeere", "Milchprodukte > Joghurt > Fruchtjoghurt"],
  ["vanilla", "Fruchtjoghurt Vanille", "Milchprodukte > Fruchtjoghurt und Desserts"],
  ["crunch", "Natur & Knusper Joghurt", "Milchprodukte > Naturjoghurt"],
  ["berry", "Heidelbeer Hafer Natur-Joghurt", "Milchprodukte > Joghurt & Topfen"],
  ["plant", "Sojajoghurt Natur", "Milchprodukte > Joghurt"],
  ["cake", "Joghurttorte", "Brot & Gebäck > Konditorei"],
  ["choc", "Erdbeer Joghurt Schokolade", "Süßes > Tafelschokolade"],
  ["pudding", "Protein Pudding", "Milchprodukte > Fruchtjoghurt und Desserts"],
  ["kefir", "Kefir mild zum Löffeln", "Milchprodukte > Naturjoghurt"],
  ["skyr", "Skyr Natur", "Milchprodukte > Naturjoghurt"],
  ["apple", "Joghurt Apfel", "Milchprodukte > Naturjoghurt"],
];
it("Naturjoghurt versteht beide Wortstellungen und schließt Früchte, Knusper und Pflanzenalternativen aus", () => {
  for (const term of ["Naturjoghurt", "Joghurt Natur", "Natur-Joghurt", "Naturyogurt", "Naturjogurt"]) expect(search(term, store(yogurt)).map(h => h.product.id)).toEqual(["plain", "cat"]);
});
it("Fruchtjoghurt findet Fruchtjoghurt nach Namen, grenzt Vanille ab und lässt Dessert-Produkte weg", () => {
  expect(search("Fruchtjoghurt", store(yogurt)).map(h => h.product.id)).toEqual(["fruit", "berry", "apple"]);
  const ids = search("Joghurt", store(yogurt)).map(h => h.product.id);
  for (const id of ["cake", "choc", "plant", "pudding", "kefir", "skyr"]) expect(ids).not.toContain(id);
  expect(search("Joghurt Erdbeere", store(yogurt)).map(h => h.product.id)).toEqual(["fruit"]);
});
it("Bio, Laktosefreiheit, Prozentangaben, Marken und Einkaufsmenge werden zusammen berücksichtigt", () => {
  const data = store([
    ["yes", "Bio Naturjoghurt laktosefrei 1,5%", "Milchprodukte > Joghurt", "Nöm"],
    ["fat", "Bio Naturjoghurt laktosefrei 3,5%", "Milchprodukte > Joghurt", "Nöm"],
    ["lf", "Bio Naturjoghurt 1,5%", "Milchprodukte > Joghurt", "Nöm"],
    ["brand", "Bio Naturjoghurt laktosefrei 1,5%", "Milchprodukte > Joghurt", "Andere"],
  ]);
  expect(search("500 g Bio Nöm Naturjoghurt ohne Laktose 1,5%", data).map(h => h.product.id)).toEqual(["yes"]);
  const result = compareItem({id:"i",term:"500 g Bio Nöm Naturjoghurt ohne Laktose 1,5%",count:1}, [{id:"test",name:"Test",dataKey:"test",color:"green"}],new Map([["test",data]]),now);
  expect(result.offers.get("test")?.purchaseTotal).toBe(300);
  expect(search("Joghurt ohne Zucker",store([["sugar","Joghurt mit Zucker","Milchprodukte > Joghurt"]]))).toEqual([]);
});
const cheese: Row[] = [
  ["gouda", "Holländischer Gouda", "Milchprodukte > Käse und Aufstriche"],
  ["fresh", "Frischkäse Natur", "Kühlwaren > Käse > Frischkäse"],
  ["herbs", "Frischkäse Kräuter", "Kühlwaren > Käse > Frischkäse", "SPAR Natur*pur"],
  ["mozz", "Mozzarella Minis", "Kühlwaren > Käse > Feta & Mozzarella"],
  ["mix", "Gouda & Bergkäse Snack", "Milchprodukte > Käse > Schnittkäse"],
  ["pizza", "Pizza Mozzarella", "Tiefkühl > Pizza"],
  ["pockets", "Frischkäse Taschen", "Käse > Fertiggerichte"],
  ["plant", "Veganer Gouda", "Rein pflanzlich > Käse"],
  ["alt", "Gouda Alternative", "Kühlwaren > Käse > Käse-Alternativen"],
  ["processed", "Schmelzkäse Gouda", "Kühlwaren > Käse > Schmelzkäse"],
  ["hummus", "Hummus", "Milchprodukte > Käse und Aufstriche"],
];
it("Gouda, Frischkäse und Mozzarella bleiben getrennt, keine Fertiggerichte oder Gouda-Mischungen", () => {
  for(const [term, ids] of [["Gouda",["gouda"]],["Frischkäse",["fresh","herbs"]],["Mozzarella",["mozz"]],["Frischkäse Natur",["fresh"]]] as const) expect(search(term,store(cheese)).map(h=>h.product.id)).toEqual(ids);
  expect(search("Käse",store(cheese)).map(h=>h.product.id)).toEqual(["gouda","fresh","herbs","mozz","mix","processed"]);
  expect(search("Pizza Mozzarella",store(cheese)).map(h=>h.product.id)).toEqual(["pizza"]);
});
it("Heumilch-Gouda bleibt Käse und erhält keine falsche normale Fettangabe aus F.i.T.", () => {
  const data = store([["g", "Bio-Gouda aus Heumilch 45% F.i.T.", "Milchprodukte > Käse > Schnittkäse"]]);
  expect(search("Bio Heumilch Gouda 45%",data)).toHaveLength(1);
  expect(search("Bio Heumilch Gouda 45% F.i.T.",data)).toHaveLength(1);
  expect(productAttributeTags(data.products[0])).not.toContain("45 % Fett");
});
