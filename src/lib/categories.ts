import { normalize, percentTokens } from "./text";
import type { Product } from "./types";
import { parseDairyQuery, dairyProductMatches } from "./dairy";

// shortcut: feste Kategorien für gängige Einkaufsbegriffe, bei neuen Begriffen anhand echter Treffer erweitern.
const RULES: [RegExp, RegExp][] = [
  [/^(vollmilch|haltbarmilch|frischmilch|heumilch|magermilch|leichtmilch|halbfettmilch|hmilch|h-milch|milch)$/, /(?:^| > )milch(?: > |$)|milchprodukte$|milch und milchgetraenke|milch & (?:schlagobers|sahne)/],
  [/^butter$/, /butter|margarine|(?:^| > )milchprodukte$/],
  [/^(bananen?|aepfel|apfel)$/, /(?:^| > )obst & gemuese > obst(?: > |$)|(?:^| > )obst & gemuese$/],
  [/^(tomaten?|zwiebeln?|karotten?|gurken?|paprika)$/, /(?:^| > )obst & gemuese > gemuese|(?:^| > )obst & gemuese$/],
  [/^(kartoffeln?|erdaepfel)$/, /(?:^| > )kartoffeln(?: > |$)|(?:^| > )obst & gemuese$/],
  [/^(eier|ei)$/, /(?:^| > )eier$/],
  [/^(brot|toast)$/, /(?:^| > )(?:brot & gebaeck|brot und backwaren)/],
  [/^reis$/, /(?:^| > )reis(?: > | & |$)|grundnahrungsmittel/],
  [/^(nudeln|pasta)$/, /pasta ungekuehlt|frische pasta|nudeln & teigwaren/],
  [/^mehl$/, /mehl|backzutaten/],
  [/^zucker$/, /zucker/],
  [/^salz$/, /(?:^| > )(gewuerze|salz)(?: > |$)/],
  [/^haferflocken$/, /muesli|cerealien|flocken/],
  [/^joghurt$/, /joghurt|milchprodukte/],
  [/^(kaese|gouda|mozzarella)$/, /(?:^| > )kaese(?: > |,| und |$)|kaese-alternativen/],
  [/^rindfleisch$/, /(?:^| > )rind(?:fleisch| & kalb)?(?: > |$)/],
  [/^huehnerbrust$/, /(?:^| > )(?:fleisch, wurst & fisch > fleisch|fleisch und wurstwaren|fleisch & gefluegel|kuehlwaren > fleisch)(?: > |$)/],
  [/^mineralwasser$/, /mineralwasser|wasser|alkoholfreie getraenke/],
  [/^kaffee$/, /(?:^| > )kaffee(?: > (?!trinkfertiger)|$)|kaffee, tee & kakao$|grundnahrungsmittel/],
  [/^tee$/, /(?:^| > )tee(?: > |$)/],
  [/^olivenoel$/, /oele|essig & oel/],
  [/^schokolade$/, /tafelschokolade|schokolade|schokoriegel|suesses & salziges/],
];

const MILK_EXCLUDED = /acidophilus|sauermilch|saure milch|buttermilch|schokomilch|kaffeemilch|kondensmilch|kokosmilch|folgemilch|kindermilch|anfangsmilch|milchreis|milchgetraenk|milchmix|scheuermilch|sonnenmilch|reinigungsmilch|koerpermilch/;
const FRESH_MILK = /\bfrisch(?:e[nrms]?|(?:voll)?milch)?\b|\besl\b/;
const MILK_BASE = /^(?:milch|vollmilch|frischmilch|haltbarmilch|hmilch|h-milch|heumilch|leichtmilch|halbfettmilch|magermilch|alpenmilch|wiesenmilch|bergbauernmilch)$/;

export interface MilkQuery {
  plant: string | null;
  bio: boolean;
  lactoseFree: boolean;
  shelf: "frisch" | "haltbar" | null;
  fatClass: "voll" | "fettarm" | "mager" | null;
  fatPercent: string | null;
  extraWords: string[];
}

/**
 * Zerlegt Milchanfragen wie "Bio Frischmilch 3,5%", "Haltbarmilch 1,5% Fett" oder
 * "laktosefreie Vollmilch" in konkrete Vergleichsmerkmale.
 */
