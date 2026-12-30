import { describe, expect, it } from "vitest";
import { compareItem, priceValid, search } from "./compare";
import { parseStoreFile } from "./data";
import { MARKETS } from "./markets";

// Frozen regression examples; live data files are intentionally free to change.
const water = ["water", "Mineralwasser", "", 99, 0, 1500, "ml", 66, "ab 6 Flaschen je 0,49 €", "", "", "2026-12-28", "2026-12-31", "Getränke > Mineralwasser"];
const fixtures: Record<string, unknown[][]> = {
  billaplusoffers: [["apple", "Mini-Apfel Gala", "", 199, 0, 750, "g", 265, "", "", "", "2026-12-28", "2026-12-31", "Obst & Gemüse > Obst"], ["potato", "Erdäpfel speckig", "", 299, 0, 2000, "g", 150, "", "", "", "2026-12-28", "2026-12-31", "Obst & Gemüse > Gemüse > Kartoffeln"]],
  sparoffers: [water],
  eurosparoffers: [water, ["butter", "Fasslbutter", "", 256, 0, 250, "g", 1024, "ab 3 Packungen je 1,70 €", "", "", "2026-12-17", "2026-12-31", "Kühlwaren > Milchprodukte > Butter"]],
  intersparoffers: [water, ["salmon", "Lachsfilet", "", 999, 0, 600, "g", 1665, "", "", "", "2026-12-30", "2026-12-31", "Fisch und Meeresfrüchte"]],
};
const snapshots = Object.entries(fixtures).map(([store, items]) => parseStoreFile({ store, source: "Testdaten Wien", fetchedAt: "2026-12-30T00:00:00Z", items }));
const data = new Map(snapshots.map((store) => [store.key, store]));
const markets = MARKETS.map((market) => ({ ...market, dataKey: `${market.id}offers` })).filter((market) => market.dataKey in fixtures);
const now = new Date("2026-12-30T12:00:00Z");

describe("Geprüfte Flugblatt-Ausschnitte Wien", () => {
  it("ordnet die vier Formate getrennten, datierten Quellen zu", () => {
    expect(snapshots).toHaveLength(4);
    expect(new Set(markets.map((m) => m.dataKey)).size).toBe(4);
    for (const market of markets) {
      const store = data.get(market.dataKey!)!;
      expect(store.source).toContain("Wien");
      expect(store.products.length).toBeGreaterThan(0);
      expect(store.products.every((p) => p.validUntil === "2026-12-31")).toBe(true);
      expect(new Set(store.products.map((p) => p.id)).size).toBe(store.products.length);
    }
  });
  it("verwendet den bestätigten Einzelpreis statt des Mehrkaufpreises", () => {
    const comparison = compareItem({ id: "water", term: "Mineralwasser", count: 1 }, markets, data, now);
    expect(comparison.offers.size).toBe(3);
    for (const offer of comparison.offers.values()) {
      expect(offer.product.price).toBe(99);
      expect(offer.product.quantity).toBe(1500);
      expect(offer.product.condition).toContain("ab 6");
      expect(offer.status).toBe("aehnlich");
    }
    const butter = compareItem({ id: "butter", term: "Butter", count: 1 }, markets, data, now);
    expect(butter.offers.get("eurospar")?.product.price).toBe(256);
  });
  it("beachtet enge Angebotszeiträume und verlängert sie nicht über Neujahr", () => {
    const salmon = data.get("intersparoffers")!.products.find((p) => p.name.includes("Lachsfilet"))!;
    expect(priceValid(salmon, new Date("2026-12-29T12:00:00Z"))).toBe(false);
    expect(priceValid(salmon, now)).toBe(true);
    for (const market of markets) {
      const comparison = compareItem({ id: "x", term: "Mineralwasser", count: 1 }, [market], data, new Date("2027-01-01T12:00:00Z"));
      expect(comparison.chosen).toBeNull();
    }
  });
  it("findet Äpfel auch unter dem gedruckten Singular Apfel", () => {
    const store = data.get("billaplusoffers")!;
    expect(search("Äpfel", store).map((s) => s.product.name)).toContain("Mini-Apfel Gala");
    expect(search("Kartoffeln", store).map((s) => s.product.name)).toEqual(["Erdäpfel speckig"]);
  });
});
