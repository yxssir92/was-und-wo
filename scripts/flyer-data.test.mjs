import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchBillaPlus, fetchSparFlyer, isPriceDay, parseProducePage, publicationPeriod, readViewerSettings, parseSparPages, sparCandidates } from "./flyer-data.mjs";

const now = new Date("2026-12-30T12:00:00Z"), day = "2026-12-30";
const header = "ANGEBOTE GÜLTIG VON MO., 28. 12. 2026 BIS SA., 2. 1. 2027";
const period = { from: "2026-12-28", until: "2027-01-02" };
const url = "https://view.publitas.com/billa-plus/test_wien/";
const produce = "FÜHREND BEI GEMÜSE\nBio-Snacktomaten\nKl. II, 250 g Becher\n(1 kg 6.36)\n1\n\n59\nstatt\n1.99\n";
const html = `<script id="__NUXT_DATA__">${JSON.stringify([url])}</script>`;
const info = { groupSlug: "billa-plus", collectionTitle: "Wien", numPages: 2, cacheToken: "public-cache-version" };
const spreads = [{ pages: [{ number: 1, text: header }, { number: 2, text: produce }] }];
const read = (text, date = day) => parseProducePage(text, 2, url, period, date);

test("Flugblatt-Zeitraum: Jahreswechsel und ungültige Daten", () => {
  assert.deepEqual(publicationPeriod(header), period);
  assert.throws(() => publicationPeriod("ANGEBOTE GÜLTIG VON 31.2.2026 BIS 2.3.2026"));
  assert.throws(() => publicationPeriod("Kein lesbarer Zeitraum"));
});
test("Tagesprüfung schließt Sonntage und österreichische Feiertage aus", () => {
  for (const date of ["2027-01-01", "2027-01-03", "2026-04-06", "2026-05-14", "2026-05-25", "2026-06-04", "2027-03-29", "2027-05-06", "2027-05-17", "2027-05-27", "2026-02-31"]) assert.equal(isPriceDay(date), false, date);
  for (const date of [day, "2026-12-31", "2027-01-02", "2027-03-30"]) assert.equal(isPriceDay(date), true, date);
});
test("Nur gedruckter Packungspreis plus konsistenter Grundpreis werden übernommen", () => {
  const row = read(produce)[0];
  assert.equal(row[3], 159); assert.equal(row[5], 250); assert.equal(row[7], 636);
  assert.equal(row[12], day);
  assert.equal(read(produce.replace("250 g", "500 g").replace("6.36", "3.18"))[0][7], 318);
  assert.equal(read(produce.replace("1\n\n59", "4\n\n99")).length, 0);
  assert.equal(read(produce.replace("250 g", "250–300 g")).length, 0);
});
test("Mehrdeutige Zuordnung, Gutschein- und Mehrkaufseiten bleiben ausgeschlossen", () => {
  const pepper = "FÜHREND BEI GEMÜSE\nSanLucar\nSpitzpaprika\n»Ramiro«\nKl. I, 3 Stück Packung\n(1 Stk. 0.83)\n2\n\n49\n2\n\n50\n";
  assert.deepEqual(read(pepper), []);
  for (const condition of ["AB 2 PKG.", "GUTSCHEIN", "SAMSTAG", "MO–DO"]) assert.deepEqual(read(produce + condition), []);
  assert.deepEqual(read(produce.replace("FÜHREND BEI GEMÜSE", "JOGHURT")), []);
  assert.deepEqual(read(produce + produce), []);
});
test("Aktuelle Ausgabe wird über die Händlerseite gefunden und vollständig gelesen", async () => {
  const calls = [];
  const rows = await fetchBillaPlus(async () => html, async (address) => {
    calls.push(address); return address.endsWith("data.json") ? info : spreads;
  }, now);
  assert.equal(rows.length, 1); assert.equal(rows[0][3], 159);
  assert.ok(calls[0].startsWith(url)); assert.ok(calls[1].includes("spreads.json"));
});
test("Abruf bricht bei falscher Region, fehlenden Seiten oder veralteter Ausgabe ab", async () => {
  const run = (metadata, pages) => fetchBillaPlus(async () => html, async (address) => address.endsWith("data.json") ? metadata : pages, now);
  await assert.rejects(run({ ...info, collectionTitle: "Tirol" }, spreads));
  await assert.rejects(run(info, [{ pages: [spreads[0].pages[0]] }]));
  await assert.rejects(run(info, [{ pages: [spreads[0].pages[0], spreads[0].pages[0]] }]));
  await assert.rejects(run(info, [{ pages: [{ number: 1, text: header.replaceAll("2026", "2025").replaceAll("2027", "2026") }, spreads[0].pages[1]] }]));
  await assert.rejects(fetchBillaPlus(async () => { throw new Error("offline"); }, async () => info, now));
  await assert.rejects(fetchBillaPlus(async () => html, async () => info, new Date("2026-12-31T23:30:00Z")), /Feiertag/);
});