export function parseMilkQuery(term: string): MilkQuery | null {
  const normalized = normalize(term).trim().replace(/\bohne laktose\b/g, "laktosefrei");
  const plantMatch = /\b(hafer|soja|mandel|reis)[ -]?(?:milch|drink)\b/.exec(normalized);
  const plant = plantMatch?.[1] ?? null;
  const norm = plantMatch ? normalized.replace(plantMatch[0], "milch") : normalized;
  if (!norm || MILK_EXCLUDED.test(norm)) return null;
  const pct = percentTokens(norm)[0] ?? null;
  const tokens = norm
    .replace(/\bh[ -]milch\b/g, "hmilch")
    .replace(/\bl[ -]free\b/g, "lfree")
    .replace(/\b\d{1,2}(?:[.,]\d)?\s*%/g, " ")
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  let hasMilk = false;
  let bio = false;
  let lactoseFree = false;
  let shelf: "frisch" | "haltbar" | null = null;
  let fatClass: "voll" | "fettarm" | "mager" | null = null;
  const extraWords: string[] = [];

  for (const raw of tokens) {
    const t = raw.replace(/-/g, "");
    if (t === "bio") { bio = true; continue; }
    if (t === "fett") continue;
    if (t === "laktosefrei" || t === "laktosefreie" || t === "lfree") { lactoseFree = true; continue; }
    if (t === "frisch" || t === "frische" || t === "esl" || t === "tagesfrisch") { shelf = "frisch"; continue; }
    if (t === "haltbar" || t === "haltbare" || t === "uht") { shelf = "haltbar"; continue; }
    if (t === "fettarm" || t === "fettarme" || t === "halbfett" || t === "leicht" || t === "leichte") { fatClass = "fettarm"; continue; }
    if (t === "mager" || t === "magere") { fatClass = "mager"; continue; }
    if (t === "frischmilch") { hasMilk = true; shelf = "frisch"; continue; }
    if (t === "haltbarmilch" || t === "hmilch") { hasMilk = true; shelf = "haltbar"; continue; }
    if (t === "vollmilch") { hasMilk = true; fatClass = "voll"; continue; }
    if (t === "magermilch") { hasMilk = true; fatClass = "mager"; continue; }
    if (t === "leichtmilch" || t === "halbfettmilch") { hasMilk = true; fatClass = "fettarm"; continue; }
    if (t === "heumilch") { hasMilk = true; extraWords.push("heumilch"); continue; }
    if (MILK_BASE.test(raw) || MILK_BASE.test(t)) { hasMilk = true; continue; }
    if (t.length > 1 && !["und", "mit", "oder", "der", "die", "das", "von", "fuer", "laenger"].includes(t)) {
      extraWords.push(t);
    }
  }
  if (!hasMilk) return null;
  return { plant, bio, lactoseFree, shelf, fatClass, fatPercent: pct, extraWords };
}

export function milkProductMatches(mq: MilkQuery, product: Product): boolean {
  const full = normalize(`${product.brand} ${product.name}`);
  if (product.unit !== "ml" || MILK_EXCLUDED.test(full) || /schoko|kakao|vanille|erdbeer|pudding|dessert|eiscreme|sahne|obers|kochcreme/.test(full)) return false;
  if (mq.plant) {
    const compact = new RegExp(`\\b${mq.plant}(?:milch|drink)\\b`);
    const separate = new RegExp(`\\b${mq.plant}\\b`);
    if (!compact.test(full) && !(separate.test(full) && /\bdrink\b/.test(full))) return false;
    if (/kuhmilch|mit milch|& milch/.test(full)) return false;
  } else if (/hafer|soja|mandel|reisdrink|reismilch|pflanzlich/.test(full)) return false;
  if (!mq.plant && !product.words.some((w) => w === "milch" || (w.length > 7 && w.endsWith("milch")))) return false;
  const pcts = percentTokens(full);
  const isBio = /\bbio\b|biologisch|ja! natuerlich|natur\*?pur|zurueck zum ursprung/.test(full);
  const isHaltbar = /\bhaltbar|h-milch|\bhmilch\b|\buht\b/.test(full);
  const isFrisch = !isHaltbar && FRESH_MILK.test(normalize(product.name));
  const isLactoseFree = /laktosefrei|l-free|lfree/.test(full);

  if (mq.bio && !isBio) return false;
  if (mq.lactoseFree && !isLactoseFree) return false;
  if (mq.shelf === "haltbar" && !isHaltbar) return false;
  if (mq.shelf === "frisch" && (!isFrisch || isHaltbar)) return false;
  if (mq.fatPercent && !pcts.includes(mq.fatPercent)) return false;
  if (mq.fatClass === "voll") {
    const isLowFat = /\b(mager|fettarm|halbfett|leicht)/.test(full) || pcts.some((p) => ["0_1pct", "0_5pct", "0_9pct", "1_5pct", "1_8pct"].includes(p));
    if (isLowFat) return false;
    if (!/vollmilch/.test(full) && !pcts.includes("3_5pct") && !pcts.includes("3_6pct") && !pcts.includes("3_8pct")) return false;
  }
  if (mq.fatClass === "fettarm") {
    const isLow = /fettarm|halbfett|leicht/.test(full) || pcts.some((p) => ["0_9pct", "1_5pct", "1_8pct"].includes(p));
    if (!isLow || pcts.includes("3_5pct")) return false;
  }
  if (mq.fatClass === "mager") {
    const isSkim = /mager/.test(full) || pcts.some((p) => ["0_1pct", "0_5pct"].includes(p));
    if (!isSkim || pcts.includes("3_5pct")) return false;
  }
  return true;
}

