import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as barrel from "../index.js";
import {
  SKILL_DIMENSIONS,
  SKILL_DIMENSION_VALUES,
  SRS_ITEM_TYPES,
  isSkillDimension,
  REVIEW_ITEM_TYPE_ALIASES,
  normalizeReviewItemType,
} from "../srs.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DTS_SOURCE = fs.readFileSync(path.resolve(__dirname, "../index.d.ts"), "utf-8");

describe("SRS skill dimensions (Epic 27 / Story 27-2)", () => {
  it("declares exactly the four dimensions, in order", () => {
    expect(SKILL_DIMENSION_VALUES).toEqual([
      "audio_spoken",
      "digital_recognition",
      "handwriting",
      "grammar_usage",
    ]);
    expect(SKILL_DIMENSIONS.AUDIO_SPOKEN).toBe("audio_spoken");
    expect(SKILL_DIMENSIONS.GRAMMAR_USAGE).toBe("grammar_usage");
  });

  it("is frozen — a fifth dimension cannot be added at a call site", () => {
    expect(Object.isFrozen(SKILL_DIMENSIONS)).toBe(true);
    expect(Object.isFrozen(SKILL_DIMENSION_VALUES)).toBe(true);
    expect(Object.isFrozen(SRS_ITEM_TYPES)).toBe(true);
  });

  it("classifies only the four values as dimensions", () => {
    for (const value of SKILL_DIMENSION_VALUES) {
      expect(isSkillDimension(value)).toBe(true);
    }
    expect(isSkillDimension(null)).toBe(false);
    expect(isSkillDimension("pronunciation")).toBe(false);
  });

  it("names word as a first-class subject", () => {
    expect(SRS_ITEM_TYPES).toContain("word");
  });

  it("keeps SRS_ITEM_TYPES closed at five members (no grammar member)", () => {
    expect(SRS_ITEM_TYPES).toHaveLength(5);
    expect(SRS_ITEM_TYPES).not.toContain("grammar");
  });
});

describe("review item-type aliases (Epic 35 / Story 35-1, D7)", () => {
  it("declares and freezes the closed alias map", () => {
    expect(REVIEW_ITEM_TYPE_ALIASES).toEqual({
      pinyin: "pinyin-syllable",
      tone: "tone-syllable",
      tones: "tone-syllable",
      radical: "radical",
      radicals: "radical",
      char: "character-radical",
      "char-radical": "character-radical",
      character: "character-radical",
      "character-radical": "character-radical",
    });
    expect(Object.isFrozen(REVIEW_ITEM_TYPE_ALIASES)).toBe(true);
  });

  it("maps every alias to a canonical SRS_ITEM_TYPES member", () => {
    for (const target of Object.values(REVIEW_ITEM_TYPE_ALIASES)) {
      expect(SRS_ITEM_TYPES).toContain(target);
    }
  });

  it("normalizes aliases to their canonical member", () => {
    expect(normalizeReviewItemType("pinyin")).toBe("pinyin-syllable");
    expect(normalizeReviewItemType("tone")).toBe("tone-syllable");
    expect(normalizeReviewItemType("tones")).toBe("tone-syllable");
    expect(normalizeReviewItemType("radical")).toBe("radical");
    expect(normalizeReviewItemType("radicals")).toBe("radical");
    expect(normalizeReviewItemType("char")).toBe("character-radical");
    expect(normalizeReviewItemType("char-radical")).toBe("character-radical");
    expect(normalizeReviewItemType("character")).toBe("character-radical");
    expect(normalizeReviewItemType("character-radical")).toBe("character-radical");
  });

  it("passes canonical SRS_ITEM_TYPES values through unchanged", () => {
    for (const canonical of SRS_ITEM_TYPES) {
      expect(normalizeReviewItemType(canonical)).toBe(canonical);
    }
    expect(normalizeReviewItemType("word")).toBe("word");
  });

  it("returns null for unknown, non-string and prototype-key values", () => {
    expect(normalizeReviewItemType("grammar")).toBeNull();
    expect(normalizeReviewItemType("unknown")).toBeNull();
    expect(normalizeReviewItemType("")).toBeNull();
    expect(normalizeReviewItemType(null)).toBeNull();
    expect(normalizeReviewItemType(undefined)).toBeNull();
    expect(normalizeReviewItemType(42)).toBeNull();
    expect(normalizeReviewItemType("toString")).toBeNull();
    expect(normalizeReviewItemType("__proto__")).toBeNull();
  });

  it("re-exports the alias map and normalizer from the @mandarin/shared-constants barrel", () => {
    expect(barrel.REVIEW_ITEM_TYPE_ALIASES).toBe(REVIEW_ITEM_TYPE_ALIASES);
    expect(barrel.normalizeReviewItemType).toBe(normalizeReviewItemType);
  });

  it("index.d.ts declares the aliases and normalizer (declaration parity)", () => {
    expect(DTS_SOURCE).toContain(
      "export declare const REVIEW_ITEM_TYPE_ALIASES: Readonly<Record<string, string>>;",
    );
    expect(DTS_SOURCE).toContain(
      "export declare function normalizeReviewItemType(value: unknown): string | null;",
    );
  });
});
