/**
 * @file apps/backend/src/modules/quiz/utils/__tests__/comprehension-answer.test.ts
 * @description Unit tests for typed comprehension answer normalisation
 * (Epic 35 / Story 35-11): NFKC + trim + collapse internal spaces, exact match
 * against acceptedAnswers.
 */

import { describe, it, expect } from "vitest";
import {
  buildAcceptedComprehensionAnswers,
  isAcceptedComprehensionAnswer,
  normalizeTypedComprehensionAnswer,
} from "../comprehension-answer.js";

describe("comprehension-answer normalisation", () => {
  it("NFKC-normalises full-width characters/spaces, trims, and collapses internal spaces", () => {
    expect(normalizeTypedComprehensionAnswer("　 我 　")).toBe("我");
    expect(normalizeTypedComprehensionAnswer("我　 是   学生")).toBe("我 是 学生");
    expect(normalizeTypedComprehensionAnswer("ＡＢＣ")).toBe("ABC");
  });

  it("matches accepted answers after normalisation", () => {
    expect(isAcceptedComprehensionAnswer("  学生 ", ["学生"])).toBe(true);
    expect(isAcceptedComprehensionAnswer("我　是", ["我 是"])).toBe(true);
    expect(isAcceptedComprehensionAnswer("老师", ["学生"])).toBe(false);
    expect(isAcceptedComprehensionAnswer("   ", ["学生"])).toBe(false);
  });

  it("uses an exact, case-sensitive match after normalisation", () => {
    expect(isAcceptedComprehensionAnswer("HI", ["hi"])).toBe(false);
    expect(isAcceptedComprehensionAnswer("HI", ["HI"])).toBe(true);
  });

  it("builds de-duplicated normalised accepted answers in order", () => {
    expect(buildAcceptedComprehensionAnswers([" 你好。 ", "你好。", "你好", "", "  "])).toEqual([
      "你好。",
      "你好",
    ]);
  });
});
