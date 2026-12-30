import { test } from "node:test";
import assert from "node:assert/strict";
import { readMpreis, mapMpreis, readBipa, mapBipa, mapDm, fetchDm, fetchMpreis, fetchBipa } from "./shop-data.mjs";

const mpreis = { id: "241651", name: "Haltbarmilch", brand: "Jeden Tag", slug: "jeden-tag-milch-241651", priceMarketId: "8450", inStock: true, packagingUnit: "1000ml", categoryLabels: ["Lebensmittel", "Milch"],
  mixins: { productCustomAttributes: { weightDependent: false } }, price: { amount: .94, currency: "EUR", promotionType: "Immer günstig", originalPriceObject: { attributes: { type: "REGULAR_PRICE" }, promotionType: "Immer günstig", effective: .94 } } };
const mpreisPage = (products, extra = {}) => `window.__INITIAL_STATE__ = ${JSON.stringify(JSON.stringify({ user: { userMarket: null }, shop: { _product: products }, ...extra }))}; unexpectedCode();`;
const bipa = { productId: "B3-1", productName: "Quellwasser Still", c_brand: "Test", c_inhalt: "0.3 Liter", c_displayedPrice: .79, c_basePrice: "1 l 2,63", orderable: true, c_availability: 2, c_onlineOnly: false, c_online_only: false, c_minOrderQuantity: 1, c_category: "ernaehrung-getraenke-mineralwasser", c_priceInfo: JSON.stringify({ colorCode: "S", werbekennzeichen: "N", loyaltyPointsCost: null }) };
const bipaUrl = "https://www.bipa.at/p/quellwasser/B3-1";
const bipaPage = (hits, extra = {}) => `<script id="mobify-data">${JSON.stringify({ __PRELOADED_STATE__: { __reactQuery: { queries: [{ queryKey: ["smart-page", "AT", "de-AT", "EUR"], state: { data: { statusCode: 200, pageProps: { productSearchResult: { hits, offset: 0, total: hits.length, ...extra } } } } }] } } })}</script>`;
const dm = { dan: 1, title: "Milch, 1 l", brandName: "dmBio", tileData: { self: "/p/d/1/milch", price: { price: { current: { value: "1,55 €" } }, prefix: "Einzelpreis", tileInfos: ["1 l (1,55 € je 1 l)"] }, trackingData: { price: 1.55, currency: "EUR", categories: ["Milch"] } } };

test("MPREIS: JSON statt Ausführung, regulärer Standardpreis und explizite Packung", () => {
  assert.equal(readMpreis(mpreisPage({ p: mpreis }))[0].id, mpreis.id);
  const p = mapMpreis(mpreis); assert.equal(p[3], 94); assert.equal(p[5], 1000); assert.equal(p[7], 94);
  for (const extra of [{ priceMarketId: "other" }, { inStock: false }, { packagingUnit: "500-750ml" }, { mixins: {} }, { price: { ...mpreis.price, promotionType: "Nur mit App" } }]) assert.equal(mapMpreis({ ...mpreis, ...extra }), null);
  assert.throws(() => readMpreis(mpreisPage({}, { user: { userMarket: { id: "other" } } })));
  assert.throws(() => readMpreis("window.__INITIAL_STATE__ = code();"));
});
test("dm: österreichischer Einzelpreis, Packung und gedruckter Grundpreis müssen übereinstimmen", () => {
  const p = mapDm(dm); assert.equal(p[3], 155); assert.equal(p[6], "ml"); assert.equal(p[7], 155); assert.match(p[10], /^https:\/\/www.dm.at\//);
  for (const extra of [{ trackingData: { ...dm.tileData.trackingData, currency: "USD" } }, { self: "/p/d/2/milch" }, { price: { ...dm.tileData.price, prefix: "ab 2" } }, { price: { ...dm.tileData.price, tileInfos: ["500 ml (1,55 € je 1 l)"] } }, { eyecatchers: [{ alt: "Nur Online" }] }]) assert.equal(mapDm({ ...dm, tileData: { ...dm.tileData, ...extra } }), null);
});
test("BIPA: keine Online-only-, Karten-, Aktions- oder Mehrkaufpreise; Haushalt, Baby und Tier erlaubt", () => {
  const p = mapBipa(bipa, bipaUrl); assert.equal(p[3], 79); assert.equal(p[5], 300); assert.equal(p[7], 263);
  assert.ok(mapBipa({ ...bipa, c_category: "haushalt-putzenreinigen" }, bipaUrl));
  assert.ok(mapBipa({ ...bipa, c_category: "babykind-babynahrung" }, bipaUrl));
  assert.ok(mapBipa({ ...bipa, c_category: "tier-hund-hundefutter" }, bipaUrl));
  assert.equal(mapBipa({ ...bipa, c_category: "make-up-lippen" }, bipaUrl), null);
  assert.equal(readBipa(bipaPage([bipa])).length, 1);
  for (const extra of [{ c_onlineOnly: true }, { c_insteadPrice: 1.19 }, { c_minOrderQuantity: 2 }, { c_effectivePriceBadges: ["jö Preis"] }, { orderable: false }, { c_basePrice: "1 l 9,99" }, { c_priceInfo: "invalid" }]) assert.equal(mapBipa({ ...bipa, ...extra }, bipaUrl), null);
  assert.equal(mapBipa(bipa, "https://other.invalid/p/quellwasser/B3-1"), null);
  assert.throws(() => readBipa(bipaPage([bipa], { offset: 24 })));
  assert.throws(() => readBipa(bipaPage([bipa]).replace('"AT"', '"DE"')));
});
test("dm-Preisbänder: vollständige Abfrage (Ernährung & Baby) und konsistente Überschneidungen", async () => {
  const calls = [];
  const out = await fetchDm(async (url) => { calls.push(url); return { count: 1, products: [dm] }; });
  assert.equal(calls.length, 6);
  assert.ok(calls.every((url) => url.includes("/at/") && (url.includes("040000") || url.includes("050000"))));
  assert.equal(out.length, 1);
  await assert.rejects(fetchDm(async () => ({ count: 1001, products: [dm] })), /Unvollständiger/);
});
test("Kategorieimporte stoppen bei fehlenden Seiten statt einen Teilabruf als neu zu speichern", async () => {
  await assert.rejects(fetchMpreis(async (url) => url.endsWith(".at/") ? '<a href="/shop/c/lebensmittel/milch-1">Milch</a>' : Promise.reject(new Error("offline"))), /offline/);
  await assert.rejects(fetchBipa(async (url) => {
    for (const s of ["ernaehrung", "haushalt", "baby-und-kind", "tier"]) if (url.endsWith(`/c/${s}`)) return `<a href="/c/${s}/test">Test</a>`;
    return Promise.reject(new Error("HTTP 403"));
  }), /403/);
});
test("MPREIS folgt auch tieferen verlinkten Kategorien, statt bei den ersten Treffern zu bleiben", async () => {
  const parent = "/shop/c/lebensmittel/milch-1", child = "/shop/c/lebensmittel/milch/haltbar-2";
  const calls = [];
  const result = await fetchMpreis(async (url) => {
    calls.push(url);
    if (url.endsWith(".at/")) return `<a href="${parent}">Milch</a>`;
    if (url.endsWith(parent)) return mpreisPage({ p: mpreis }) + `<a href="${child}">Haltbar</a>`;
    if (url.endsWith(child)) return mpreisPage({ p: { ...mpreis, id: "2", slug: "magermilch-2", name: "Magermilch" } });
    throw new Error("Unerwartete Adresse");
  });
  assert.equal(calls.length, 3); assert.equal(result.length, 2);
});
