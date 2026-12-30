import { parsePack } from "./catalog-data.mjs";

export const SPAR_BRANCHES = {
  spar: { id: "4110", type: "SPAR Supermarkt", address: "Gumpendorfer Straße 121", post: "1060" },
  eurospar: { id: "4131", type: "EUROSPAR", address: "Wagramer Straße 171", post: "1220" },
  interspar: { id: "8200", type: "INTERSPAR", address: "Schottengasse 6-8", post: "1010" },
};
// Packaged groceries only; fresh loose goods need a confirmed sales-weight model.
const SPAR_CATEGORIES = [
  ["frisch-haltbarmilch", "Milchprodukte > Milch > Frisch- & Haltbarmilch"],
  ["butter", "Milchprodukte > Butter"],
  ["naturjoghurt", "Milchprodukte > Joghurt & Topfen > Naturjoghurt"],
  ["joghurt-topfen", "Milchprodukte > Joghurt & Topfen"],
  ["schnittkaese", "Milchprodukte > Käse > Schnittkäse"],
  ["nudeln-teigwaren", "Beilagen > Nudeln & Teigwaren"],
  ["reis-huelsenfruechte", "Beilagen > Reis & Hülsenfrüchte"],
  ["beilagen", "Beilagen"],
  ["mehl-griess-co", "Backen > Mehl, Grieß & Co."],
  ["zucker-traubenzucker", "Backen > Zucker & Traubenzucker"],
  ["backen", "Backen"],
  ["muesli-cerealien", "Frühstück > Müsli & Cerealien"],
  ["fruehstueck", "Frühstück"],
  ["mineralwasser-soda", "Getränke > Mineralwasser & Soda"],
  ["gemahlener-kaffee", "Getränke > Kaffee > Gemahlener Kaffee"],
  ["kaffee", "Getränke > Kaffee"],
  ["tee", "Getränke > Tee"],
  ["essig-oel", "Essig & Öl"],
  ["fertiggerichte", "Fertiggerichte"],
  ["tiefkuehlprodukte", "Tiefkühlprodukte"],
  ["eier", "Eier"],
  ["obst-gemuese", "Obst & Gemüse"],
  ["brot-gebaeck", "Brot & Gebäck"],
  ["suesses-salziges", "Süßes & Salziges"],
];
const clean = (s) => typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "";
const dayOf = (date) => Number.isFinite(new Date(date).getTime()) ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(new Date(date)) : "";
const cents = (n) => typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;

export function mapSpar(hit, branchId, category, now = new Date()) {
  const p = hit?.masterValues;
  if (!p || !Array.isArray(p.geoInformation)) throw new Error("SPAR: Marktbezug fehlt");
  const contexts = p.geoInformation.filter((g) => g.market === branchId);
  if (contexts.length !== 1 || p.geoInformation.length !== 1) throw new Error("SPAR: falscher oder mehrdeutiger Marktbezug");
  const g = contexts[0].geoValues, day = dayOf(now);
  if (!g || g.available !== true || g._ff_available !== true || p.customerRelevant !== "true" ||
      p.preorderable !== false || ["inAngebot", "hasAktionsPrice", "mengenRabatt", "hasAppVoucher", "prozentRabatt", "preorderability"].some((key) => g[key] !== false)) return null;
  if (typeof g.last_imported_price !== "string" || !/^\d{4}-\d{2}-\d{2}T/.test(g.last_imported_price) ||
      dayOf(g.last_imported_price) !== day || Date.parse(g.last_imported_price) > new Date(now).getTime()) return null;
  const pack = parsePack(p.name3), price = cents(g.calculatedPrice);
  if (!pack || !price || cents(g.basePrice) !== price || !/^\d+$/.test(p.productId ?? "") || hit.id !== `AT${p.productId}` ||
      !clean(p.name2) || !/^[a-z0-9-]+$/.test(p.slug ?? "") || !p.slug.endsWith(`-p${p.productId}`)) return null;
  // The counter's "1 KG" can be a weight reference rather than a confirmed package.
  if ((category.includes("Käse") || ["Fertiggerichte", "Obst & Gemüse", "Brot & Gebäck"].includes(category)) && pack.unit === "g" && pack.quantity === 1000) return null;
  const printedPack = parsePack(`${g.comparisonPrice_quantity} ${g.comparisonPrice_unit}`);
  if (!printedPack || printedPack.unit !== pack.unit || !cents(g.comparisonPrice_price)) return null;
  const unitPrice = Math.round(price * (pack.unit === "stk" ? 1 : 1000) / pack.quantity);
  const printed = cents(g.comparisonPrice_price) * (pack.unit === "stk" ? 1 : 1000) / printedPack.quantity;
  if (Math.abs(unitPrice - printed) > 1) return null;
  return [p.productId, clean(p.name2), clean(p.name1), price, 0, pack.quantity, pack.unit, unitPrice, "", "",
    `https://www.spar.at/produktwelt/${p.slug}`, day, day, category];
}