/** Erkannte Merkmale (z. B. für Milch) zur transparenten Anzeige im Preisvergleich. */
export function productAttributeTags(product: Product): string[] {
  const full = normalize(`${product.brand} ${product.name}`);
  const cat = normalize(product.category ?? "");
  const tags: string[] = [];
  if (/\bbio\b|ja! natuerlich|natur\*?pur|zurueck zum ursprung/.test(full)) tags.push("Bio");
  if (/laktosefrei|l-free|lfree/.test(full)) tags.push("Laktosefrei");
  if (!/kaese/.test(cat) && (/milch/.test(cat) || /milch/.test(full))) {
    if (/\bhaltbar|h-milch|\bhmilch\b|\buht\b/.test(full)) tags.push("Haltbar");
    else if (/laenger frisch/.test(full)) tags.push("Länger frisch");
    else if (FRESH_MILK.test(normalize(product.name))) tags.push("Frisch");
    const pct = full.match(/\b(\d{1,2}(?:[.,]\d)?)\s*%/);
    if (pct) tags.push(`${pct[1].replace(".", ",")} % Fett`);
  }
  return tags;
}

export function matchesCategory(term: string, product: Product): boolean {
  const query = normalize(term).trim().replace(/^bio\s+/, "");
  const name = normalize(product.name);
  const dq = parseDairyQuery(term);
  if (dq) return dairyProductMatches(dq, product);
  const mq = parseMilkQuery(term);
  if (mq) {
    if (!milkProductMatches(mq, product)) return false;
    const milkRule = mq.plant ? /milchalternativ|pflanzlich|getraenke|milch.*alternativ/ : RULES[0][1];
    return (product.category ?? "").split("|").some((path) => milkRule.test(normalize(path.trim())));
  }
  if (/^(milch|vollmilch|haltbarmilch)$/.test(query) && MILK_EXCLUDED.test(name)) return false;
  if (query === "butter" && /mit butter|margarine|streichfett|erdnussbutter|kraeuterbutter|knoblauchbutter|trueffelbutter|kaese/.test(name)) return false;
  if (query === "huehnerbrust" && !/(?:huehner|haehnchen|hendl)[ -]?(?:brust|filet)/.test(name)) return false;
  if (/^(kartoffeln?|erdaepfel)$/.test(query) && !/kartoffel|erdaepfel/.test(name)) return false;
  const rule = RULES.find(([pattern]) => pattern.test(query));
  if (!rule) return true;
  if (query === "olivenoel" && /\bmit olivenoel\b/.test(normalize(product.name))) return false;
  return (product.category ?? "").split("|").some((path) => rule[1].test(normalize(path.trim())));
}

export function categorySearch(term: string): boolean {
  return /^(bio )?(nudeln|pasta|kartoffeln?|erdaepfel|rindfleisch|huehnerbrust)$/.test(normalize(term).trim());
}
