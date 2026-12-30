// Public page data only; no authenticated APIs or inferred package sizes.
export function readNuxtProducts(html, provider) {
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
  return values.filter((v) => v && !Array.isArray(v) && typeof v === "object" && "price" in v && (provider === "hofer" ? "sku" in v : "productId" in v))
    .map((v) => Object.fromEntries(keys.map((key) => [key, key in v ? read(v[key]) : undefined])));
}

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
const dateOnly = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value : "";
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
  if (!/^\d+$/.test(String(p.productId ?? "")) || p.category !== "Food" || !regions.length || ids.size !== 1 || regions.some((r) => !r.regionPriceId || r.status !== "ONLINE")) return null;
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
  if ([priceData.startDate, priceData.endDate, p.storeStartDate, p.storeEndDate].some((value) => value != null && !viennaDay(value))) return null;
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

function links(html, origin) {
  return [...new Set([...html.matchAll(/href=["']([^"']+)["']/g)].map((m) => new URL(m[1].replaceAll("&amp;", "&"), origin).href))];
}
export async function fetchHofer(getPage) {
  const root = await getPage("https://www.hofer.at/produkte");
  const categories = links(root, "https://www.hofer.at").filter((url) => /^https:\/\/www\.hofer\.at\/produkte\/(milchprodukte|brot-und-backwaren|fleisch-und-wurstwaren|fisch-und-meeresfruechte|hofer-preis-dauerhaft-guenstiger)(?:\/[^?#]+)?\/k\/\d+$/.test(url));
  if (!categories.length || categories.length > 50) throw new Error("HOFER-Kategorien nicht verlässlich ermittelt");
  const leaves = categories.filter((url) => !categories.some((other) => other !== url && other.split("/k/")[0].startsWith(url.split("/k/")[0] + "/")));
  const products = new Map();
  for (const url of leaves) {
    const html = await getPage(url);
    for (const p of readNuxtProducts(html, "hofer")) { const row = mapHofer(p); if (row) products.set(row[0], row); }
    console.log(`  HOFER: ${products.size} eindeutige Artikel, Kategorie ${url.split("/k/")[0].split("/").at(-1)}`);
    await new Promise((r) => setTimeout(r, 500));
  }
  return [...products.values()];
}
export async function fetchLidl(getPage) {
  const root = await getPage("https://www.lidl.at/c/essen-trinken/s10068374");
  const food = new Set(["obst-gemuese", "fleisch-gefluegel", "fisch-meeresfruechte", "kaese-milchprodukte-eier", "backwaren", "lebensmittelvorrat", "oele-gewuerze-saucen", "fertiggerichte", "tiefkuehlkost-gefrorene-lebensmittel", "suessigkeiten-snacks", "getraenke", "kaffee-tee-kakao", "wein-bier-spirituosen"]);
  const categories = links(root, "https://www.lidl.at").filter((url) => /^https:\/\/www\.lidl\.at\/h\/[^/?]+\/h\d+$/.test(url) && food.has(url.split("/").at(-2)));
  if (!categories.length || categories.length > 40) throw new Error("LIDL-Kategorien nicht verlässlich ermittelt");
  const products = new Map();
  for (const p of readNuxtProducts(root, "lidl")) { const row = mapLidl(p); if (row) products.set(row[0], row); }
  for (const url of categories) {
    const html = await getPage(url);
    for (const p of readNuxtProducts(html, "lidl")) { const row = mapLidl(p); if (row) products.set(row[0], row); }
    console.log(`  LIDL: ${products.size} eindeutige Artikel, Kategorie ${url.split("/").at(-2)}`);
    await new Promise((r) => setTimeout(r, 500));
  }
  return [...products.values()];
}
