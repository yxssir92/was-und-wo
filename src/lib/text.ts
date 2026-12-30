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

/** Zerlegt Text in Wörter; Bindestrich-Wörter werden zusätzlich als Ganzes behalten. */
export function words(s: string): string[] {
  const n = normalize(s);
  const out = new Set<string>();
  for (const raw of n.split(/[^a-z0-9-]+/)) {
    if (!raw) continue;
    const joined = raw.replace(/-/g, "");
    if (joined.length > 1) out.add(joined);
    for (const part of raw.split("-")) if (part.length > 1) out.add(part);
  }
  return [...out];
}

/** Wörter, die keine Produktart beschreiben und bei der Suche ignoriert werden. */
const STOP = new Set(["und", "mit", "oder", "der", "die", "das", "von", "fuer"]);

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
