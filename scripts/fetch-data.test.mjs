import { test } from "node:test";
import assert from "node:assert/strict";
import { mapRewe, mapBillaPlus, fetchBillaPlusCatalog, getBody, summarizeValidRanges, updateIndex } from "./fetch-data.mjs";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const item = (price, extra = {}) => ({ sku: "1", name: "Milch", amount: "1", volumeLabelShort: "liter", published: true,
  price: { baseUnitShort: "l", basePriceFactor: "1", ...price }, ...extra });
test("HTTP-Schutz und lange Retry-After-Vorgaben beenden den Abruf ohne weitere Anfragen", async () => {
  const original = globalThis.fetch;
  try {
    for (const status of [401, 403, 404, 429]) {
      let calls = 0;
      globalThis.fetch = async () => { calls++; return new Response("", { status, headers: { "retry-after": "120" } }); };
      await assert.rejects(getBody("https://example.invalid")); assert.equal(calls, 1);
      if (status === 429) {
        await assert.rejects(getBody("https://example.invalid/andere-kategorie"), /Ratenbegrenzung/);
        assert.equal(calls, 1);
      }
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

test("PLUS: gedruckter Grundpreis bestätigt den Einzelpreis, Tagesgrenze verlängert keine Aktion", () => {
  const now = new Date("2026-12-30T12:00Z"), p = item({ regular: { value: 199, perStandardizedQuantity: 199 }, validityEnd: "2027-01-05" });
  assert.equal(mapBillaPlus(p, now)[12], "2026-12-30");
  for (const extra of [{ validityStart: "2026-12-31" }, { validityEnd: "2026-12-29" }, { validityEnd: "unbekannt" }, { validityEnd: "2026-02-30" }, { validityEnd: false }, { basePriceFactor: true }, { basePriceFactor: "?" }, { regular: { value: 199, perStandardizedQuantity: 999 } }]) assert.equal(mapBillaPlus({ ...p, price: { ...p.price, ...extra } }, now), null);
  const conditional = item({ regular: { value: 99, promotionType: "FROM", promotionText: "ab 2", perStandardizedQuantity: 99 }, standard: { value: 149, perStandardizedQuantity: 149 } });
  assert.equal(mapBillaPlus(conditional, now)[3], 149);
  conditional.price.standard.perStandardizedQuantity = 99;
  assert.equal(mapBillaPlus(conditional, now), null);
});

test("PLUS: offizieller Abholmarkt wird validiert und auf jeder Katalogseite verwendet", async () => {
  const branch = { storeId: "00-1400", subBrand: "Billa Plus", country: "AT", city: "Wien", zip: "1140", street: "Huetteldorfer Strasse 112", features: ["PickupAvailable"] };
  const resultPage = (offset, total = 501) => {
    const count = offset === 0 ? 500 : 1;
    return { offset, count, total, isTotalTruncated: false, results: Array.from({ length: count }, (_, i) => item({ regular: { value: 199, perStandardizedQuantity: 199 } }, { sku: `00-${offset + i}` })) };
  };
  const calls = [];
  const rows = await fetchBillaPlusCatalog(async (url) => {
    calls.push(url);
    if (url.endsWith("/api/stores")) return [branch];
    const u = new URL(url); assert.equal(u.searchParams.get("storeId"), "00-1400");
    return resultPage(Number(u.searchParams.get("page")) * 500);
  });
  assert.equal(calls.length, 3); assert.equal(rows.length, 501); assert.equal(new Set(rows.map((r) => r[0])).size, 501);
  await assert.rejects(fetchBillaPlusCatalog(async () => [{ ...branch, subBrand: "Billa" }]), /Referenz-Abholmarkt/);
  await assert.rejects(fetchBillaPlusCatalog(async (url) => url.endsWith("/api/stores") ? [branch] : new URL(url).searchParams.get("page") === "0" ? resultPage(0) : resultPage(500, 502)), /Unvollständiger/);
  await assert.rejects(fetchBillaPlusCatalog(async (url) => url.endsWith("/api/stores") ? [branch] : { results: [], total: 100, offset: 0, count: 0, isTotalTruncated: true }), /Unvollständiger/);
});

test("JSON-Abrufe erlauben allgemeine Antworttypen, lesen aber weiterhin nur JSON", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (_, options) => {
      assert.equal(options.headers.Accept, "application/json, */*");
      assert(options.signal);
      return new Response('{"numFound":1}');
    };
    assert.deepEqual(await getBody("https://json.example.invalid"), {numFound:1});
  } finally { globalThis.fetch = original; }
});

test("Index-Überwachung erfasst Gültigkeitsbereiche, Vorbestand und letzten Fehler", async () => {
  assert.deepEqual(summarizeValidRanges([["1", "", "", 100, 0, 1000, "ml", 100, "", "", "", "2026-12-30", "2026-12-30"], ["2", "", "", 100, 0, 1000, "ml", 100, "", "", "", "", ""]]), [["", ""], ["2026-12-30", "2026-12-30"]]);
  const dir = await mkdtemp(path.join(os.tmpdir(), "wasundwo-idx-"));
  try {
    await writeFile(path.join(dir, "billa.json"), JSON.stringify({ store: "billa", source: "BILLA", fetchedAt: "2026-12-30T04:00:00.000Z", items: [["1", "Milch", "", 100, 0, 1000, "ml", 100, "", "", "", "", ""]] }));
    const first = await updateIndex(dir, { billa: { at: "2026-12-30T04:00:00.000Z", error: "" } });
    assert.equal(first.stores.billa.count, 1);
    assert.equal(first.stores.billa.lastError, "");
    const second = await updateIndex(dir, { billa: { at: "2026-12-30T05:00:00.000Z", error: "HTTP 503" } });
    assert.equal(second.stores.billa.count, 1);
    assert.equal(second.stores.billa.lastError, "HTTP 503");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
