import { afterEach, expect, it, vi } from "vitest";
import { MARKETS } from "./markets";
import { loadState } from "./storage";

afterEach(() => vi.unstubAllGlobals());
it("enthält alle österreichischen Heiße-Preise-Händler und erhält alte sowie neue Marktauswahlen", () => {
  const ids = MARKETS.map((m) => m.id);
  for (const id of ["billa", "spar", "hofer", "lidl", "penny", "mpreis", "unimarkt", "dm", "bipa", "mueller"]) expect(ids).toContain(id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ["unimarkt", "mueller"]) expect(MARKETS.find((m) => m.id === id)?.dataKey).toBe(null);
  for (const id of ["mpreis", "dm", "bipa"]) expect(MARKETS.find((m) => m.id === id)?.dataKey).toBe(id);
  const items = [{ id: "i", term: "Milch", count: 2, checked: true, marketOverride: "billa" }];
  vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ selectedMarkets: ["billa", "mpreis", "dm"], activeListId: "l", lists: [{ id: "l", name: "Alt", updatedAt: "2026-12-29", items }] }) });
  expect(loadState()).toMatchObject({ selectedMarkets: ["billa", "mpreis", "dm"], lists: [{ items }] });
});
