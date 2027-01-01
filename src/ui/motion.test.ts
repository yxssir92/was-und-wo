import { afterEach, describe, expect, it, vi } from "vitest";
import { createViewNavigation, scrollBoundary } from "./motion";

afterEach(() => vi.unstubAllGlobals());
function platform(reduce = false, api = true) {
  const pending: (() => void)[] = [];
  const skip = vi.fn();
  const animate = vi.fn(() => ({ cancel: vi.fn(), finished: Promise.resolve() }));
  vi.stubGlobal("window", { matchMedia: () => ({ matches: reduce }) });
  vi.stubGlobal("document", {
    getElementById: () => ({ animate }),
    startViewTransition: api ? (update: () => void) => {
      pending.push(update);
      return { skipTransition: skip, ready: Promise.resolve(), finished: new Promise(() => {}) };
    } : undefined,
  });
  return { pending, skip, animate };
}

describe("Ansichtswechsel", () => {
  it("führt bei schnellen Richtungswechseln nur das letzte Ziel aus", () => {
    const { pending, skip } = platform(); const commit = vi.fn();
    const navigation = createViewNavigation("markets", commit);
    navigation.navigate("list"); navigation.navigate("split"); navigation.navigate("compare");
    pending[1](); pending[0](); pending[2]();
    expect(commit.mock.calls).toEqual([["compare"]]); expect(skip).toHaveBeenCalled();
  });
  it("fokussiert bei gleicher Ansicht oder Rückkehr vor dem Commit nicht neu", () => {
    const { pending } = platform(); const commit = vi.fn(); const navigation = createViewNavigation("markets", commit);
    navigation.navigate("markets"); navigation.navigate("list"); navigation.navigate("markets"); pending[0]();
    expect(commit).not.toHaveBeenCalled();
  });
  it("aktualisiert bei reduzierter Bewegung sofort und ohne Animation", () => {
    const { pending, animate } = platform(true); const commit = vi.fn();
    createViewNavigation("markets", commit).navigate("split");
    expect(commit).toHaveBeenCalledWith("split"); expect(pending).toHaveLength(0); expect(animate).not.toHaveBeenCalled();
  });
  it("wechselt bei langen Listen ohne Snapshot und verwirft noch ausstehende Übergänge", () => {
    const { pending, animate, skip } = platform(); const commit = vi.fn();
    const navigation = createViewNavigation("markets", commit);
    navigation.navigate("list");
    navigation.navigate("compare", false);
    pending[0]();
    expect(commit.mock.calls).toEqual([["compare"]]);
    expect(pending).toHaveLength(1); expect(skip).toHaveBeenCalled(); expect(animate).not.toHaveBeenCalled();
  });
  it("behält ohne View Transitions sofortige Navigation und einen kleinen Eingangseffekt", () => {
    const { animate } = platform(false, false); const commit = vi.fn();
    createViewNavigation("markets", commit).navigate("list");
    expect(commit).toHaveBeenCalledWith("list"); expect(animate).toHaveBeenCalledOnce();
  });
  it("bleibt bei einem API-Fehler benutzbar und verwirft nach Unmount alte Callbacks", () => {
    const { pending } = platform(); const commit = vi.fn(); const navigation = createViewNavigation("markets", commit);
    navigation.navigate("list"); navigation.dispose(); pending[0](); expect(commit).not.toHaveBeenCalled();
    vi.stubGlobal("document", { startViewTransition: () => { throw new Error("unsupported"); }, getElementById: () => null });
    createViewNavigation("markets", commit).navigate("compare"); expect(commit).toHaveBeenCalledWith("compare");
  });
});

it("erkennt tatsächliche Scrollgrenzen, ohne kurze Seiten als Grenze zu melden", () => {
  expect(scrollBoundary(0, 2000, 800, -5)).toBe("top");
  expect(scrollBoundary(1200, 2000, 800, 5)).toBe("bottom");
  expect(scrollBoundary(400, 2000, 800, 5)).toBeNull();
  expect(scrollBoundary(0, 600, 800, 5)).toBeNull();
  expect(scrollBoundary(1200, 2000, 800, -5)).toBeNull();
});
