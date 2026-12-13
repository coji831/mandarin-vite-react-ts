import { describe, it, expect } from "vitest";
import {
  SKILL_DIMENSIONS,
  SKILL_DIMENSION_VALUES,
  SRS_ITEM_TYPES,
  isSkillDimension,
} from "../srs.js";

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
});
