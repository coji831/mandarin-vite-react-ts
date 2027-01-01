/**
 * @file apps/backend/tests/integration/study-tags-seed.test.ts
 * @description Data guard for Epic 27 / Story 27-7. Reads files only — no DB.
 *
 * The three tags are DERIVED; these assertions pin the derivation so the data
 * cannot drift from the rule its own `derivedFrom` note states:
 *   handwriting subset = L1-2 characters by frequencyRank, first 100
 *   casualSpokenRank   = words by frequencyRank, ranks 1..200
 *   isFoundationalAnchor = the first 100 of that same ordering
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

const CONTENT = path.resolve(process.cwd(), "../../content/seed/phase2");

interface CharacterRow {
  id: string;
  hskLevel: number | null;
  frequencyRank: number | null;
}

interface WordRow {
  id: string;
  frequencyRank: number | null;
}

interface CharacterTags {
  derivedFrom: string;
  isHskHandwritingSubset: string[];
}

interface WordTags {
  derivedFrom: string;
  casualSpokenRank: Array<{ wordId: string; rank: number }>;
  isFoundationalAnchor: string[];
}

const characters: CharacterRow[] = JSON.parse(
  fs.readFileSync(path.join(CONTENT, "characters.json"), "utf-8"),
);
const words: WordRow[] = JSON.parse(fs.readFileSync(path.join(CONTENT, "words.json"), "utf-8"));
const characterTags: CharacterTags = JSON.parse(
  fs.readFileSync(path.join(CONTENT, "character-tags.json"), "utf-8"),
);
const wordTags: WordTags = JSON.parse(
  fs.readFileSync(path.join(CONTENT, "word-tags.json"), "utf-8"),
);

function byFrequency<T extends { frequencyRank: number | null }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const left = a.frequencyRank ?? Number.MAX_SAFE_INTEGER;
    const right = b.frequencyRank ?? Number.MAX_SAFE_INTEGER;
    return left - right;
  });
}

describe("study tags (Story 27-7)", () => {
  it("flags exactly 102 HSK 1-2 characters with a stated derivation", () => {
    const flagged = characterTags.isHskHandwritingSubset;
    const levelById = new Map(characters.map((row) => [row.id, row.hskLevel]));

    expect(flagged).toHaveLength(102);
    expect(new Set(flagged).size).toBe(102);
    expect(flagged.every((id) => levelById.get(id) === 1 || levelById.get(id) === 2)).toBe(true);
    expect(characterTags.derivedFrom).toMatch(/DERIVED/);
  });

  it("derives the subset from frequencyRank within L1-2, not by arbitrary ids", () => {
    // Epic 55 / Story 55-1 appends 茶 (ch_33590) and 喝 (ch_21917) to the frequency-derived first 100.
    const expected = [
      ...byFrequency(characters.filter((row) => row.hskLevel === 1 || row.hskLevel === 2))
        .slice(0, 100)
        .map((row) => row.id),
      "ch_33590",
      "ch_21917",
    ];

    expect(characterTags.isHskHandwritingSubset).toEqual(expected);
  });

  it("ranks exactly the top 200 words by frequencyRank", () => {
    const expected = byFrequency(words)
      .slice(0, 200)
      .map((row, index) => ({ wordId: row.id, rank: index + 1 }));

    expect(wordTags.casualSpokenRank).toEqual(expected);
    expect(wordTags.derivedFrom).toMatch(/DERIVED/);
    expect(wordTags.derivedFrom).toMatch(/frequencyRank/);
  });

  it("anchors the first 100 of that same ordering", () => {
    const expected = byFrequency(words)
      .slice(0, 100)
      .map((row) => row.id);

    expect(wordTags.isFoundationalAnchor).toEqual(expected);
  });
});
