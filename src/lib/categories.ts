import { normalize } from "./text";
import type { Product } from "./types";

// shortcut: feste Kategorien für gängige Einkaufsbegriffe, bei neuen Begriffen anhand echter Treffer erweitern.
const RULES: [RegExp, RegExp][] = [
  [/^(vollmilch|haltbarmilch|milch)$/, /(?:^| > )milch(?: > |$)|milchprodukte$|milch und milchgetraenke|milch & (?:schlagobers|sahne)/],
  [/^butter$/, /butter|margarine|(?:^| > )milchprodukte$/],
  [/^(bananen?|aepfel|apfel)$/, /(?:^| > )obst & gemuese > obst(?: > |$)/],
  [/^(tomaten?|zwiebeln?|karotten?|gurken?|paprika)$/, /(?:^| > )obst & gemuese > gemuese/],
  [/^(kartoffeln?|erdaepfel)$/, /(?:^| > )kartoffeln(?: > |$)/],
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
  [/^olivenoel$/, /oele/],
  [/^schokolade$/, /tafelschokolade|schokolade|schokoriegel/],
];

export function matchesCategory(term: string, product: Product): boolean {
  const query = normalize(term).trim().replace(/^bio\s+/, "");
  const name = normalize(product.name);
  if (/^(milch|vollmilch|haltbarmilch)$/.test(query) && /buttermilch|schokomilch|kaffeemilch|kondensmilch|kokosmilch|folgemilch|kindermilch|milchreis|milchgetraenk/.test(name)) return false;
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
