import { parsePack } from "./catalog-data.mjs";

const origin = "https://view.publitas.com";
const dayString = (date) => date.toISOString().slice(0, 10);
const viennaDay = (now) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(now);

function isoDay(day, month, year) {
  const value = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return value.getUTCFullYear() === Number(year) && value.getUTCMonth() === Number(month) - 1 && value.getUTCDate() === Number(day) ? dayString(value) : null;
}

// Gregorian Easter; only the national Austrian public holidays are relevant here.
export function isPriceDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T12:00:00Z"), year = date.getUTCFullYear();
  if (!Number.isFinite(date.getTime()) || dayString(date) !== day || date.getUTCDay() === 0) return false;
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  const easter = new Date(Date.UTC(year, Math.floor(n / 31) - 1, n % 31 + 1));
  const fixed = ["01-01", "01-06", "05-01", "08-15", "10-26", "11-01", "12-08", "12-25", "12-26"];
  return !fixed.includes(day.slice(5)) && ![1, 39, 50, 60].some((offset) => dayString(new Date(easter.getTime() + offset * 86400000)) === day);
}

export function publicationPeriod(text) {
  const header = /ANGEBOTE\s+GÜLTIG\s+VON\s+([\s\S]{1,140})/i.exec(text)?.[1];
  const dates = header ? [...header.matchAll(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/g)].slice(0, 2).map((m) => isoDay(m[1], m[2], m[3])) : [];
  if (dates.length !== 2 || dates.some((d) => !d) || dates[0] > dates[1]) throw new Error("Angebotszeitraum nicht eindeutig lesbar");
  return { from: dates[0], until: dates[1] };
}

// shortcut: only verified produce layouts, extend using checked examples when layouts change.
const products = [
  { name: "Heidelbeeren", anchor: /(?:^|\n)(?:SanLucar\s+)?Heidelbeeren(?=\s*\n)/g, category: "Obst & Gemüse > Obst" },
  { name: "Mini-Apfel Gala", anchor: /(?:^|\n)Mini-Apfel\s+»Gala«(?=\s*\n)/g, category: "Obst & Gemüse > Obst" },
  { name: "Bio-Snacktomaten", anchor: /(?:^|\n)Bio-Snacktomaten(?=\s*\n)/g, category: "Obst & Gemüse > Gemüse > Tomaten" },
  { name: "Erdäpfel speckig", anchor: /(?:^|\n)Pfanni\s+Erdäpfel\s+speckig(?=\s*\n)/g, category: "Obst & Gemüse > Gemüse > Kartoffeln" },
  { name: "Spitzpaprika Ramiro", anchor: /(?:^|\n)SanLucar\s+Spitzpaprika\s+»Ramiro«(?=\s*\n)/g, category: "Obst & Gemüse > Gemüse > Paprika" },
];

export function parseProducePage(text, page, publicationUrl, period, day) {
  if (!/FÜHREND BEI GEMÜSE|OBST\s*(?:&|UND)\s*GEMÜSE/i.test(text) ||
      /\b(?:AB|BEI)\s+\d|GUTSCHEIN|SPAR-App|SAMSTAG|MO\s*[–-]\s*DO/i.test(text)) return [];
  const prices = new Set([...text.matchAll(/(?:^|\n)[ \t]*(\d{1,3})[ \t]*\n(?:[ \t]*\n)*[ \t]*(\d{2})[ \t]*(?=\n|$)/g)]
    .filter((m) => !/statt\s*$/i.test(text.slice(Math.max(0, m.index - 20), m.index)))
    .map((m) => Number(m[1]) * 100 + Number(m[2])).filter((p) => p > 0));
  const rows = [];
  for (const product of products) {
    const anchors = [...text.matchAll(product.anchor)];
    if (anchors.length !== 1) continue;
    const anchor = anchors[0];
    const tail = text.slice(anchor.index + anchor[0].length, anchor.index + anchor[0].length + 130);
    const packMatch = /^\s*Kl\.[^,\n]{1,8},\s*(\d+(?:[.,]\d+)?)\s*(Kilo|kg|g|Liter|l|ml|Stück)\s*(?:Tasse|Becher|Sack|Packung|Flasche)?\s*\((1|100)\s*(kg|g|l|Liter|Stk\.?)\s+(\d+[.,]\d{2})\)/i.exec(tail);
    if (!packMatch) continue;
    const pack = parsePack(`${packMatch[1]} ${packMatch[2].replace(/Kilo/i, "kg")}`);
    const base = packMatch[4].toLowerCase();
    const unit = base === "kg" || base === "g" ? "g" : base.startsWith("stk") ? "stk" : "ml";
    if (!pack || pack.unit !== unit) continue;
    const printed = Math.round(Number(packMatch[5].replace(",", ".")) * 100);
    const baseQuantity = Number(packMatch[3]) * (base === "kg" || base === "l" || base === "liter" ? 1000 : 1);
    const candidates = [...prices].filter((price) => Math.abs(price * baseQuantity / pack.quantity - printed) <= 1);
    if (candidates.length !== 1) continue;
    const price = candidates[0];
    rows.push([`publitas-${page}-${product.name}`, product.name, "", price, 0, pack.quantity, pack.unit,
      Math.round(price * (pack.unit === "stk" ? 1 : 1000) / pack.quantity), "", "", `${publicationUrl}page/${page}`,
      period.from, day < period.until ? day : period.until, product.category]);
  }
  return rows;
}

