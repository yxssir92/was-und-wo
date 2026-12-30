import { parsePack } from "./catalog-data.mjs";

const clean = (s) => typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "";
const cents = (n) => typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
const pause = (ms = 1000) => new Promise((resolve) => setTimeout(resolve, ms));
const basePrice = (price, pack) => Math.round(price * (pack.unit === "stk" ? 1 : 1000) / pack.quantity);
function category(labels) {
  const parts = labels.map(clean);
  if (parts.includes("Obst")) parts.unshift("Obst & Gemüse");
  if (parts.includes("Gemüse")) parts.unshift("Obst & Gemüse");
  if (parts.some((s) => /^(Teigwaren|Pasta|Nudeln)$/.test(s))) parts.push("Pasta ungekühlt");
  if (parts.includes("Brot & Brötchen")) parts.push("Brot & Gebäck");
  return parts.join(" > ");
}
function row(id, name, brand, price, pack, url, labels) {
  return [String(id), clean(name), clean(brand), price, 0, pack.quantity, pack.unit, basePrice(price, pack), "", "", url, "", "", category(labels)];
}
function put(products, value) {
  if (!value) return;
  const old = products.get(value[0]);
  if (old && [3, 5, 6].some((i) => old[i] !== value[i])) throw new Error("Widersprüchliche Produktpreise oder Packungen");
  products.set(value[0], value);
}
function links(html, pattern) {
  return [...new Set([...html.matchAll(/href=["']([^"']+)["']/g)].map((m) => m[1].replaceAll("&amp;", "&")).filter((s) => pattern.test(s)))];
}

