import { MARKETS } from "./markets";
import type { ListItem, ShoppingList } from "./types";

const KEY = "wasundwo:v1";
export interface AppState {
  selectedMarkets: string[];
  lists: ShoppingList[];
  activeListId: string | null;
}
export const newId = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
export function emptyList(name = "Meine Einkaufsliste"): ShoppingList {
  return { id: newId(), name, items: [], updatedAt: new Date().toISOString() };
}
function validItem(item: unknown): item is ListItem {
  if (!item || typeof item !== "object") return false;
  const i = item as ListItem;
  return typeof i.id === "string" && typeof i.term === "string" && i.term.trim().length > 0 &&
    Number.isInteger(i.count) && i.count >= 1 && i.count <= 999 &&
    (i.desired === undefined || (typeof i.desired?.quantity === "number" && Number.isFinite(i.desired.quantity) && i.desired.quantity > 0 && ["g", "ml", "stk"].includes(i.desired.unit))) &&
    (i.checked === undefined || typeof i.checked === "boolean") &&
    (i.marketOverride === undefined || typeof i.marketOverride === "string") &&
    (i.pinned === undefined || (typeof i.pinned?.dataKey === "string" && typeof i.pinned?.productId === "string"));
}
export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as AppState;
      if (s && Array.isArray(s.lists) && Array.isArray(s.selectedMarkets)) {
        const lists = s.lists.filter((l) => l && typeof l.id === "string" && typeof l.name === "string" &&
          typeof l.updatedAt === "string" && Array.isArray(l.items) && l.items.every(validItem));
        if (lists.length) return { lists, selectedMarkets: s.selectedMarkets.filter((id) => MARKETS.some((m) => m.id === id)),
          activeListId: lists.some((l) => l.id === s.activeListId) ? s.activeListId : lists[0].id };
      }
    }
  } catch { /* Beschädigte Daten nicht verwenden. */ }
  const list = emptyList();
  return { selectedMarkets: [], lists: [list], activeListId: list.id };
}
export function saveState(s: AppState): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; }
  catch { return false; }
}
