import { test } from "node:test";
import assert from "node:assert/strict";
import { mapRewe, getBody } from "./fetch-data.mjs";
const item = (price, extra = {}) => ({ sku: "1", name: "Milch", amount: "1", volumeLabelShort: "liter", published: true,
  price: { baseUnitShort: "l", basePriceFactor: "1", ...price }, ...extra });
test("HTTP-Schutz und lange Retry-After-Vorgaben beenden den Abruf ohne weitere Anfragen", async () => {
  const original = globalThis.fetch;
  try {
    for (const status of [401, 403, 404, 429]) {
      let calls = 0;
      globalThis.fetch = async () => { calls++; return new Response("", { status, headers: { "retry-after": "120" } }); };
      await assert.rejects(getBody("https://example.invalid")); assert.equal(calls, 1);
    }
  } finally { globalThis.fetch = original; }
});
test("Mehrkauf ist Hinweis; Vergleich verwendet den Einzelpreis und Gültigkeit", () => {
  const r = mapRewe(item({ regular: { value: 100, perStandardizedQuantity: 100, promotionType: "PER_SET_OF", promotionText: "bei 2 Packungen" }, standard: { value: 150, perStandardizedQuantity: 150 }, validityStart: "2026-12-24", validityEnd: "2026-12-30" }), "https://shop.billa.at");
  assert.equal(r[3], 150); assert.equal(r[7], 150); assert.match(r[8], /bei 2 Packungen/); assert.equal(r[12], "2026-12-30");
});
test("Mehrkauf ohne Normalpreis und Gewichtsartikel ohne Mengenlogik werden übersprungen", () => {
  assert.equal(mapRewe(item({ regular: { value: 100, promotionType: "PER_SET_OF" } }), "https://shop.billa.at"), null);
  assert.equal(mapRewe(item({ regular: { value: 100 } }, { weightArticle: true }), "https://shop.billa.at"), null);
});
test("Unbekannte oder ungültige Mengeneinheiten werden nicht zu Stückpreisen umgedeutet", () => {
  assert.equal(mapRewe(item({ regular: { value: 100 } }, { volumeLabelShort: "m" }), "https://shop.billa.at"), null);
  assert.equal(mapRewe(item({ regular: { value: 100 } }, { amount: "?" }), "https://shop.billa.at"), null);
});
test("Normale Packung mit Grundpreis wird übernommen", () => {
  const r = mapRewe(item({ regular: { value: 199 } }, { amount: "500", volumeLabelShort: "g" }), "https://shop.billa.at");
  assert.equal(r[5], 500); assert.equal(r[6], "g"); assert.equal(r[7], 398);
});
test("Lose Ware verwendet einen bestätigten Kilopreis statt einer erfundenen Packung", () => {
  const p = item({ baseUnitShort: "kg", regular: { value: 80, perStandardizedQuantity: 159 } }, { weightArticle: true, amount: ".5", volumeLabelShort: "kg" });
  const r = mapRewe(p, "https://shop.billa.at");
  assert.equal(r[3], 159); assert.equal(r[5], 1000); assert.equal(r[6], "g"); assert.equal(r[7], 159); assert.equal(r[14], true);
  assert.equal(mapRewe({ ...p, weightPieceArticle: true }, "https://shop.billa.at"), null);
  assert.equal(mapRewe({ ...p, price: { ...p.price, basePriceFactor: "100" } }, "https://shop.billa.at"), null);
  assert.equal(mapRewe({ ...p, price: { ...p.price, basePriceFactor: true } }, "https://shop.billa.at"), null);
  const conditional = mapRewe({ ...p, price: { ...p.price, regular: { value: 49, promotionType: "PER_SET_OF", perStandardizedQuantity: 99 }, standard: { value: 80, perStandardizedQuantity: 159 } } }, "https://shop.billa.at");
  assert.equal(conditional[3], 159);
});