export async function fetchBillaPlus(getText, getJson, now = new Date()) {
  const day = viennaDay(now);
  if (!isPriceDay(day)) throw new Error("Sonntag oder Feiertag: keine neue Preisfreigabe");
  const html = await getText("https://www.billa.at/unsere-aktionen/flugblatt");
  const script = /<script\b[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i.exec(html)?.[1];
  const values = script ? JSON.parse(script) : null;
  if (!Array.isArray(values)) throw new Error("Flugblattübersicht nicht lesbar");
  const urls = [...new Set(values.filter((v) => typeof v === "string" && /^https:\/\/view\.publitas\.com\/billa-plus\/[a-z0-9_-]+wien(?:[/?]|$)/.test(v)).map((v) => {
    const url = new URL(v); return origin + url.pathname.replace(/\/$/, "") + "/";
  }))];
  if (urls.length !== 1) throw new Error("Aktuelle Wiener PLUS-Ausgabe nicht eindeutig");
  const url = urls[0], info = await getJson(url + "data.json");
  if (info.groupSlug !== "billa-plus" || info.collectionTitle !== "Wien" || !Number.isInteger(info.numPages) || info.numPages < 1 || info.numPages > 100 || typeof info.cacheToken !== "string") throw new Error("Falsches Format oder unerwartete Ausgabedaten");
  const pages = new Map();
  for (let part = 1; pages.size < info.numPages && part <= 10; part++) {
    const spreads = await getJson(`${url}spreads.json?page=${part}&version=${encodeURIComponent(info.cacheToken)}`);
    if (!Array.isArray(spreads) || !spreads.length) throw new Error("Flugblatt unvollständig");
    for (const spread of spreads) {
      if (!Array.isArray(spread.pages)) throw new Error("Seiten fehlen");
      for (const page of spread.pages) {
        if (!Number.isInteger(page.number) || page.number < 1 || page.number > info.numPages || typeof page.text !== "string" || page.text.length > 100000 || pages.has(page.number)) throw new Error("Ungültige oder doppelte Seite");
        pages.set(page.number, page.text);
      }
    }
  }
  if (pages.size !== info.numPages) throw new Error("Nicht alle Seiten erhalten");
  const period = publicationPeriod(pages.get(1));
  if (day < period.from || day > period.until) throw new Error("Keine aktuell gültige Ausgabe");
  const rows = [...pages].flatMap(([page, text]) => parseProducePage(text, page, url, period, day));
  if (!rows.length) throw new Error("Keine eindeutig lesbaren Produkte; bisherigen Stand behalten");
  return rows;
}

export function readViewerSettings(html) {
  const marker = /window\.staticSettings\s*=\s*/.exec(html);
  if (!marker || html.length > 5000000) throw new Error("Öffentliche Viewer-Daten fehlen");
  const start = marker.index + marker[0].length;
  if (html[start] !== "{") throw new Error("Unerwartete Viewer-Daten");
  let depth = 0, quoted = false, escaped = false;
  for (let i = start; i < html.length; i++) {
    const char = html[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return JSON.parse(html.slice(start, i + 1));
  }
  throw new Error("Unvollständige Viewer-Daten");
}

function dateRange(text) {
  const matches = [...text.matchAll(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4}|\d{2})(?!\d)/g)];
  if (matches.length !== 2) throw new Error("Zeitraum nicht eindeutig");
  const dates = matches.map((m) => isoDay(m[1], m[2], m[3].length === 2 ? "20" + m[3] : m[3]));
  if (dates.some((d) => !d) || dates[0] > dates[1]) throw new Error("Ungültiger Zeitraum");
  return { from: dates[0], until: dates[1] };
}

