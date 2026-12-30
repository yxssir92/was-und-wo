import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePack, readNuxtProducts, mapHofer, mapLidl, fetchHofer } from "./catalog-data.mjs";

test("Packungen: Mengen und Mehrfachpackungen, keine geratenen Größen", () => {
  assert.deepEqual(parsePack("1 l per Stück"), { quantity: 1000, unit: "ml" });
  assert.deepEqual(parsePack("Je 6 x 1,5 l"), { quantity: 9000, unit: "ml" });
  assert.deepEqual(parsePack("Ab 3 Stk. je 180 g (Einzeln = 0.99)"), { quantity: 180, unit: "g" });
  assert.deepEqual(parsePack("10 Stück"), { quantity: 10, unit: "stk" });
  assert.equal(parsePack("per Stück"), null);
  assert.equal(parsePack("450–500 g"), null);
  assert.equal(parsePack("250 g oder 500 g"), null);
});
test("Nuxt-Verweise werden als Daten gelesen, ungültige Verweise abgewiesen", () => {
  const html = '<script id="__NUXT_DATA__" type="application/json">[{"sku":1,"price":2,"name":3},"123",{"amount":4},"Milch",132]</script>';
  const found = readNuxtProducts(html, "hofer");
  assert.equal(found[0].price.amount, 132);
  assert.equal(found[0].name, "Milch");
  assert.throws(() => readNuxtProducts('<script id="__NUXT_DATA__">[{"sku":99,"price":1},1]</script>', "hofer"));
  assert.throws(() => readNuxtProducts("Fehlerseite ohne Daten", "hofer"));
});
test("HOFER: Centpreise, explizite Packung, kein unbekannter Stückpreis für Milch", () => {
  const p = { sku: "106876", name: "Vollmilch", brandName: "MILSANI", urlSlugText: "milsani-vollmilch", sellingSize: "1 l per Stück", price: { amount: 132, amountRelevant: 132, currencyCode: "EUR" }, categories: [{ name: "Milchprodukte" }] };
  assert.equal(mapHofer(p)[3], 132);
  assert.equal(mapHofer(p)[7], 132);
  assert.equal(mapHofer({ ...p, sellingSize: "per Stück" }), null);
  assert.equal(mapHofer({ ...p, isRandomWeight: true }), null);
});
test("HOFER: Kategorien ohne Unterkategorien und Dauerpreis-Seite werden ebenfalls gelesen", async () => {
  const paths = [
    "/produkte/milchprodukte/k/1",
    "/produkte/milchprodukte/milch-und-milchgetraenke/k/2",
    "/produkte/fisch-und-meeresfruechte/k/3",
    "/produkte/hofer-preis-dauerhaft-guenstiger/k/4",
  ];
  const calls = [];
  const rows = await fetchHofer(async (url) => {
    calls.push(url);
    if (url === "https://www.hofer.at/produkte") return paths.map((p) => `<a href="${p}">Kategorie</a>`).join("");
    const sku = url.split("/").at(-1);
    const values = [{ sku: 1, name: 2, urlSlugText: 3, sellingSize: 4, price: 5, categories: 8 }, sku, "Testprodukt", "testprodukt", "250 g", { amount: 6, currencyCode: 7 }, 199, "EUR", []];
    return `<script id="__NUXT_DATA__">${JSON.stringify(values)}</script>`;
  });
  assert.deepEqual(rows.map((r) => r[0]), ["2", "3", "4"]);
  assert.equal(calls.includes("https://www.hofer.at" + paths[0]), false);
});
function lidl(price = {}) {
  return { productId: 1, title: "Milch", canonicalUrl: "/p/milch/p1", category: "Food", store: true, storeStartDate: 1798412400, storeEndDate: 1798585199,
    regionsV2: { a: { regionPriceId: "same", status: "ONLINE" }, b: { regionPriceId: "same", status: "ONLINE" } },
    regionsPrices: { same: { currentPrice: { price: .99, currencyCode: "EUR", packaging: { text: "Je 1 l" }, startDate: "2026-12-25T10:00:00Z", endDate: "2027-01-05T22:59:59Z", ...price } } } };
}
test("LIDL: Angebotszeitraum ist Schnittmenge von Preis- und Filialzeitraum", () => {
  const row = mapLidl(lidl()); assert.equal(row[11], "2026-12-28"); assert.equal(row[12], "2026-12-29");
});
test("LIDL: Mehrkauf setzt den expliziten Einzelpreis an, Karte allein reicht nicht", () => {
  const row = mapLidl(lidl({ packaging: { text: "Ab 3 Stk. je 180 g (Einzeln = 1.49)" } }));
  assert.equal(row[3], 149); assert.equal(row[5], 180); assert.match(row[8], /Ab 3/);
  assert.equal(mapLidl(lidl({ packaging: { text: "Ab 3 Stk. je 180 g" } })), null);
  const onlyCard = lidl(); onlyCard.regionsPrices.same = { currentLidlPlusPrice: { price: .59 } }; assert.equal(mapLidl(onlyCard), null);
});
test("LIDL: verschiedene Regionalpreise und unklare Varianten werden ausgelassen", () => {
  const p = lidl(); p.regionsV2.b.regionPriceId = "other"; assert.equal(mapLidl(p), null);
  assert.equal(mapLidl(lidl({ variantsHaveDifferentPrices: true })), null);
  assert.equal(mapLidl(lidl({ endDate: "unbekannt" })), null);
});
