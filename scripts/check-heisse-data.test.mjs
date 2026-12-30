import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHeisseData, HEISSE_MARKETS } from "./check-heisse-data.mjs";

const product = (extra = {}) => ({ store: "billa", id: "1", name: "Milch", price: 1.5, quantity: 1, unit: "l", priceHistory: [{ date: "2026-12-29", price: 1.5 }], ...extra });
const row = ["1", "Milch", "", 150, 0, 1000, "ml", 150, "", "", ""];
const direct = (items = [row]) => ({ store: "billa", fetchedAt: "2026-12-30T00:00:00Z", items });

test("Erfasst alle Projektmärkte getrennt; Preisänderung ist keine neue Preisprüfung", () => {
  const report = checkHeisseData([product(), product({ store: "spar", unavailable: true }), product({ store: "mpreis", unavailable: true })], direct());
  assert.equal(Object.keys(report.stores).length, 14);
  assert.equal(report.stores.spar.products, 1);
  assert.equal(report.stores.spar.notMarkedUnavailable, 0);
  assert.equal(report.stores.spar.latestPriceChange, "2026-12-29");
  assert.equal(report.stores.lidl.products, 0);
  assert.equal(report.stores.dmDe.country, "DE");
  assert.equal(report.stores.sparSi.country, "SI");
  assert.equal(report.fetchedAt, undefined);
  assert.equal(report.items, undefined);
  assert.match(report.note, /Keine Preise übernommen/);
  assert.deepEqual(Object.keys(HEISSE_MARKETS).filter((k) => HEISSE_MARKETS[k] === "AT").sort(), ["billa", "bipa", "dm", "hofer", "lidl", "mpreis", "mueller", "penny", "spar", "unimarkt"]);
});
test("Vergleicht nur gleiche BILLA-ID und Packung und übernimmt keine günstigere Quelle", () => {
  const report = checkHeisseData([product({ price: 1.25 }), product({ store: "mpreis", price: .5 }), product({ id: "other", price: .1 })], direct());
  assert.equal(report.comparison.samePack, 1);
  assert.equal(report.comparison.samePrice, 0);
  assert.equal(report.comparison.differentPrice, 1);
  assert.deepEqual(report.comparison.examples, [{ id: "1", name: "Milch", exportCents: 125, directCents: 150 }]);
  assert.equal(row[3], 150);
  assert.equal(checkHeisseData([product()], direct()).comparison.samePrice, 1);
});
test("Unverfügbare, bedingte, gewichtete und ungleiche Packungen werden nicht preislich verglichen", () => {
  for (const extra of [{ unavailable: true }, { isWeighted: true }, { quantity: 2 }, { unit: "stk" }, { unit: "unknown" }, { price: NaN }, { quantity: -1 }]) {
    assert.equal(checkHeisseData([product(extra)], direct()).comparison.samePack, 0);
  }
  const conditional = [...row]; conditional[8] = "ab 2 Packungen";
  const report = checkHeisseData([product({ price: .99 })], direct([conditional]));
  assert.equal(report.comparison.conditionalSkipped, 1);
  assert.equal(report.comparison.samePack, 0);
  const weighted = [...row]; weighted[14] = true;
  assert.equal(checkHeisseData([product()], direct([weighted])).comparison.samePack, 0);
});
test("Geänderte Struktur, doppelte Identitäten und ungültige Daten brechen die Quellenprüfung ab", () => {
  for (const items of [[], {}, [null], [product({ store: "newstore" })], [product(), product()], [product({ unavailable: "false" })], [product({ priceHistory: [{ date: "2026-02-30" }] })]]) {
    assert.throws(() => checkHeisseData(items, direct()));
  }
  assert.throws(() => checkHeisseData([product()], { store: "penny", items: [] }));
});
