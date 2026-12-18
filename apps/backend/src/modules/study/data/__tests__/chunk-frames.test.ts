/**
 * @file apps/backend/src/modules/study/data/__tests__/chunk-frames.test.ts
 * @description Seed validation for the curated chunk frames (Epic 35 / Story
 * 35-7, AC12, D6).
 *
 * Every glyph in every frame must exist in `content/seed/phase2/characters.json`
 * and carry an HSK 1–2 level (`character-hsk-levels.json` or `hskLevel`), and
 * every frame must segment into HSK 1–2 words from `words.json` (via
 * `word-hsk-levels.json`). Frames are unique and non-empty.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { CHUNK_FRAMES } from "../chunk-frames.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "../../../../..");
const PHASE2_DIR = path.resolve(BACKEND_ROOT, "../../content/seed/phase2");

interface SeedCharacter {
  id: string;
  glyph: string;
  hskLevel: number | null;
}

interface SeedCharacterHskLevel {
  characterId: string;
  hskLevel: number;
}

interface SeedWord {
  id: string;
  simplified: string | null;
  hskLevel: number | null;
}

interface SeedWordHskLevel {
  wordId: string;
  hskLevel: number;
}

const readJson = <T>(file: string): T =>
  JSON.parse(fs.readFileSync(path.join(PHASE2_DIR, file), "utf-8")) as T;

const seedCharacters = readJson<SeedCharacter[]>("characters.json");
const seedCharacterHskLevels = readJson<SeedCharacterHskLevel[]>("character-hsk-levels.json");
const seedWords = readJson<SeedWord[]>("words.json");
const seedWordHskLevels = readJson<SeedWordHskLevel[]>("word-hsk-levels.json");

const characterByGlyph = new Map<string, SeedCharacter>();
for (const character of seedCharacters) {
  if (!characterByGlyph.has(character.glyph)) {
    characterByGlyph.set(character.glyph, character);
  }
}

const characterLevelsById = new Map<string, Set<number>>();
for (const tag of seedCharacterHskLevels) {
  const levels = characterLevelsById.get(tag.characterId) ?? new Set<number>();
  levels.add(tag.hskLevel);
  characterLevelsById.set(tag.characterId, levels);
}

const wordLevelsById = new Map<string, Set<number>>();
for (const tag of seedWordHskLevels) {
  const levels = wordLevelsById.get(tag.wordId) ?? new Set<number>();
  levels.add(tag.hskLevel);
  wordLevelsById.set(tag.wordId, levels);
}

const isHsk12 = (levels: ReadonlySet<number> | undefined, fallback: number | null): boolean => {
  if (levels && levels.size > 0) return levels.has(1) || levels.has(2);
  return fallback === 1 || fallback === 2;
};

/** HSK 1–2 word texts, used to check every frame segments into seed words. */
const hsk12Words = new Set<string>();
for (const word of seedWords) {
  if (!word.simplified) continue;
  if (isHsk12(wordLevelsById.get(word.id), word.hskLevel)) {
    hsk12Words.add(word.simplified);
  }
}

function glyphIsSeedHsk12(glyph: string): boolean {
  const character = characterByGlyph.get(glyph);
  if (!character) return false;
  return isHsk12(characterLevelsById.get(character.id), character.hskLevel);
}

function canSegmentIntoHsk12Words(frame: string): boolean {
  const glyphs = Array.from(frame);
  const reachable = new Array<boolean>(glyphs.length + 1).fill(false);
  reachable[0] = true;
  for (let start = 0; start < glyphs.length; start += 1) {
    if (!reachable[start]) continue;
    for (let end = start + 1; end <= glyphs.length; end += 1) {
      if (hsk12Words.has(glyphs.slice(start, end).join(""))) {
        reachable[end] = true;
      }
    }
  }
  return reachable[glyphs.length];
}

describe("CHUNK_FRAMES data validation (Story 35-7, AC12)", () => {
  it("contains ~24 unique, non-empty frames with pinyin and gloss", () => {
    expect(CHUNK_FRAMES).toHaveLength(24);
    expect(new Set(CHUNK_FRAMES.map((entry) => entry.frame)).size).toBe(CHUNK_FRAMES.length);

    for (const entry of CHUNK_FRAMES) {
      expect(entry.frame.trim().length, "frame non-empty").toBeGreaterThan(0);
      expect(entry.pinyin.trim().length, `pinyin for ${entry.frame}`).toBeGreaterThan(0);
      expect(entry.gloss.trim().length, `gloss for ${entry.frame}`).toBeGreaterThan(0);
    }
  });

  it("uses only glyphs that exist in the seed and are HSK 1–2", () => {
    for (const entry of CHUNK_FRAMES) {
      const glyphs = Array.from(entry.frame);
      expect(glyphs.length, `glyphs for ${entry.frame}`).toBeGreaterThan(0);
      for (const glyph of glyphs) {
        expect(glyphIsSeedHsk12(glyph), `glyph ${glyph} in ${entry.frame} is seed HSK 1–2`).toBe(
          true,
        );
      }
    }
  });

  it("segments every frame into HSK 1–2 words that exist in the seed", () => {
    for (const entry of CHUNK_FRAMES) {
      expect(
        canSegmentIntoHsk12Words(entry.frame),
        `frame ${entry.frame} segments into HSK 1–2 seed words`,
      ).toBe(true);
    }
  });
});
