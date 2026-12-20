/**
 * @file apps/backend/src/modules/retrieval/__tests__/seed-golden-queries.test.ts
 * @description Epic 42 seed golden query measurement. Runs DeterministicRetriever over the seed
 * fixture (`fixtures/seed-golden-queries.json`) with an in-memory content source built from the
 * committed word list (`content/words/words.json`, glyphs from `content/words/index.json` ids) and
 * CC-CEDICT pinyin converted to tone marks (`content/seed/phase1/cc-cedict-entries.json`).
 * Reports top-1 accuracy over the rows that have an expected id and the low-confidence rate over
 * all rows, and asserts the recorded floor and ceiling. Not a labelled production set.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DeterministicRetriever } from "../index.js";
import { InMemoryWordContentSource } from "../services/__tests__/InMemoryWordContentSource.js";
import type { RetrievalWordCandidate } from "../types/index.js";

/** Measured 2026-12-20: 30 of 36 expected-id rows at top-1 (see verification-artifact-42-8.md G1). */
const TOP1_FLOOR = 30 / 36;
/** Measured 2026-12-20: 17 of 40 rows with confidence other than high. */
const LOW_CONFIDENCE_CEILING = 17 / 40;

interface SeedRow {
  query: string;
  kind: string;
  expectedContentId: string | null;
}

interface SeedFixture {
  source: string;
  description: string;
  rows: SeedRow[];
}

interface WordsFile {
  words: Record<string, { simplified?: unknown; hskLevel?: unknown }>;
}

interface CedictEntry {
  simplified: string;
  pinyinNumbered: string;
}

const TONE_MARKS: Record<string, string> = {
  a: "āáǎà",
  e: "ēéěè",
  i: "īíǐì",
  o: "ōóǒò",
  u: "ūúǔù",
  ü: "ǖǘǚǜ",
};

/** Converts one numbered CC-CEDICT syllable (e.g. "hao4", "Lu:3") to a tone-marked syllable. */
export function toneMarkSyllable(numbered: string): string | null {
  const match = /^([a-zA-Z:]+)([1-5])?$/.exec(numbered.trim());
  if (!match) return null;
  const base = match[1].toLowerCase().replace(/u:/g, "ü");
  const tone = match[2] ? Number(match[2]) : 5;
  if (tone === 5) return base;
  let vowel: string | undefined;
  if (base.includes("a")) vowel = "a";
  else if (base.includes("e")) vowel = "e";
  else if (base.includes("ou")) vowel = "o";
  else {
    for (let i = base.length - 1; i >= 0; i -= 1) {
      if ("iouü".includes(base[i])) {
        vowel = base[i];
        break;
      }
    }
  }
  if (!vowel) return base;
  const index = base.indexOf(vowel);
  return base.slice(0, index) + TONE_MARKS[vowel][tone - 1] + base.slice(index + 1);
}

/** Converts a numbered CC-CEDICT reading (e.g. "ai4 hao4") to tone marks; null when any syllable fails. */
export function toneMarkReading(numbered: string): string | null {
  const parts = numbered.split(/\s+/).map(toneMarkSyllable);
  if (parts.some((part) => part === null)) return null;
  return parts.join(" ");
}

function loadSeedCandidates(): RetrievalWordCandidate[] {
  const wordsUrl = new URL("../../../../../../content/words/words.json", import.meta.url);
  const cedictUrl = new URL(
    "../../../../../../content/seed/phase1/cc-cedict-entries.json",
    import.meta.url,
  );
  const wordsFile = JSON.parse(readFileSync(wordsUrl, "utf8")) as WordsFile;
  const cedict = JSON.parse(readFileSync(cedictUrl, "utf8")) as CedictEntry[];

  const firstReading = new Map<string, string>();
  for (const entry of cedict) {
    if (!firstReading.has(entry.simplified))
      firstReading.set(entry.simplified, entry.pinyinNumbered);
  }

  return Object.entries(wordsFile.words).map(([contentId, word]) => {
    const simplified = typeof word.simplified === "string" ? word.simplified : null;
    const reading = simplified === null ? undefined : firstReading.get(simplified);
    return {
      contentId,
      simplified,
      pinyin: reading === undefined ? null : toneMarkReading(reading),
      hskLevels: typeof word.hskLevel === "number" ? [word.hskLevel] : [],
    };
  });
}

function loadSeedRows(): SeedFixture {
  const fixtureUrl = new URL("./fixtures/seed-golden-queries.json", import.meta.url);
  return JSON.parse(readFileSync(fixtureUrl, "utf8")) as SeedFixture;
}

describe("seed golden query set, DeterministicRetriever", () => {
  it("measures top-1 accuracy and low-confidence rate over the seed rows", async () => {
    const fixture = loadSeedRows();
    const retriever = new DeterministicRetriever(
      new InMemoryWordContentSource(loadSeedCandidates()),
    );

    let expectedTotal = 0;
    let top1Correct = 0;
    let lowConfidence = 0;
    for (const row of fixture.rows) {
      const result = await retriever.retrieve({
        text: row.query,
        kind: "word",
        scope: {},
        limit: 5,
      });
      if (result.confidence !== "high") lowConfidence += 1;
      if (row.expectedContentId === null) continue;
      expectedTotal += 1;
      const top = result.hits[0] ?? result.candidates[0];
      if (top !== undefined && top.contentId === row.expectedContentId) top1Correct += 1;
    }

    const top1Accuracy = top1Correct / expectedTotal;
    const lowConfidenceRate = lowConfidence / fixture.rows.length;
    expect(top1Accuracy).toBeGreaterThanOrEqual(TOP1_FLOOR);
    expect(lowConfidenceRate).toBeLessThanOrEqual(LOW_CONFIDENCE_CEILING);
  });

  it("has seed data with the recorded source and 30 to 50 rows", () => {
    const fixture = loadSeedRows();
    expect(fixture.source).toBe("seed-authored-2026-12-20");
    expect(fixture.rows.length).toBeGreaterThanOrEqual(30);
    expect(fixture.rows.length).toBeLessThanOrEqual(50);
    expect(fixture.rows.some((row) => row.expectedContentId === null)).toBe(true);
  });

  it("converts numbered CC-CEDICT readings to tone marks", () => {
    expect(toneMarkReading("ai4 hao4")).toBe("ài hào");
    expect(toneMarkReading("bei3 jing1")).toBe("běi jīng");
    expect(toneMarkReading("ba5")).toBe("ba");
    expect(toneMarkReading("Lu:3")).toBe("lǚ");
  });
});
