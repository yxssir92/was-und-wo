import type { BaseUnit, DesiredQuantity, Product } from "./types";

export function euro(cents: number): string {
  return (cents / 100).toLocaleString("de-AT", { style: "currency", currency: "EUR" });
}

export function unitPriceLabel(p: Pick<Product, "unitPrice" | "unit">): string {
  return `${euro(p.unitPrice)} / ${baseLabel(p.unit)}`;
}

export function baseLabel(u: BaseUnit): string {
  return u === "g" ? "kg" : u === "ml" ? "l" : "Stk";
}

export function formatAmount(quantity: number, unit: BaseUnit): string {
  if (unit === "g") return quantity >= 1000 ? `${fmt(quantity / 1000)} kg` : `${fmt(quantity)} g`;
  if (unit === "ml") return quantity >= 1000 ? `${fmt(quantity / 1000)} l` : `${fmt(quantity)} ml`;
  return `${fmt(quantity)} Stk`;
}

export function quantityLabel(p: Pick<Product, "quantity" | "unit" | "soldByWeight">): string {
  if (p.soldByWeight) return "Lose Ware · Preisbasis 1 kg";
  return formatAmount(p.quantity, p.unit);
}

export function purchaseQuantityLabel(
  p: Product | undefined,
  count: number,
  desired?: DesiredQuantity | null,
): string {
  if (desired) return formatAmount(desired.quantity, desired.unit);
  return p?.soldByWeight ? `${fmt(count)} kg` : `${fmt(count)} ×`;
}

const fmt = (n: number) => n.toLocaleString("de-AT", { maximumFractionDigits: 2 });
