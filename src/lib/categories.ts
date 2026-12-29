import { normalize } from "./text";
import type { Product } from "./types";

// shortcut: feste Kategorien für gängige Einkaufsbegriffe, bei neuen Begriffen anhand echter Treffer erweitern.
const RULES: [RegExp, RegExp][] = [
  [/^(vollmilch|haltbarmilch|milch)$/, /(?:^| > )milch(?: > |$)|milchprodukte$/],
  [/^butter$/, /butter|margarine|milchprodukte/],
  [/^(bananen?|aepfel|apfel)$/, /^obst & gemuese > obst(?: > |$)/],
  [/^(tomaten?|zwiebeln?|karotten?|gurken?|paprika)$/, /^obst & gemuese > gemuese/],
  [/^(kartoffeln?|erdaepfel)$/, /(?:^| > )kartoffeln(?: > |$)/],
  [/^(eier|ei)$/, /(?:^| > )eier$/],
  [/^(brot|toast)$/, /^brot & gebaeck/],
  [/^reis$/, /(?:^| > )reis(?: > |$)|grundnahrungsmittel/],
  [/^(nudeln|pasta)$/, /pasta ungekuehlt|frische pasta/],
  [/^mehl$/, /mehl|backzutaten/],
  [/^zucker$/, /zucker/],
  [/^salz$/, /(?:^| > )(gewuerze|salz)(?: > |$)/],
  [/^haferflocken$/, /muesli|cerealien|flocken/],
  [/^joghurt$/, /joghurt|milchprodukte/],
  [/^(kaese|gouda|mozzarella)$/, /(?:^| > )kaese(?: > |,|$)|kaese-alternativen/],
  [/^(huehnerbrust|rindfleisch)$/, /^fleisch, wurst & fisch > fleisch(?: > |$)/],
  [/^mineralwasser$/, /mineralwasser|wasser|alkoholfreie getraenke/],
  [/^kaffee$/, /(?:^| > )kaffee > (?!trinkfertiger)|grundnahrungsmittel/],
  [/^tee$/, /(?:^| > )tee(?: > |$)/],
  [/^olivenoel$/, /oele/],
  [/^schokolade$/, /tafelschokolade|schokolade|schokoriegel/],
];

export function matchesCategory(term: string, product: Product): boolean {
  const query = normalize(term).trim().replace(/^bio\s+/, "");
  const rule = RULES.find(([pattern]) => pattern.test(query));
  if (!rule) return true;
  if (query === "olivenoel" && /\bmit olivenoel\b/.test(normalize(product.name))) return false;
  return (product.category ?? "").split("|").some((path) => rule[1].test(normalize(path.trim())));
}

export function categorySearch(term: string): boolean {
  return /^(bio )?(nudeln|pasta|kartoffeln?|erdaepfel)$/.test(normalize(term).trim());
}
