import { expect, it } from "vitest";
import { search } from "./compare";
import { parseStoreFile } from "./data";

function find(term: string, rows: [string, string, string?][]) {
  const data = parseStoreFile({ store: "test", source: "Test", fetchedAt: "2026-12-30T12:00Z", items: rows.map(([id, name, category]) => [id, name, "", 100, 0, 1000, "ml", 100, "", "", "", "", "", category ?? "Milchprodukte > Milch"]) });
  return search(term, data).map((hit) => hit.product.id);
}
it("gewöhnliche Milch schließt Pflanzenmilch und Mischgetränke selbst in einer Milch-Kategorie aus", () => {
  expect(find("Milch", [["cow", "Vollmilch 3,5%"], ["oat", "Hafermilch"], ["mix", "Hafer & Milch"], ["sour", "Acidophilus Milch"], ["soy", "Sojamilch"], ["choc", "Vollmilch Kakao"], ["powder", "Milchpulver"]])).toEqual(["cow"]);
});
it("Hafermilch und Haferdrink finden dieselben Getränke, keine Kuhmilch oder Hafer-Lebensmittel", () => {
  const rows: [string, string, string?][] = [["oat", "Oatly Haferdrink Bio", "Milchalternativen > Hafer"], ["split", "Hafer Glutenfrei Drink", "Getränke"], ["cow", "Vollmilch"], ["mix", "Hafer & Milch"], ["cream", "Hafer Kochcreme", "Milchalternativen"], ["dessert", "Haferdrink Pudding", "Milchalternativen"], ["soy", "Sojadrink", "Milchalternativen"]];
  for (const term of ["Hafermilch", "Haferdrink", "Hafer Drink"]) expect(find(term, rows)).toEqual(["oat", "split"]);
  expect(find("Bio Hafermilch", rows)).toEqual(["oat"]);
});
it("Frischmilch braucht einen ausdrücklichen Frischehinweis; Vollmilch allein reicht nicht", () => {
  expect(find("Frischmilch", [["fresh", "Vollmilch länger frisch"], ["unknown", "Vollmilch"], ["brand", "Frischli Vollmilch"], ["hay", "Heumilch"], ["uht", "Haltbare Vollmilch"]])).toEqual(["fresh"]);
});
it("Fettgehalt, Bio, Laktosefreiheit und zusätzliche Marke bleiben verbindlich", () => {
  const rows: [string, string][] = [["match", "Bio Nöm Vollmilch laktosefrei 3,5%"], ["fat", "Bio Nöm Milch laktosefrei 1,5%"], ["lactose", "Bio Nöm Vollmilch 3,5%"], ["brand", "Bio Vollmilch laktosefrei 3,5%"], ["bio", "Nöm Vollmilch laktosefrei 3,5%"]];
  expect(find("Bio Nöm Vollmilch laktosefrei 3,5%", rows)).toEqual(["match"]);
  expect(find("Bio Nöm Vollmilch ohne Laktose 3,5%", rows)).toEqual(["match"]);
  expect(find("Bio-Nöm Vollmilch laktosefrei 3,5%", rows)).toEqual(["match"]);
  expect(find("Bio Nöm Vollmilch laktosefrei 0,5%", rows)).toEqual([]);
});
it("H-Milch und L-Free werden auch mit getrennten Wörtern verstanden", () => {
  expect(find("H Milch L-Free", [["yes", "L-Free Haltbare Milch 1,5%"], ["fresh", "L-Free Milch länger frisch"], ["lactose", "Haltbare Milch"]])).toEqual(["yes"]);
});
