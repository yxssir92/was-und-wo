/** Aktualität eines Preises – wird überall in der App sichtbar gemacht. */
export type Freshness = "aktuell" | "aelter" | "veraltet";

export const FRESH_HOURS = 48;
export const STALE_DAYS = 7;

export function freshness(fetchedAt: Date, now: Date = new Date()): Freshness {
  const hours = (now.getTime() - fetchedAt.getTime()) / 36e5;
  if (!Number.isFinite(hours) || hours < -1) return "veraltet";
  if (hours <= FRESH_HOURS) return "aktuell";
  if (hours <= STALE_DAYS * 24) return "aelter";
  return "veraltet";
}

export const FRESHNESS_LABEL: Record<Freshness, string> = {
  aktuell: "aktuell",
  aelter: "älter",
  veraltet: "veraltet",
};

/** Nur aktuelle Preise werden für Vorschläge und manuelle Zuordnungen verwendet. */
export const usableForSuggestion = (f: Freshness) => f === "aktuell";

export function formatDate(d: Date): string {
  return d.toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDateTime(d: Date): string {
  return d.toLocaleString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
