// Public page data only; no authenticated APIs or inferred package sizes.
function readNuxtCatalog(html, provider) {
  const match = /<script\b[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!match) throw new Error("Eingebettete Produktdaten fehlen");
  const values = JSON.parse(match[1]);
  if (!Array.isArray(values)) throw new Error("Unerwartetes Seitenformat");
  const cache = new Map();
  function read(index, depth = 0) {
    if (index === -1) return undefined;
    if (!Number.isInteger(index) || index < 0 || index >= values.length || depth > 50) throw new Error("Ungültiger Datenverweis");
    if (cache.has(index)) return cache.get(index);
    const value = values[index];
    if (Array.isArray(value)) {
      if (typeof value[0] === "string") {
        if (["Reactive", "ShallowReactive", "Ref", "ShallowRef"].includes(value[0])) return read(value[1], depth + 1);
        throw new Error("Unbekannter Datentyp");
      }
      const out = []; cache.set(index, out);
      out.push(...value.map((ref) => read(ref, depth + 1))); return out;
    }
    if (value && typeof value === "object") {
      const out = Object.create(null); cache.set(index, out);
      for (const [key, ref] of Object.entries(value)) out[key] = read(ref, depth + 1);
      return out;
    }
    return value;
  }
  const keys = provider === "hofer"
    ? ["sku", "name", "brandName", "urlSlugText", "sellingSize", "price", "categories", "discontinued", "isRandomWeight", "isAbstract", "onSaleDate"]
    : ["productId", "title", "brand", "canonicalUrl", "category", "keyfacts", "price", "lidlPlus", "regionsV2", "regionsPrices", "store", "storeStartDate", "storeEndDate"];
  const products = values.filter((v) => v && !Array.isArray(v) && typeof v === "object" && "price" in v && (provider === "hofer" ? "sku" in v : "productId" in v))
    .map((v) => Object.fromEntries(keys.map((key) => [key, key in v ? read(v[key]) : undefined])));
  const pagination = values.find((v) => v && typeof v === "object" && !Array.isArray(v) && "offset" in v && "limit" in v && "totalCount" in v);
  return { products, pagination: pagination && Object.fromEntries(Object.entries(pagination).map(([key, ref]) => [key, read(ref)])) };
}

export const readNuxtProducts = (html, provider) => readNuxtCatalog(html, provider).products;

const clean = (s) => typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "";
export function parsePack(text) {
  const value = clean(text).toLowerCase();
  if (/\d\s*[-–/]\s*\d/.test(value)) return null;
  const multi = /(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/.exec(value);
  const mass = /(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|liter)\b/.exec(value);
  const count = /(\d+)\s*(?:stk\.?|stück)\b/.exec(value);
  if ([...value.matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|liter)\b/g)].length > 1) return null;
  if (!multi && !mass && !count) return null;
  const quantity = multi ? Number(multi[1]) * Number(multi[2].replace(",", ".")) : mass ? Number(mass[1].replace(",", ".")) : Number(count[1]);
  const raw = multi?.[3] ?? mass?.[2] ?? "stk";
  const unit = ["kg", "g"].includes(raw) ? "g" : raw === "stk" ? "stk" : "ml";
  const amount = quantity * (["kg", "l", "liter"].includes(raw) ? 1000 : raw === "cl" ? 10 : 1);
  return Number.isFinite(amount) && amount > 0 ? { quantity: amount, unit } : null;
}
const basePrice = (price, pack) => Math.round(price * (pack.unit === "stk" ? 1 : 1000) / pack.quantity);
const cents = (value) => typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value * 100) : 0;
const dateOnly = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value ? value : "";
const viennaDay = (value) => {
  const date = typeof value === "number" ? new Date(value * 1000) : new Date(value);
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(date) : "";
};

export function mapHofer(p) {
  const price = p.price?.amount;
  const pack = parsePack(p.sellingSize);
  if (!pack || !Number.isInteger(price) || price <= 0 || p.price.currencyCode !== "EUR" ||
      p.discontinued || p.isRandomWeight || p.isAbstract || p.price.additionalInfo ||
      (p.price.amountRelevant && p.price.amountRelevant !== price) ||
      !/^\d+$/.test(p.sku ?? "") || !/^[a-z0-9-]+$/.test(p.urlSlugText ?? "") || !clean(p.name)) return null;
  if (p.onSaleDate && !dateOnly(p.onSaleDate)) return null;
  return [p.sku, clean(p.name), clean(p.brandName), price, 0, pack.quantity, pack.unit, basePrice(price, pack), "", "",
    `https://www.hofer.at/produkt/${p.urlSlugText}-${p.sku}`, dateOnly(p.onSaleDate), "",
    (p.categories ?? []).map((c) => clean(c.name)).join(" > ")];
}