export function readMpreis(html) {
  const match = /window\.__INITIAL_STATE__\s*=\s*("(?:\\.|[^"\\])*")/.exec(html);
  if (!match) throw new Error("MPREIS-Seitendaten fehlen");
  const state = JSON.parse(JSON.parse(match[1]));
  if (!state.shop?._product || typeof state.shop._product !== "object" || state.user?.userMarket !== null || state.view?.isNotFoundPage) throw new Error("Unerwarteter MPREIS-Preiskontext");
  return Object.values(state.shop._product);
}
export function mapMpreis(p) {
  const pack = parsePack(p.packagingUnit), price = cents(p.price?.amount), original = p.price?.originalPriceObject;
  // shortcut: nur reguläre Einzelpreise im beobachteten Standardkontext; Aktionen erst mit eindeutig bestätigten Bedingungen ergänzen.
  if (!pack || !price || p.price.currency !== "EUR" || String(p.priceMarketId) !== "8450" || p.inStock !== true ||
      p.mixins?.productCustomAttributes?.weightDependent !== false || !["REGULAR_PRICE", "Immer günstig"].includes(p.price.promotionType) ||
      original?.attributes?.type !== "REGULAR_PRICE" || original.promotionType !== p.price.promotionType || cents(original.effective) !== price ||
      !/^\d+$/.test(p.id ?? "") || !/^[a-z0-9-]+$/.test(p.slug ?? "") || !clean(p.name) ||
      !Array.isArray(p.categoryLabels) || !p.categoryLabels.length) return null;
  return row(p.id, p.name, p.brand, price, pack, `https://www.mpreis.at/shop/p/${p.slug}`, p.categoryLabels);
}
export async function fetchMpreis(getText) {
  const root = await getText("https://www.mpreis.at/");
  const urls = links(root, /^\/shop\/c\/(?:lebensmittel|getraenke)\/[^?#]+-\d+$/);
  const leaves = urls.filter((u) => !urls.some((other) => other !== u && other.startsWith(u.replace(/-\d+$/, "") + "/")));
  if (!leaves.length || leaves.length > 100) throw new Error("MPREIS-Kategorien nicht verlässlich ermittelt");
  const products = new Map(), pending = new Set(leaves);
  for (const url of pending) {
    await pause();
    const html = await getText("https://www.mpreis.at" + url);
    for (const child of links(html, /^\/shop\/c\/(?:lebensmittel|getraenke)\/[^?#]+-\d+$/)) {
      if (child.startsWith(url.replace(/-\d+$/, "") + "/")) pending.add(child);
    }
    if (pending.size > 150) throw new Error("MPREIS-Kategorienlimit überschritten");
    for (const p of readMpreis(html)) put(products, mapMpreis(p));
  }
  return [...products.values()];
}

function euroText(s) {
  const m = /^(\d+),(\d{2})\s*€$/.exec(clean(s));
  return m ? Number(m[1]) * 100 + Number(m[2]) : 0;
}
export function mapDm(p, sectionLabel = "Ernährung") {
  const tile = p.tileData, info = tile?.price?.tileInfos?.[0];
  if (typeof info !== "string") return null;
  const pack = parsePack(info.split("(")[0]), price = euroText(tile.price?.price?.current?.value);
  const printed = /\((\d+,\d{2})\s*€ je ([^)]+)\)/.exec(info);
  const reference = printed && parsePack(printed[2]);
  const categories = tile.trackingData?.categories;
  if (!pack || !price || !reference || reference.unit !== pack.unit ||
      Math.abs(price * reference.quantity / pack.quantity - euroText(printed[1] + " €")) > 1 ||
      tile.price.prefix !== "Einzelpreis" || tile.trackingData?.currency !== "EUR" || cents(tile.trackingData.price) !== price ||
      tile.isPharmacy || tile.eyecatchers?.some((e) => /nur online|coupon|kundenkarte/i.test(e.alt ?? "")) ||
      !/^\d+$/.test(String(p.dan ?? "")) || !clean(p.title) || !Array.isArray(categories) || !categories.length ||
      !/^\/p\/d\/\d+\/[a-z0-9-]+$/.test(tile.self ?? "") || !tile.self.startsWith(`/p/d/${p.dan}/`)) return null;
  return row(p.dan, p.title, p.brandName, price, pack, "https://www.dm.at" + tile.self, [sectionLabel, ...categories]);
}
export async function fetchDm(getJson) {
  // shortcut: Crawl-Endpunkt begrenzt auf 1000 Treffer; Preisbänder je Alltagskategorie halten Antworten darunter.
  const sections = [
    { id: "040000", label: "Ernährung", bands: ["&price.value.to=2", "&price.value.from=2&price.value.to=4", "&price.value.from=4"] },
    { id: "050000", label: "Baby & Kind", bands: ["&price.value.to=3", "&price.value.from=3&price.value.to=8", "&price.value.from=8"] },
  ];
  const products = new Map(), seen = new Map();
  for (const section of sections) {
    const base = `https://product-search.services.dmtech.com/at/search/crawl?pageSize=1000&allCategories.id=${section.id}`;
    for (const band of section.bands) {
      await pause(1500);
      const data = await getJson(base + band);
      if (!Array.isArray(data.products) || !Number.isInteger(data.count) || data.count !== data.products.length || data.products.length > 1000) throw new Error("Unvollständiger dm-Katalogabruf");
      for (const p of data.products) {
        const value = mapDm(p, section.label);
        const prev = seen.get(p.dan);
        if (prev && value && [3, 5, 6].some((i) => prev[i] !== value[i])) throw new Error("Widersprüchliche dm-Preisbänder");
        if (value) seen.set(p.dan, value);
        put(products, value);
      }
    }
  }
  return [...products.values()];
}

export function readBipa(html) {
  const match = /<script\b[^>]*id=["']mobify-data["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (!match) throw new Error("BIPA-Seitendaten fehlen");
  const queries = JSON.parse(match[1]).__PRELOADED_STATE__?.__reactQuery?.queries;
  const page = queries?.find((q) => q.queryKey?.[0] === "smart-page" && q.queryKey[1] === "AT" && q.queryKey[3] === "EUR")?.state?.data;
  const result = page?.pageProps?.productSearchResult;
  if (page?.statusCode !== 200 || !Array.isArray(result?.hits) || !Number.isInteger(result.total) || result.total < result.hits.length || result.offset !== 0) throw new Error("Unerwarteter BIPA-Kategoriebestand");
  return result.hits;
}
export function mapBipa(p, url) {
  const pack = parsePack(p.c_inhalt), price = cents(p.c_displayedPrice);
  let info; try { info = JSON.parse(p.c_priceInfo); } catch { return null; }
  // Normale, auch stationär gelistete Einzelpreise; reine Online-/Aktions-/Kartenangebote bleiben außen vor.
  if (!pack || !price || p.orderable !== true || !(p.c_availability > 0) || p.c_onlineOnly !== false || p.c_online_only !== false ||
      p.c_minOrderQuantity !== 1 || (p.c_insteadPrice && p.c_insteadPrice !== 0) || p.c_effectivePriceBadges?.length ||
      info?.colorCode !== "S" || info.werbekennzeichen !== "N" || info.loyaltyPointsCost != null ||
      !/^B3-\d+$/.test(p.productId ?? "") || !clean(p.productName) || !/^(ernaehrung|haushalt|babykind|tier)-/.test(p.c_category ?? "") ||
      !/^https:\/\/www\.bipa\.at\/p\/[a-z0-9-]+\/B3-\d+$/.test(url ?? "") || !url.endsWith("/" + p.productId)) return null;
  const base = /^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|Stk)\s+(\d+[.,]\d{2})$/i.exec(clean(p.c_basePrice));
  const reference = base && parsePack(base[1] + " " + base[2]);
  if (pack.unit !== "stk" && (!reference || reference.unit !== pack.unit || Math.abs(price * reference.quantity / pack.quantity - cents(Number(base[3].replace(",", ".")))) > 1)) return null;
  const labels = p.c_category.split("-");
  if (labels.includes("pasta")) labels.push("Pasta ungekühlt");
  return row(p.productId, p.productName, p.c_brand, price, pack, url, labels);
}
export async function fetchBipa(getText) {
  const sections = ["ernaehrung", "haushalt", "baby-und-kind", "tier"];
  const leaves = [];
  for (const section of sections) {
    const root = await getText(`https://www.bipa.at/c/${section}`);
    const urls = links(root, new RegExp(`^/c/${section}/[^?#]+$`));
    const sectionLeaves = urls.filter((u) => !urls.some((other) => other !== u && other.startsWith(u + "/")));
    if (!sectionLeaves.length || sectionLeaves.length > 100) throw new Error(`BIPA-Kategorien (${section}) nicht verlässlich ermittelt`);
    leaves.push(...sectionLeaves);
    await pause(600);
  }
  const products = new Map();
  for (const url of [...new Set(leaves)]) {
    await pause();
    const html = await getText("https://www.bipa.at" + url);
    const productLinks = links(html, /^\/p\/[a-z0-9-]+\/B3-\d+$/);
    for (const p of readBipa(html)) put(products, mapBipa(p, "https://www.bipa.at" + productLinks.find((u) => u.endsWith("/" + p.productId))));
  }
  return [...products.values()];
}