function isoWeek(date) {
  const thursday = new Date(date);
  thursday.setUTCHours(0, 0, 0, 0);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (thursday.getUTCDay() || 7));
  return Math.ceil(((thursday - new Date(Date.UTC(thursday.getUTCFullYear(), 0, 1))) / 86400000 + 1) / 7);
}

export function sparCandidates(format, day) {
  if (!["spar", "eurospar", "interspar"].includes(format)) throw new Error("Unbekanntes Marktformat");
  const urls = new Set();
  for (let back = 0; back <= 21; back++) {
    const date = new Date(day + "T12:00:00Z"); date.setUTCDate(date.getUTCDate() - back);
    if (format === "interspar") {
      urls.add(`https://flugblatt.interspar.at/wien/wien_kw${isoWeek(date)}/`);
    } else if ([1, 2, 4].includes(date.getUTCDay())) {
      const stamp = dayString(date).slice(2).replaceAll("-", "");
      urls.add(`https://flugblatt.spar.at/wien/${format}/${stamp}-1-flugblatt-kw-${isoWeek(date)}/`);
    }
  }
  return [...urls];
}

// Only explicit single-item prices are parsed; a bulk price alone never qualifies.
const singleRules = [
  ["Vöslauer Mineralwasser, verschiedene Sorten", /Vöslauer\s+Mineralwasser[\s\S]{0,60}?(\d+(?:[.,]\d+)?)\s*[- ]?Liter(?:-Flasche)?/, "ml", "Getränke > Mineralwasser", "Fl"],
  ["Coca-Cola Limonaden, verschiedene Sorten", /Coca-Cola\s+Limonaden[\s\S]{0,60}?(\d+(?:[.,]\d+)?)\s*[- ]?Liter(?:-Flasche)?/, "ml", "Getränke > Limonaden", "Fl"],
  ["Rauch Eistee, verschiedene Sorten", /Rauch\s+Eistee[\s\S]{0,60}?(\d+(?:[.,]\d+)?)\s*[- ]?Liter(?:-Flasche)?/, "ml", "Getränke > Eistee", "Fl"],
  ["Rapso Rapsöl", /Rapso\s+100%\s+reines\s+Rapsöl[\s\S]{0,80}?(\d+(?:[.,]\d+)?)\s*Liter/, "ml", "Vorratsschrank > Öle", "Fl"],
  ["Schärdinger Fasslbutter", /Schärdinger\s+Fasslbutter[\s\S]{0,160}?(\d+)\s*g/, "g", "Kühlwaren > Milchprodukte > Butter", "Pkg"],
  ["Pomito passierte Tomaten", /Pomito\s+passierte\s+Tomaten\s+(\d+)\s*[- ]?g(?:-Packung)?/, "g", "Vorratsschrank > Konserven > Tomaten", "Pkg"],
];

