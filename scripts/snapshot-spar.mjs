// Einmaliger Schnappschuss der letzten verfügbaren SPAR-Daten aus dem Open-Source-Projekt
// "Heisse Preise" (heisse-preise.io). Diese Daten werden dort seit Ende September 2026
// nicht mehr aktualisiert und sind daher in der App als VERALTET gekennzeichnet.
//
// Aufruf: node scripts/snapshot-spar.mjs <pfad/zu/latest-canonical.json>

import { readFile, writeFile, mkdir } from "node:fs/promises";

const src = process.argv[2];
if (!src) {
  console.error("Pfad zu latest-canonical.json angeben (https://heisse-preise.io/data/latest-canonical.json)");
  process.exit(1);
}

const all = JSON.parse(await readFile(src, "utf8"));
const spar = all.filter((i) => i.store === "spar");

let lastDate = "";
const items = [];
for (const i of spar) {
  const d = i.priceHistory?.[0]?.date ?? "";
  if (d > lastDate) lastDate = d;
  const raw = (i.unit ?? "").toLowerCase();
  if (raw === "cm" || raw === "m") continue; // Non-Food
  let unit = "stk", quantity = i.quantity || 1;
  if (raw === "g") unit = "g";
  else if (raw === "kg") { unit = "g"; quantity *= 1000; }
  else if (raw === "ml") unit = "ml";
  else if (raw === "l") { unit = "ml"; quantity *= 1000; }
  const price = Math.round(i.price * 100);
  if (!price) continue;
  const unitPrice = unit === "stk" ? Math.round(price / quantity) : Math.round((price * 1000) / quantity);
  items.push([
    String(i.id),
    (i.name ?? "").replace(/\s+/g, " ").trim(),
    "",
    price,
    0,
    quantity,
    unit,
    unitPrice,
    "",
    "",
    i.url ? `https://www.interspar.at/shop/lebensmittel${i.url.startsWith("/") ? "" : "/"}${i.url}` : "",
  ]);
}

await mkdir("public/data", { recursive: true });
await writeFile(
  "public/data/spar.json",
  JSON.stringify({
    store: "spar",
    source:
      "Heisse Preise (heisse-preise.io), ursprünglich INTERSPAR Online-Shop – wird seit 27.09.2026 nicht mehr aktualisiert",
    fetchedAt: new Date(lastDate + "T12:00:00Z").toISOString(),
    items,
  })
);
console.log(`✓ spar: ${items.length} Produkte, letzte bekannte Preisänderung ${lastDate}`);
