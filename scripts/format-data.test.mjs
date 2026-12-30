import { test } from "node:test";
import assert from "node:assert/strict";
import { mapSpar, fetchSparCatalog, SPAR_BRANCHES } from "./format-data.mjs";

const now = new Date("2026-12-30T12:00:00Z");
const milk = () => ({ id: "AT4813538", masterValues: { productId: "4813538", name1: "S-BUDGET", name2: "Haltbare Magermilch", name3: "1 L", slug: "s-budget-haltbare-magermilch-p4813538", customerRelevant: "true", preorderable: false,
  geoInformation: [{ market: "4110", geoValues: { available: true, _ff_available: true, last_imported_price: "2026-12-29T23:00:10Z", calculatedPrice: .84, basePrice: .84, comparisonPrice_price: .84, comparisonPrice_quantity: 1, comparisonPrice_unit: "L", inAngebot: false, hasAktionsPrice: false, mengenRabatt: false, hasAppVoucher: false, prozentRabatt: false, preorderability: false } }] } });
const map = (p) => mapSpar(p, "4110", "Milchprodukte > Milch", now);

test("SPAR: Referenzfiliale, Centpreis, Packung und Wiener Quelltag", () => {
  const row = map(milk());
  assert.deepEqual(row.slice(3, 8), [84, 0, 1000, "ml", 84]);
  assert.deepEqual(row.slice(11, 13), ["2026-12-30", "2026-12-30"]);
  assert.match(row[10], /^https:\/\/www.spar.at\/produktwelt\//);
  const p = milk(); p.masterValues.geoInformation[0].market = "8200";
  assert.throws(() => map(p), /Marktbezug/);
});
test("SPAR: keine alten, zukünftigen, fehlenden, bedingten oder nicht verfügbaren Preise", () => {
  for (const extra of [{ last_imported_price: "2026-12-28T23:00:00Z" }, { last_imported_price: "2026-12-30T14:00:00Z" }, { last_imported_price: "" }, { available: false }, { _ff_available: false }, { mengenRabatt: true }, { hasAppVoucher: true }, { inAngebot: true }, { hasAktionsPrice: true }, { prozentRabatt: true }, { preorderability: true }, { hasAppVoucher: undefined }]) {
    const p = milk(); Object.assign(p.masterValues.geoInformation[0].geoValues, extra); assert.equal(map(p), null, JSON.stringify(extra));
  }
  const p = milk(); p.masterValues.preorderable = true; assert.equal(map(p), null);
});
test("SPAR: gedruckter Grundpreis verhindert falsche Packungs-/100-g-Preise", () => {
  const p = milk(), g = p.masterValues.geoInformation[0].geoValues;
  g.comparisonPrice_price = 8.4; assert.equal(map(p), null);
  g.comparisonPrice_price = .84; p.masterValues.name3 = "per Stück"; assert.equal(map(p), null);
  p.masterValues.name3 = "1 KG"; Object.assign(g, { comparisonPrice_unit: "KG" });
  assert.equal(mapSpar(p, "4110", "Milchprodukte > Käse", now), null);
  assert.equal(mapSpar(p, "4110", "Fertiggerichte", now), null);
  assert.equal(mapSpar(p, "4110", "Obst & Gemüse", now), null);
  assert.equal(mapSpar(p, "4110", "Brot & Gebäck", now), null);
  assert.equal(mapSpar(p, "4110", "Backen > Mehl, Grieß & Co.", now)[5], 1000);
  p.masterValues.name3 = "500 G"; Object.assign(g, { calculatedPrice: 1.99, basePrice: 1.99, comparisonPrice_price: 3.98 });
  assert.equal(mapSpar(p, "4110", "Milchprodukte > Käse", now)[7], 398);
});
const shop = { id: 4110, shopTypeName: "SPAR Supermarkt", location: { address: SPAR_BRANCHES.spar.address, post: "1060", city: "Wien" }, independentMarket: false, pwIsSelectable: true, pwShowPrices: true, pwShowAvailabilities: true };
const page = (hits = [milk()], totalHits = hits.length, currentPage = 1) => ({ totalHits, hits, paging: { currentPage, pageCount: Math.ceil(totalHits / 1), hitsPerPage: 1 } });
test("SPAR: vollständige Kategorien und echte Folgeseiten, kein vorgetäuschter Teilabruf", async () => {
  let calls = 0; const categories = new Set();
  const rows = await fetchSparCatalog("spar", async (url) => {
    if (url.endsWith("/shops")) return { shop: [shop] };
    calls++;
    const u = new URL(url); categories.add(u.searchParams.get("filter")); assert.equal(u.searchParams.get("marketId"), "4110");
    const second = u.searchParams.get("page") === "2";
    const p = milk(); if (second) { p.id = "AT123"; p.masterValues.productId = "123"; p.masterValues.slug = "milch-p123"; }
    return page([p], 2, second ? 2 : 1);
  }, now);
  assert.equal(calls, 48); assert.equal(rows.length, 2);
  assert(rows[0][13].includes("Nudeln & Teigwaren"));
  for (const slug of ["fruehstueck", "backen", "beilagen", "tiefkuehlprodukte", "fertiggerichte", "essig-oel", "eier", "kaffee", "tee", "obst-gemuese", "brot-gebaeck", "suesses-salziges"]) assert(categories.has("pwCategoryIds:" + slug));
  await assert.rejects(fetchSparCatalog("spar", async (url) => url.endsWith("/shops") ? { shop: [shop] } : page([milk()], 2, 1), now), /unvollständige/);
  await assert.rejects(fetchSparCatalog("spar", async (url) => url.endsWith("/shops") ? { shop: [shop] } : { ...page(), totalHits: 2, paging: { currentPage: 1, pageCount: 1, hitsPerPage: 32 } }, now), /unvollständige/);
  await assert.rejects(fetchSparCatalog("spar", async () => ({ shop: [{ ...shop, independentMarket: true }] }), now), /Referenzfiliale/);
});

test("SPAR: Kategorienzusammenführung darf widersprüchliche Preise nicht verstecken", async () => {
  await assert.rejects(fetchSparCatalog("spar", async url => {
    if (url.endsWith("/shops")) return {shop: [shop]};
    const p = milk();
    if (new URL(url).searchParams.get("filter") === "pwCategoryIds:butter") {
      Object.assign(p.masterValues.geoInformation[0].geoValues, {calculatedPrice:.85,basePrice:.85,comparisonPrice_price:.85});
    }
    return page([p]);
  }, now), /widersprüchlicher Preis/);
});