export function mapLidl(p) {
  const regions = Object.values(p.regionsV2 ?? {});
  const ids = new Set(regions.map((r) => r.regionPriceId));
  if (!/^\d+$/.test(String(p.productId ?? "")) || !["Food", "F+V"].includes(p.category) || !regions.length || ids.size !== 1 || regions.some((r) => !r.regionPriceId || r.status !== "ONLINE")) return null;
  const priceData = p.regionsPrices?.[[...ids][0]]?.currentPrice;
  // Card-only prices have no confirmed normal price and are deliberately omitted.
  if (!priceData || priceData.currencyCode !== "EUR" || priceData.variantsHaveDifferentPrices || priceData.discount?.showFrom) return null;
  const text = clean(priceData.packaging?.text);
  const pack = parsePack(text);
  const single = /Einzeln\s*=\s*(\d+(?:[.,]\d+)?)/i.exec(text);
  const conditional = /\b(ab|bei)\s+\d|gratis|mehrkauf/i.test(text);
  let price = cents(priceData.price);
  if (conditional) { if (!single) return null; price = cents(Number(single[1].replace(",", "."))); }
  if (!pack || !price || !/^\/p\//.test(p.canonicalUrl ?? "") || !clean(p.title)) return null;
  if ([priceData.startDate, priceData.endDate, p.storeStartDate, p.storeEndDate].some((value) => value != null && (!["string", "number"].includes(typeof value) || !viennaDay(value)))) return null;
  const starts = [priceData.startDate && viennaDay(priceData.startDate), p.storeStartDate && viennaDay(p.storeStartDate)].filter(Boolean);
  const ends = [priceData.endDate && viennaDay(priceData.endDate), p.storeEndDate && viennaDay(p.storeEndDate)].filter(Boolean);
  if (!starts.length || !ends.length || (!p.store && !p.storeStartDate)) return null;
  const from = starts.sort().at(-1), until = ends.sort()[0];
  if (from > until) return null;
  const old = conditional ? 0 : cents(priceData.oldPrice);
  return [String(p.productId), clean(p.title), clean(p.brand?.name), price, old > price ? old : 0,
    pack.quantity, pack.unit, basePrice(price, pack), conditional ? text : "", p.lidlPlus?.length ? "mit Lidl Plus ggf. billiger" : "",
    new URL(p.canonicalUrl, "https://www.lidl.at").href, from, until,
    clean(p.keyfacts?.wonCategoryPrimary).replaceAll("/", " > ")];
}

export async function fetchHofer(getPage, now = new Date()) {
  const products = [], seen = new Set(), day = viennaDay(now);
  let total, size;
  for (let page = 1; page <= 100; page++) {
    const { products: items, pagination: p } = readNuxtCatalog(await getPage(`https://www.hofer.at/produkte${page === 1 ? "" : `?page=${page}`}`), "hofer");
    if (page === 1) { total = p?.totalCount; size = p?.limit; }
    if (!Number.isInteger(total) || total < 1 || total > 6000 || !Number.isInteger(size) || size < 1 || size > 100 ||
        p?.totalCount !== total || p.limit !== size || p.offset !== seen.size || p.offset !== (page - 1) * size ||
        items.length !== Math.min(size, total - seen.size)) throw new Error("HOFER: unvollständiger Katalog");
    for (const item of items) {
      if (typeof item.sku !== "string" || seen.has(item.sku)) throw new Error("HOFER: doppelte oder fehlende SKU");
      seen.add(item.sku);
      const row = mapHofer(item);
      if (row && (!row[11] || row[11] <= day)) { row[12] = day; products.push(row); }
    }
    console.log(`  HOFER: ${seen.size}/${total} Artikel geprüft`);
    if (seen.size === total) return products;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("HOFER: Seitenlimit erreicht");
}
export async function fetchLidl(getJson, now = new Date()) {
  const products = [], seen = new Set(), day = viennaDay(now), size = 48;
  let total;
  for (let offset = 0; offset < 4800; offset += size) {
    const d = await getJson(`https://www.lidl.at/q/api/search?version=2.1.0&assortment=AT&locale=de_AT&fetchsize=${size}&offset=${offset}`);
    total ??= d.numFound;
    if (d.assortment !== "AT" || d.locale !== "de_AT" || !Number.isInteger(total) || total < 1 || total > 4800 || d.numFound !== total || d.offset !== offset ||
        !Array.isArray(d.items) || d.items.length !== Math.min(size, total - offset)) throw new Error("LIDL: unvollständiger Katalog");
    for (const item of d.items) {
      const p = item.gridbox?.data;
      if (!p || !/^\d+$/.test(String(p.productId ?? "")) || seen.has(String(p.productId))) throw new Error("LIDL: doppelte oder fehlende Produkt-ID");
      seen.add(String(p.productId));
      const row = mapLidl(p);
      if (!row) continue;
      const price = p.regionsPrices[Object.values(p.regionsV2)[0].regionPriceId].currentPrice;
      const timestamp = (value) => typeof value === "number" ? value * 1000 : Date.parse(value);
      const time = new Date(now).getTime();
      // shortcut: intraday expiries are omitted; preserve timestamps if these offers become necessary.
      if ([price.startDate, p.storeStartDate].some(v => v != null && timestamp(v) > time) ||
          [price.endDate, p.storeEndDate].some(v => v != null && viennaDay(new Date(timestamp(v) + 1000)) <= day) ||
          (price.endDateExclusive != null && (!Number.isFinite(timestamp(price.endDateExclusive)) || viennaDay(new Date(timestamp(price.endDateExclusive))) <= day))) continue;
      if (row[11] <= day && row[12] >= day) { row[12] = day; products.push(row); }
    }
    console.log(`  LIDL: ${seen.size}/${total} Artikel geprüft`);
    if (seen.size === total) return products;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("LIDL: Seitenlimit erreicht");
}