const sparUrl = "https://flugblatt.spar.at/wien/spar/261228-1-flugblatt-kw-53/";
const water = "Vöslauer Mineralwasser versch. Sorten, 1,5 Liter 6 1 Fl. 0,99 ab 6 Fl. je 0,49 (per Liter 0,33)";
const sparSettings = (text = water, address = sparUrl) => ({ pageTitle: "Mo., 28.12.26 - Sa., 2.1.27", pages: [1], pageTexts: [text], paperCompleteUrl: address, gatedContent: null });
const viewer = (settings) => `<script>window.staticSettings =${JSON.stringify(settings)}; neverExecute();</script>`;

test("SPAR-Viewer wird als JSON gelesen, auch mit Klammern in Strings; kein eval", () => {
  const settings = { ...sparSettings(), extra: 'text }; with " quotes' };
  assert.deepEqual(readViewerSettings(viewer(settings)), settings);
  assert.throws(() => readViewerSettings("window.staticSettings = executeCode();"));
  assert.throws(() => readViewerSettings("window.staticSettings = {"));
});
test("Öffentliche Wochenadressen bleiben nach Format getrennt und über den Jahreswechsel begrenzt", () => {
  assert.ok(sparCandidates("spar", day).includes(sparUrl));
  assert.ok(sparCandidates("spar", day).some((address) => address.includes("261222-1")));
  assert.ok(sparCandidates("eurospar", day).includes("https://flugblatt.spar.at/wien/eurospar/261217-1-flugblatt-kw-51/"));
  assert.equal(sparCandidates("interspar", "2027-01-04")[0], "https://flugblatt.interspar.at/wien/wien_kw1/");
  assert.ok(sparCandidates("spar", day).length <= 10);
  assert.throws(() => sparCandidates("unknown", day));
});
test("SPAR: bestätigter Flaschenpreis statt Mehrkaufpreis, kein Preis bei fehlendem Einzelpreis", () => {
  const row = parseSparPages(sparSettings(), sparUrl, day)[0];
  assert.equal(row[3], 99); assert.equal(row[5], 1500); assert.match(row[8], /ab 6/); assert.equal(row[12], day);
  assert.deepEqual(parseSparPages(sparSettings(water.replace("1 Fl. 0,99 ", "")), sparUrl, day), []);
  const inter = "Vöslauer Mineralwasser Verschiedene Sorten, 1,5-Liter-Flasche (= per Liter 0,33) 3 +3 G R AT I S 1 Flasche 0,99 ab 6 Flaschen je 0 49";
  assert.equal(parseSparPages(sparSettings(inter), sparUrl, day)[0][3], 99);
  assert.match(parseSparPages(sparSettings(inter), sparUrl, day)[0][8], /0,49/);
  assert.throws(() => parseSparPages(sparSettings(), url, day));
  assert.throws(() => parseSparPages({ ...sparSettings(), gatedContent: {} }, sparUrl, day));
  assert.deepEqual(parseSparPages(sparSettings(), sparUrl, "2027-01-04"), []);
});
test("SPAR: widersprüchliche Wiederholungen und abgelaufene Einzelangebote werden ausgelassen", () => {
  const two = { ...sparSettings(), pages: [1, 2], pageTexts: [water, water.replace("0,99", "1,29")] };
  assert.throws(() => parseSparPages(two, sparUrl, day), /Widersprüchliche/);
  const clementines = "SPAR Clementinen* 1-kg-Netz * Clementinen-Angebot gültig bis Sa., 2.1.2027 je Netz 1,49";
  assert.equal(parseSparPages(sparSettings(clementines), sparUrl, day)[0][3], 149);
  assert.deepEqual(parseSparPages(sparSettings(clementines.replace("2.1.2027", "29.12.2026")), sparUrl, day), []);
});
test("SPAR findet die reale aktuelle Ausgabe: nur 404 wird übersprungen; 403/offline brechen ab", async () => {
  const addresses = sparCandidates("eurospar", day), target = addresses.find((address) => address.includes("261217-1"));
  const rows = await fetchSparFlyer("eurospar", async (address) => {
    if (address !== target) throw Object.assign(new Error("missing"), { status: 404 });
    return viewer(sparSettings(water, target));
  }, now);
  assert.equal(rows[0][3], 99);
  let unreadableCalls = 0;
  await assert.rejects(fetchSparFlyer("spar", async (address) => { unreadableCalls++; return viewer(sparSettings("unbekanntes Layout", address)); }, now), /nicht eindeutig/);
  assert.equal(unreadableCalls, 1);
  for (const status of [403, 500, undefined]) {
    let calls = 0;
    await assert.rejects(fetchSparFlyer("spar", async () => { calls++; throw Object.assign(new Error("blocked/offline"), { status }); }, now));
    assert.equal(calls, 1);
  }
});
