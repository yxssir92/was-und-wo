import type { BaseUnit, Product } from "./types";

export function euro(cents: number): string {
  return (cents / 100).toLocaleString("de-AT", { style: "currency", currency: "EUR" });
}

export function unitPriceLabel(p: Pick<Product, "unitPrice" | "unit">): string {
  return `${euro(p.unitPrice)} / ${baseLabel(p.unit)}`;
}

export function baseLabel(u: BaseUnit): string {
  return u === "g" ? "kg" : u === "ml" ? "l" : "Stk";
}

export function quantityLabel(p: Pick<Product, "quantity" | "unit" | "soldByWeight">): string {
  if (p.soldByWeight) return "Lose Ware · Preisbasis 1 kg";
  const q = p.quantity;
  if (p.unit === "g") return q >= 1000 ? `${fmt(q / 1000)} kg` : `${fmt(q)} g`;
  if (p.unit === "ml") return q >= 1000 ? `${fmt(q / 1000)} l` : `${fmt(q)} ml`;
  return `${fmt(q)} Stk`;
}

export function purchaseQuantityLabel(p: Product | undefined, count: number): string {
  return p?.soldByWeight ? `${fmt(count)} kg` : `${fmt(count)} ×`;
}

const fmt = (n: number) => n.toLocaleString("de-AT", { maximumFractionDigits: 2 });
