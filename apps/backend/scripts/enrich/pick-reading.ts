/**
 * Which CC-CEDICT entry a word takes when its spelling has several readings.
 * The first entry in the file is often a surname, a variant or a rare reading
 * (看 kān, 说 shuì), so it is only the last tie-break.
 */

export interface ReadingEntry {
  traditional?: string;
  pinyinRaw: string;
  pinyinNumbered: string;
  definitions: string[];
}

export interface CuratedWordReading {
  simplified: string;
  pinyin: string;
  /** Set when one simplified spelling merges two words (后 is also 後). */
  traditional?: string;
}

const MINOR = /^(surname |variant of |old variant of |used in |see |\(archaic\))/;
const TONE_MARKS: Record<string, string> = {
  "\u0304": "1",
  "\u0301": "2",
  "\u030c": "3",
  "\u0300": "4",
};

/** "kàn" -> "kan4", matching CC-CEDICT's numbered form (ü is written "u:"). */
export function toNumbered(marked: string): string {
  const parts = [...marked.toLowerCase().normalize("NFD")];
  const tone = parts.map((c) => TONE_MARKS[c]).find(Boolean) ?? "5";
  const base = parts.filter((c) => !TONE_MARKS[c]).join("");
  return base.normalize("NFC").replace("ü", "u:") + tone;
}

const numberedOf = (entry: ReadingEntry) => entry.pinyinNumbered || entry.pinyinRaw;

function isMinor(entry: ReadingEntry): boolean {
  // A capitalised reading is a proper noun.
  return /^[A-Z]/.test(numberedOf(entry)) || MINOR.test(entry.definitions[0] ?? "");
}

/**
 * Order of precedence: curated reading (throws when no entry has it), then a
 * main sense over a minor one, then the character's usual reading, then file order.
 */
export function pickReading<T extends ReadingEntry>(
  entries: T[],
  usual?: string,
  curated?: CuratedWordReading,
): T | undefined {
  if (curated) {
    const found = entries.find(
      (e) =>
        numberedOf(e) === curated.pinyin &&
        (!curated.traditional || e.traditional === curated.traditional),
    );
    if (!found) {
      throw new Error(`Curated reading "${curated.pinyin}" of ${curated.simplified} has no entry`);
    }
    return found;
  }
  const usualNumbered = usual ? toNumbered(usual) : null;
  const score = (e: ReadingEntry) =>
    (isMinor(e) ? 2 : 0) + (numberedOf(e).toLowerCase() === usualNumbered ? 0 : 1);
  return [...entries].sort((a, b) => score(a) - score(b))[0];
}
