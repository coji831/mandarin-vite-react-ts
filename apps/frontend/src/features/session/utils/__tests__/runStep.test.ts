/**
 * @file features/session/utils/__tests__/runStep.test.ts
 * @description The run's four steps: review, read, write, sentence.
 */
import { describe, expect, it } from "vitest";
import { reviewStep, runProgressPercent, runStepNumber } from "../runStep";

describe("run steps", () => {
  it.each([
    ["front", 1],
    ["answer", 1],
    ["miss", 1],
    ["newWord", 1],
    ["newAnswer", 1],
    ["read", 2],
    ["readRated", 2],
    ["write", 3],
    ["writeResult", 3],
    ["sentence", 4],
  ] as const)("numbers %s as step %d of 4", (step, number) => {
    expect(runStepNumber(step)).toBe(number);
    expect(runProgressPercent(step)).toBe(number * 25);
  });

  it("starts an unstudied word on newWord", () => {
    expect(reviewStep(true)).toBe("newWord");
    expect(reviewStep(false)).toBe("front");
  });
});
