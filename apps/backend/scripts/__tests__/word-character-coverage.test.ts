/**
 * @file apps/backend/scripts/__tests__/word-character-coverage.test.ts
 * @description Unit tests for the HSK 1-2 word -> character coverage helper
 *   used by verify-pipeline.ts Phase 3.
 */
import { describe, it, expect } from "vitest";
import {
  checkHskWordCharacterCoverage,
  type CharacterGlyph,
  type HskWordRow,
  type WordCharacterLite,
  type WordRowLite,
} from "../verify/word-character-coverage.js";

/**
 * Build `count` covered HSK 1-2 words, each simplified as "字" and linked to
 * the single character glyph "字".
 */
function coveredFixture(count: number): {
  hskWordLevels: HskWordRow[];
  words: WordRowLite[];
  wordCharacters: WordCharacterLite[];
  characters: CharacterGlyph[];
} {
  const hskWordLevels: HskWordRow[] = [];
  const words: WordRowLite[] = [];
  const wordCharacters: WordCharacterLite[] = [];
  for (let i = 0; i < count; i++) {
    const wordId = `w_${i}`;
    hskWordLevels.push({ wordId, hskLevel: i % 2 === 0 ? 1 : 2 });
    words.push({ id: wordId, simplified: "字" });
    wordCharacters.push({ wordId, characterId: "c_zi" });
  }
  const characters: CharacterGlyph[] = [{ id: "c_zi", glyph: "字" }];
  return { hskWordLevels, words, wordCharacters, characters };
}

describe("checkHskWordCharacterCoverage", () => {
  it("passes a 500-word covered fixture and ignores a non-HSK word with no junction rows", () => {
    const fixture = coveredFixture(500);
    fixture.words.push({ id: "w_non_hsk", simplified: "猫" });

    const result = checkHskWordCharacterCoverage(fixture);

    expect(result.ok).toBe(true);
    expect(result.failures).toEqual([]);
    expect(result.hskJunctionRows).toBe(500);
    expect(result.hskDistinctWords).toBe(500);
    expect(result.coveredWords).toBe(500);
    expect(result.unlinkedWordIds).toEqual([]);
    expect(result.unresolvedWordIds).toEqual([]);
    expect(result.unlinkedWordIds).not.toContain("w_non_hsk");
    expect(result.unresolvedWordIds).not.toContain("w_non_hsk");
  });

  it("fails the floor when covered HSK 1-2 words are below 500", () => {
    const result = checkHskWordCharacterCoverage(coveredFixture(3));

    expect(result.ok).toBe(false);
    expect(result.hskDistinctWords).toBe(3);
    expect(result.coveredWords).toBe(3);
    expect(result.unlinkedWordIds).toEqual([]);
    expect(result.unresolvedWordIds).toEqual([]);
    expect(result.failures.join(" ")).toContain("below the coverage floor of 500");
  });

  it("reports a word with zero WordCharacter rows as unlinked", () => {
    const fixture = coveredFixture(500);
    fixture.wordCharacters = fixture.wordCharacters.filter((wc) => wc.wordId !== "w_0");

    const result = checkHskWordCharacterCoverage(fixture);

    expect(result.ok).toBe(false);
    expect(result.unlinkedWordIds).toEqual(["w_0"]);
    expect(result.unresolvedWordIds).toEqual([]);
    expect(result.coveredWords).toBe(499);
    expect(result.failures.join(" ")).toContain("zero WordCharacter rows");
  });

  it("reports a word whose constituent glyph does not resolve via WordCharacter", () => {
    const fixture = coveredFixture(500);
    const target = fixture.words.find((w) => w.id === "w_0")!;
    target.simplified = "你好";
    fixture.wordCharacters = fixture.wordCharacters.filter((wc) => wc.wordId !== "w_0");
    fixture.wordCharacters.push({ wordId: "w_0", characterId: "c_ni" });
    fixture.characters.push({ id: "c_ni", glyph: "你" });

    const result = checkHskWordCharacterCoverage(fixture);

    expect(result.ok).toBe(false);
    expect(result.unlinkedWordIds).toEqual([]);
    expect(result.unresolvedWordIds).toEqual(["w_0"]);
    expect(result.coveredWords).toBe(499);
    expect(result.failures.join(" ")).toContain("not resolved to a Character");
  });

  it("does not treat a null or empty simplified form as unresolved", () => {
    const fixture = coveredFixture(500);
    fixture.words.find((w) => w.id === "w_0")!.simplified = null;
    fixture.words.find((w) => w.id === "w_1")!.simplified = "";

    const result = checkHskWordCharacterCoverage(fixture);

    expect(result.ok).toBe(true);
    expect(result.unresolvedWordIds).toEqual([]);
    expect(result.coveredWords).toBe(500);
  });

  it("does not double-count distinct words when a word carries multiple HSK level rows", () => {
    const fixture = coveredFixture(1);
    fixture.hskWordLevels.push({ wordId: "w_0", hskLevel: 2 });

    const result = checkHskWordCharacterCoverage(fixture);

    expect(result.hskJunctionRows).toBe(2);
    expect(result.hskDistinctWords).toBe(1);
    expect(result.coveredWords).toBe(1);
    expect(result.unlinkedWordIds).toEqual([]);
    expect(result.unresolvedWordIds).toEqual([]);
  });

  it("ignores HSK rows outside levels 1-2", () => {
    const fixture = coveredFixture(500);
    fixture.hskWordLevels.push({ wordId: "w_hsk3", hskLevel: 3 });

    const result = checkHskWordCharacterCoverage(fixture);

    expect(result.ok).toBe(true);
    expect(result.hskJunctionRows).toBe(500);
    expect(result.hskDistinctWords).toBe(500);
    expect(result.unlinkedWordIds).not.toContain("w_hsk3");
  });
});
