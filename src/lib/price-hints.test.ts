import { expect, it } from "vitest";
import { missingOfferMessage, offerPriceMessage } from "./markets";
import { parseStoreFile } from "./data";
import type { Market } from "./types";

const now = new Date("2026-12-30T12:00Z");
const market: Market = { id: "hofer", name: "HOFER", dataKey: "hofer", color: "blue", coverage: "teilsortiment" };
const product = (from = "", until = "") => parseStoreFile({ store: "hofer", source: "Test", fetchedAt: now.toISOString(), items: [["1", "Milch", "", 100, 0, 1000, "ml", 100, "", "", "", from, until]] }).products[0];

it("unterscheidet laufenden Download, fehlende Quelle und fehlgeschlagene Preisdatei", () => {
  expect(missingOfferMessage(market, "keine-daten", { loading: true, loadFailed: true })).toContain("werden geladen");
  expect(missingOfferMessage({ ...market, dataKey: null }, "keine-daten")).toContain("keine Preisquelle");
  expect(missingOfferMessage(market, "keine-daten", { loadFailed: true })).toContain("Seite erneut");
  expect(missingOfferMessage(market, "keine-daten")).toContain("Keine Preisdaten");
});
it("unterscheidet nicht gefunden, alten Preisstand und ungültigen Zeitraum ohne Auslistung zu behaupten", () => {
  expect(missingOfferMessage(market, "nicht-gefunden")).toContain("Teilsortiment");
  expect(missingOfferMessage(market, "nicht-gefunden")).toContain("vor Ort trotzdem erhältlich");
  expect(missingOfferMessage(market, "nicht-gefunden", { now, fetchedAt: new Date("2026-12-27T12:00Z") })).toContain("48 Stunden");
  expect(missingOfferMessage(market, "nicht-gefunden", { hasValid: false })).toContain("gültigen Zeitraum");
});
it("behauptet bei gemeldetem Importfehler keinen fehlgeschlagenen Browserdownload", () => {
  const message = missingOfferMessage(market, "nicht-gefunden", { lastError: "HTTP 403" });
  expect(message).toContain("Preisaktualisierung ist fehlgeschlagen");
  expect(message).not.toContain("nicht geladen");
  expect(message).not.toContain("HTTP");
});
it("erklärt abgelaufene Tagesfreigabe, zukünftige Angebote und alte Daten getrennt", () => {
  expect(offerPriceMessage(product("", "2026-12-29"), "aktuell", now)).toContain("abgelaufen (geprüft bis 29.12.2026)");
  expect(offerPriceMessage(product("2026-12-31"), "aktuell", now)).toContain("erst ab 31.12.2026");
  expect(offerPriceMessage(product(), "aelter", now)).toContain("älter als 48 Stunden");
  expect(offerPriceMessage(product(), "veraltet", now)).toContain("kein Preisvorschlag");
  expect(offerPriceMessage(product(), "aktuell", now)).toBeNull();
});
it("wechselt an Wiener Mitternacht vom gültigen Preis zur abgelaufenen Tagesfreigabe", () => {
  const p = product("", "2026-12-30");
  expect(offerPriceMessage(p, "aktuell", new Date("2026-12-30T22:59:59Z"))).toBeNull();
  expect(offerPriceMessage(p, "aktuell", new Date("2026-12-30T23:00:00Z"))).toContain("abgelaufen");
});
