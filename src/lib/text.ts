import type { BaseUnit, DesiredQuantity } from "./types";

/** Text-Normalisierung für die Produktsuche. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Normalisiert Prozentangaben wie "3,5 %", "3.5%" oder "0,5%" in ein stabiles Token ("3_5pct"). */
export function percentTokens(s: string): string[] {
  const out = new Set<string>();
  for (const m of s.matchAll(/\b(\d{1,2})(?:[.,](\d))?\s*%/g)) {
    const whole = Number(m[1]);
    const frac = m[2] ?? "0";
    if (whole <= 99) out.add(frac === "0" ? `${whole}pct` : `${whole}_${frac}pct`);
  }
  return [...out];
}

/** Zerlegt Text in Wörter; Bindestrich-Wörter und Prozentangaben (z. B. 3,5%) werden erhalten. */
export function words(s: string): string[] {
  const n = normalize(s);
  const out = new Set<string>(percentTokens(n));
  const cleaned = n.replace(/\b\d{1,2}(?:[.,]\d)?\s*%/g, " ");
  for (const raw of cleaned.split(/[^a-z0-9-]+/)) {
    if (!raw) continue;
    const joined = raw.replace(/-/g, "");
    if (joined.length > 1) out.add(joined);
    for (const part of raw.split("-")) if (part.length > 1) out.add(part);
  }
  return [...out];
}

/** Wörter, die keine Produktart beschreiben und bei der Suche ignoriert werden. */
const STOP = new Set(["und", "mit", "oder", "der", "die", "das", "von", "fuer", "fett"]);

/** Endungen, die bei Mehrzahl/Beugung angehängt werden (Banane → Bananen). */
const SUFFIXES = ["", "e", "n", "en", "s", "er", "es", "nen"];

/**
 * Bewertet, wie gut ein Suchwort zu einem Wort im Produktnamen passt.
 *  3 = gleiches Wort (ggf. Mehrzahl)
 *  2 = zusammengesetztes Wort, dessen letzter Teil das Suchwort ist (Voll*milch*, Heu*milch*)
 *  0 = passt nicht. "Milchschokolade" passt bewusst NICHT zu "Milch": im Deutschen
 *      bestimmt der letzte Wortteil, was ein Produkt ist.
 */
export function wordScore(term: string, word: string): number {
  if (term.endsWith("pct")) return word === term ? 3 : 0;
  if ((term === "aepfel" && word === "apfel") || (term === "apfel" && word === "aepfel")) return 3;
  for (const suf of SUFFIXES) {
    if (word === term + suf) return 3;
  }
  if (term.length >= 3) {
    for (const suf of SUFFIXES) {
      const t = term + suf;
      if (word.length > t.length + 2 && word.endsWith(t)) return 2;
    }
  }
  // Suchwort in Mehrzahl, Produkt in Einzahl (Bananen → Banane)
  for (const suf of SUFFIXES) {
    if (suf && term.endsWith(suf) && word === term.slice(0, -suf.length)) return 3;
  }
  return 0;
}

export function termWords(term: string): string[] {
  const w = words(term).filter((x) => !STOP.has(x) && !/^\d+$/.test(x));
  return w.length ? w : words(term);
}

function toBaseQuantity(rawAmount: string, rawUnit: string): DesiredQuantity | null {
  const n = Number(rawAmount.replace(",", "."));
  if (!Number.isFinite(n) || n <= 0 || n > 100000) return null;
  const u = normalize(rawUnit).replace(/\.$/, "");
  let unit: BaseUnit;
  let factor = 1;
  if (u === "g" || u === "gr" || u === "gramm") unit = "g";
  else if (u === "kg" || u === "kilogramm") { unit = "g"; factor = 1000; }
  else if (u === "ml" || u === "milliliter") unit = "ml";
  else if (u === "cl") { unit = "ml"; factor = 10; }
  else if (u === "l" || u === "liter") { unit = "ml"; factor = 1000; }
  else if (u === "stk" || u === "stueck") unit = "stk";
  else return null;
  const quantity = Math.round(n * factor * 100) / 100;
  return quantity > 0 ? { quantity, unit } : null;
}

const AMOUNT_UNIT = "(kg|kilogramm|g|gr|gramm|l|liter|ml|milliliter|cl|stk\\.?|stück|stueck)";
const LEADING_AMOUNT = new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*${AMOUNT_UNIT}\\b\\s+(.+)$`, "i");
const TRAILING_AMOUNT = new RegExp(`^(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s*${AMOUNT_UNIT}$`, "i");

/**
 * Erkennt eine gewünschte Einkaufsmenge am Anfang oder Ende eines Eintrags,
 * z. B. "500 g Butter", "Butter 500g", "1,5 l Milch", "10 Stk Eier".
 * Prozentangaben wie "3,5%" bleiben Teil des Suchbegriffs.
 */
export function parseDesiredQuery(rawTerm: string): { searchTerm: string; desired: DesiredQuantity | null } {
  const trimmed = rawTerm.trim();
  const lead = LEADING_AMOUNT.exec(trimmed);
  if (lead) {
    const desired = toBaseQuantity(lead[1], lead[2]);
    const rest = lead[3].trim();
    if (desired && rest.length >= 2) return { searchTerm: rest, desired };
  }
  const trail = TRAILING_AMOUNT.exec(trimmed);
  if (trail) {
    const desired = toBaseQuantity(trail[2], trail[3]);
    const rest = trail[1].trim();
    if (desired && rest.length >= 2) return { searchTerm: rest, desired };
  }
  return { searchTerm: trimmed, desired: null };
}
