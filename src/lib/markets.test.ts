import { afterEach, expect, it, vi } from "vitest";
import { MARKETS } from "./markets";
import { loadState } from "./storage";

afterEach(() => vi.unstubAllGlobals());
it("enthält die zehn gewünschten Märkte und erhält Listen beim Entfernen alter Marktauswahlen", () => {
  const ids = MARKETS.map((m) => m.id);
  expect(ids).toEqual(["billa", "billaplus", "spar", "eurospar", "interspar", "hofer", "lidl", "penny", "dm", "bipa"]);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ["dm", "bipa"]) expect(MARKETS.find((m) => m.id === id)?.dataKey).toBe(id);
  const items = [{ id: "i", term: "Milch", count: 2, checked: true, marketOverride: "mpreis", pinned: { dataKey: "mpreis", productId: "123" } }];
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ selectedMarkets: ["billa", "mpreis", "unimarkt", "mueller", "dm"], activeListId: "l", lists: [{ id: "l", name: "Alt", updatedAt: "2026-12-29", items }] }) });
  expect(loadState()).toMatchObject({ selectedMarkets: ["billa", "dm"], activeListId: "l", lists: [{ name: "Alt", items }] });
});