export function parseSparPages(settings, url, day) {
  const period = dateRange(settings.pageTitle ?? "");
  if (!Array.isArray(settings.pages) || !Array.isArray(settings.pageTexts) || settings.pages.length !== settings.pageTexts.length ||
      settings.pages.length < 1 || settings.pages.length > 100 || new Set(settings.pages).size !== settings.pages.length ||
      !settings.pages.every((n, i) => n === i + 1) || settings.pageTexts.some((t) => typeof t !== "string" || t.length > 100000) ||
      settings.paperCompleteUrl !== url || settings.gatedContent != null) throw new Error("Falsches, geschütztes oder unvollständiges Flugblatt");
  if (day < period.from || day > period.until) return [];
  const rows = new Map();
  function add(name, price, quantity, unit, category, page, condition = "") {
    if (!Number.isInteger(price) || price <= 0 || !Number.isFinite(quantity) || quantity <= 0) return;
    const id = name + "-" + quantity + unit;
    const row = [id, name, "", price, 0, quantity, unit, Math.round(price * (unit === "stk" ? 1 : 1000) / quantity), condition, "", `${url}?Page=${page}`, period.from, day, category];
    if (rows.has(id) && rows.get(id)[3] !== price) throw new Error("Widersprüchliche Einzelpreise");
    rows.set(id, row);
  }
  for (const [index, raw] of settings.pageTexts.entries()) {
    const text = raw.replace(/\s+/g, " ");
    const clementines = /SPAR\s+Clementinen\*?\s+(\d+)-kg-Netz\s+\*?\s*Clementinen-Angebot\s+gültig\s+bis\s+[^\d]{0,15}(\d{1,2})\.(\d{1,2})\.(\d{4})\s+je\s+Netz\s+(\d+[.,]\d{2})/.exec(text);
    if (clementines) {
      const until = isoDay(clementines[2], clementines[3], clementines[4]);
      if (until && until >= day) add("SPAR Clementinen", Math.round(Number(clementines[5].replace(",", ".")) * 100), Number(clementines[1]) * 1000, "g", "Obst & Gemüse > Obst", index + 1);
    }
    const filet = /SPAR\s+Feinstes\s+Geflügel\s+Hendl-Innenfilet[\s\S]{0,160}?(\d+)\s*g\s+(\d+[.,]\d{2})\s+\(per\s+kg\s+(\d+[.,]\d{2})\)\s+Aktion!/.exec(text);
    if (filet) {
      const quantity = Number(filet[1]), price = Math.round(Number(filet[2].replace(",", ".")) * 100);
      if (Math.abs(price * 1000 / quantity - Math.round(Number(filet[3].replace(",", ".")) * 100)) <= 1) add("SPAR Feinstes Geflügel Hendl-Innenfilet", price, quantity, "g", "Fleisch, Wurst & Fisch > Fleisch > Geflügel > Huhn", index + 1);
    }
    for (const [name, pattern, unit, category, container] of singleRules) {
      const matches = [...text.matchAll(new RegExp(pattern.source, "g"))];
      if (matches.length !== 1) continue;
      const match = matches[0];
      const tail = text.slice(match.index + match[0].length, match.index + match[0].length + 160);
      const single = new RegExp(`^\\s*(?:\\([^)]{0,55}\\)\\s*)?(?:(?:3\\s*\\+\\s*3\\s*G\\s*R\\s*A\\s*T\\s*I\\s*S|6er-Tray\\s+\\d+[.,]\\d{2}|6|Mengenvorteil)\\s*)?1\\s+${container}(?:\\.|asche)?\\s+(\\d+[.,]\\d{2})(?!\\d)`).exec(tail);
      if (!single) continue;
      const quantity = Number(match[1].replace(",", ".")) * (unit === "ml" ? 1000 : 1);
      const price = Math.round(Number(single[1].replace(",", ".")) * 100);
      const bulk = /\bab\s+(\d+)\s+(?:Fl\.|Flaschen|Pkg\.|Packungen)\s+je\s+(\d+)(?:[.,]|\s+)(\d{2})(?!\d)/.exec(tail.slice(single[0].length));
      const condition = bulk ? `ab ${bulk[1]} ${container === "Fl" ? "Flaschen" : "Packungen"} je ${bulk[2]},${bulk[3]} €` : "";
      add(name, price, quantity, unit, category, index + 1, condition);
    }
  }
  return [...rows.values()];
}

export async function fetchSparFlyer(format, getText, now = new Date()) {
  const day = viennaDay(now);
  if (!isPriceDay(day)) throw new Error("Sonntag oder Feiertag: keine neue Preisfreigabe");
  for (const [index, url] of sparCandidates(format, day).entries()) {
    if (index) await new Promise((resolve) => setTimeout(resolve, 500));
    let html;
    try { html = await getText(url); }
    catch (error) { if (error.status !== 404) throw error; continue; }
    const settings = readViewerSettings(html);
    const rows = parseSparPages(settings, url, day);
    if (rows.length) return rows;
    const period = dateRange(settings.pageTitle ?? "");
    if (day >= period.from && day <= period.until) throw new Error("Aktuelle Ausgabe nicht eindeutig lesbar; bisherigen Stand behalten");
  }
  throw new Error("Keine aktuelle, eindeutig lesbare Wiener Ausgabe gefunden");
}
