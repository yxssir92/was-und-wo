import { normalize, percentTokens } from "./text";
import type { Product } from "./types";

// shortcut: belegte Sorten und Textmerkmale; weitere Sorten anhand echter Treffer ergänzen.
const VARIETIES = ["gouda", "mozzarella", "frischkaese"] as const;
const BIO = /\bbio\b|biologisch|ja! natuerlich|natur\*?pur|zurueck zum ursprung/;
const LACTOSE_FREE = /laktosefrei|l-free|lfree|ohne laktose/;
const PLANT = /vegan|pflanzlich|(?:hafer|soja|mandel|kokos)[ -]?joghurt|joghurt[ -]?alternative|kaese[ -]?alternative/;
const FRUIT = /erdbeer|himbeer|heidelbeer|brombeer|johannisbeer|marill|aprikos|pfirsich|mango|banan|kirsch|zitrone|limette|orange|ananas|passionsfrucht|maracuja|apfel|birn|pflaum|zwetschg|holunder|holler|grapefruit|sanddorn|beeren/;
const FLAVOR = /frucht|vanill|schoko|kakao|kaffee|cappuccino|honig|muesli|knusper|cerealien|smarties|stracciatella/;
const NON_FRUIT = /vanill|schoko|kakao|kaffee|cappuccino|honig|muesli|knusper|cerealien|smarties|stracciatella/;

interface DairyQuery {
  kind: "joghurt" | "kaese";
  variety: string | null;
  natural: boolean;
  bio: boolean;
  lactoseFree: boolean;
  fatPercent: string | null;
  extraWords: string[];
}

export function parseDairyQuery(term: string): DairyQuery | null {
  const text = normalize(term).replace(/\bohne laktose\b/g, "laktosefrei")
    .replace(/\bnatur[ -]?(?:jogh?urt|yogh?urt)\b/g, "joghurt natur")
    .replace(/\bfrucht[ -]?(?:jogh?urt|yogh?urt)\b/g, "joghurt frucht")
    .replace(/\b(?:yogh?urt|jogurt)\b/g, "joghurt").replace(/\bl[ -]free\b/g, "lfree");
  if (PLANT.test(text) || /pizza|gnocchi|pasta|sauce|dressing|taschen|torte|kuchen|schokolade|pudding|dessert|riegel|drink|trink/.test(text)) return null;
  const tokens = text.replace(/\b\d{1,2}(?:[.,]\d)?\s*%/g, " ").split(/[^a-z0-9]+/).filter(Boolean);
  const yogurt = tokens.includes("joghurt");
  const cheese = tokens.includes("kaese") || VARIETIES.some((v) => tokens.includes(v));
  if (yogurt === cheese) return null;
  const variety = yogurt ? tokens.includes("frucht") ? "frucht" : null : VARIETIES.find((v) => tokens.includes(v)) ?? null;
  const lactoseFree = tokens.some((t) => /^laktosefrei(?:e[nrms]?)?$/.test(t) || t === "lfree");
  return {
    kind: yogurt ? "joghurt" : "kaese", variety, natural: tokens.includes("natur"),
    bio: tokens.includes("bio"), lactoseFree, fatPercent: percentTokens(text)[0] ?? null,
    extraWords: tokens.filter((t) => t.length > 1 && t !== variety && !["joghurt", "kaese", "natur", "bio", "fett", "und", "mit", "der", "die", "das", "von", "fuer"].includes(t) &&
      !/^laktosefrei(?:e[nrms]?)?$/.test(t) && t !== "lfree"),
  };
}

export function dairyProductMatches(query: DairyQuery, product: Product): boolean {
  const name = normalize(product.name), full = normalize(`${product.brand} ${product.name}`);
  const category = normalize(product.category ?? "");
  if (product.unit !== "g" || PLANT.test(name) || /vegan|rein pflanzlich|pflanzliche alternative|kaese[ -]?alternativ|joghurt[ -]?alternativ/.test(category)) return false;
  if (query.bio && !BIO.test(full)) return false;
  if (query.lactoseFree && !LACTOSE_FREE.test(full)) return false;
  if (query.fatPercent && !percentTokens(name).includes(query.fatPercent)) return false;

  if (query.kind === "joghurt") {
    if (!/jogh?urt|yogh?urt|(?:^| > )milchprodukte$/.test(category) || /trink|drink|sauce|dressing|torte|kuchen|schnitte|riegel|schokolade|eiscreme|pudding|dessert|topfen|quark|kefir|skyr/.test(name)) return false;
    if (!/\b[a-z]*(?:jogh?urt|yogh?urt)\b/.test(name) && !/(?:^| > )(?:naturjoghurt|fruchtjoghurt|joghurt > )/.test(category)) return false;
    const fruit = FRUIT.test(name);
    if (query.natural && (fruit || FLAVOR.test(name) || !(/\bnatur\b|naturjoghurt/.test(name) || /naturjoghurt|joghurt > natur(?:$|[ |])/.test(category)))) return false;
    if (query.variety === "frucht" && (!fruit && NON_FRUIT.test(name) || !(fruit || /fruchtjoghurt/.test(name + " " + category)))) return false;
    return true;
  }

  if (!/(?:^| > )kaese(?: > |,| und | & |$)/.test(category) || /pizza|gnocchi|pasta|sauce|taschen|knusperfilet|sandwich|paniert|back-mozzarella|mit .*dip/.test(name)) return false;
  if (!/kaese|gouda|mozzarella|emmental|edamer|tilsiter|brie\b|camembert|feta|parmesan|cheddar|gorgonzola|ricotta|mascarpone|halloumi|pecorino|grana padano|babybel/.test(name)) return false;
  if (query.variety && !name.includes(query.variety)) return false;
  if ((query.variety === "gouda" || query.variety === "mozzarella") && /schmelzkaese|kaesemischung|aufstrich|dip/.test(name)) return false;
  if (query.variety && VARIETIES.some((v) => v !== query.variety && name.includes(v))) return false;
  if (query.variety === "gouda" && /bergkaese|emmental|edamer|cheddar/.test(name)) return false;
  if (query.natural && (!/\bnatur\b/.test(name) || /kraeuter|schnittlauch|paprika|knoblauch|kren|tomate/.test(name))) return false;
  return true;
}
