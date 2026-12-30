import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePack, readNuxtProducts, mapHofer, mapLidl, fetchHofer, fetchLidl } from "./catalog-data.mjs";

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
function hoferPage(offset, sku, total = 2, onSaleDate) {
  const values = [{ sku: 1, name: 2, urlSlugText: 3, sellingSize: 4, price: 5, categories: 8 }, sku, "Testprodukt", "testprodukt", "250 g", { amount: 6, currencyCode: 7 }, 199, "EUR", [], { offset: 10, limit: 11, totalCount: 12 }, offset, 1, total];
  if (onSaleDate) { values[0].onSaleDate = values.length; values.push(onSaleDate); }
  return `<script id="__NUXT_DATA__">${JSON.stringify(values)}</script>`;
}
test("HOFER: vollständige Pagination, Tagesfreigabe und sichere Abbrüche", async () => {
  const now = new Date("2026-12-30T12:00Z");
  const rows = await fetchHofer(async (url) => url.includes("page=2") ? hoferPage(1, "2") : hoferPage(0, "1"), now);
  assert.deepEqual(rows.map(r => r[0]), ["1", "2"]);
  assert(rows.every(r => r[12] === "2026-12-30"));
  for (const date of ["2026-12-31", "2026-02-30"]) assert.deepEqual(await fetchHofer(async () => hoferPage(0, "1", 1, date), now), []);
  await assert.rejects(fetchHofer(async () => hoferPage(0, "1"), now), /unvollständiger/);
  await assert.rejects(fetchHofer(async (url) => hoferPage(url.includes("page=2") ? 1 : 0, "1"), now), /doppelte/);
  await assert.rejects(fetchHofer(async (url) => hoferPage(url.includes("page=2") ? 1 : 0, "1", url.includes("page=2") ? 3 : 2), now), /unvollständiger/);
});

function lidl(price = {}) {
  return { productId: 1, title: "Milch", canonicalUrl: "/p/milch/p1", category: "Food", store: true, storeStartDate: 1798412400, storeEndDate: 1798585199,
    regionsV2: { a: { regionPriceId: "same", status: "ONLINE" }, b: { regionPriceId: "same", status: "ONLINE" } },
    regionsPrices: { same: { currentPrice: { price: .99, currencyCode: "EUR", packaging: { text: "Je 1 l" }, startDate: "2026-12-25T10:00:00Z", endDate: "2027-01-05T22:59:59Z", ...price } } } };
}
test("LIDL: Angebotszeitraum ist Schnittmenge von Preis- und Filialzeitraum; Obst & Gemüse (F+V) enthalten, NonFood ausgeschlossen", () => {
  const row = mapLidl(lidl()); assert.equal(row[11], "2026-12-28"); assert.equal(row[12], "2026-12-29");
  assert.ok(mapLidl({ ...lidl(), category: "F+V" }));
  assert.equal(mapLidl({ ...lidl(), category: "NonFood" }), null);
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
  assert.equal(mapLidl(lidl({ endDate: false })), null);
});

test("LIDL: aktuelle Angebote, Tagesfreigabe und Paginationfehler", async () => {
  const now = new Date("2026-12-28T12:00Z");
  const p = lidl();
  const rows = await fetchLidl(async () => ({ assortment: "AT", locale: "de_AT", numFound: 1, offset: 0, items: [{ gridbox: { data: p } }] }), now);
  assert.equal(rows[0][12], "2026-12-28");
  await assert.rejects(fetchLidl(async () => ({assortment: "DE", locale: "de_DE", numFound: 1, offset: 0, items: [{gridbox:{data:p}}]}), now), /unvollständiger/);
  assert.deepEqual(await fetchLidl(async () => ({ assortment: "AT", locale: "de_AT", numFound: 1, offset: 0, items: [{ gridbox: { data: p } }] }), new Date("2026-12-30T12:00Z")), []);
  assert.deepEqual(await fetchLidl(async () => ({ assortment: "AT", locale: "de_AT", numFound: 1, offset: 0, items: [{ gridbox: { data: p } }] }), new Date("2026-12-27T12:00Z")), []);
  await assert.rejects(fetchLidl(async () => ({ assortment: "AT", locale: "de_AT", numFound: 2, offset: 0, items: [{ gridbox: { data: p } }] }), now), /unvollständiger/);
  const items = Array.from({length: 48}, (_, i) => ({gridbox: {data: {...p, productId: i + 1}}}));
  await assert.rejects(fetchLidl(async () => ({assortment: "AT", locale: "de_AT", numFound: 49, offset: 0, items}), now), /unvollständiger/);
  const calls = [];
  const result = await fetchLidl(async url => { const offset = Number(new URL(url).searchParams.get("offset")); calls.push(offset); return {assortment: "AT", locale: "de_AT", numFound: 49, offset, items: offset ? [{gridbox:{data:{...p, productId:49}}}] : items}; }, now);
  assert.equal(result.length,49); assert.deepEqual(calls,[0,48]);
});

test("LIDL: bekannte Uhrzeiten gelten auch innerhalb desselben Wiener Tages", async () => {
  const now = new Date("2026-12-28T12:00Z");
  const load = p => fetchLidl(async () => ({assortment:"AT",locale:"de_AT",numFound:1,offset:0,items:[{gridbox:{data:p}}]}), now);
  const future = lidl(); future.storeStartDate = now.getTime()/1000 + 3600;
  assert.deepEqual(await load(future), []);
  const expired = lidl(); expired.storeEndDate = now.getTime()/1000 - 3600;
  assert.deepEqual(await load(expired), []);
  const intraday = lidl(); intraday.storeEndDate = now.getTime()/1000 + 3600;
  assert.deepEqual(await load(intraday), []);
  const exclusive = lidl({endDateExclusive:now.toISOString()});
  assert.deepEqual(await load(exclusive), []);
});