export async function fetchSparCatalog(format, getJson, now = new Date()) {
  const branch = SPAR_BRANCHES[format];
  if (!branch) throw new Error("Unbekanntes SPAR-Format");
  const shops = await getJson("https://api-scp.spar-ics.com/mobile/b2c/apps/spar/v1/spar-app-at/v8/public/shops");
  const matches = Array.isArray(shops.shop) ? shops.shop.filter((s) => String(s.id) === branch.id) : [];
  const s = matches[0];
  if (matches.length !== 1 || s.shopTypeName !== branch.type || s.location?.address !== branch.address || s.location?.post !== branch.post || s.location?.city !== "Wien" ||
      s.independentMarket !== false || ["pwIsSelectable", "pwShowPrices", "pwShowAvailabilities"].some((key) => s[key] !== true)) throw new Error("SPAR: Referenzfiliale nicht bestätigt");
  const products = new Map();
  let requests = 0;
  for (const [slug, category] of SPAR_CATEGORIES) {
    const seen = new Set();
    let total, pages, pageSize;
    for (let page = 1; ; page++) {
      if (++requests > 600) throw new Error("SPAR: Seitenlimit erreicht");
      const url = new URL("https://api-scp.spar-ics.com/ecom/pw/v1/search/v1/navigation");
      url.search = new URLSearchParams({ query: "*", sort: "Relevancy:asc", page: String(page), marketId: branch.id, showPermutedSearchParams: "false", filter: `pwCategoryIds:${slug}`, hitsPerPage: "32" });
      const d = await getJson(url.href), paging = d.paging;
      if (page === 1) { total = d.totalHits; pages = paging?.pageCount; pageSize = paging?.hitsPerPage; }
      if ((d.timedOut != null && d.timedOut !== false) || !Number.isInteger(total) || total < 1 || !Number.isInteger(pages) || pages < 1 || pages > 100 ||
          !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100 || pages !== Math.ceil(total / pageSize) ||
          d.totalHits !== total || paging?.pageCount !== pages || paging.hitsPerPage !== pageSize || paging.currentPage !== page ||
          !Array.isArray(d.hits) || d.hits.length !== Math.min(pageSize, total - seen.size)) throw new Error(`SPAR: unvollständige Kategorie ${slug}`);
      for (const hit of d.hits) {
        if (typeof hit.id !== "string" || seen.has(hit.id)) throw new Error("SPAR: doppelte Seite");
        seen.add(hit.id);
        const row = mapSpar(hit, branch.id, category, now);
        if (row) {
          const old = products.get(row[0]);
          if (old && old.slice(3, 8).join() !== row.slice(3, 8).join()) throw new Error("SPAR: widersprüchlicher Preis oder Packung");
          if (old) row[13] = [...new Set([...old[13].split(" | "), category])].join(" | ");
          products.set(row[0], row);
        }
      }
      if (page === pages) break;
    }
    console.log(`  ${format} (${branch.id}): ${seen.size} Artikel geprüft – ${slug}`);
  }
  if (!products.size) throw new Error("SPAR: keine aktuellen eindeutigen Einzelpreise");
  return [...products.values()];
}
