/**
 * @file features/session/utils/__tests__/runStep.test.ts
 * @description Unit tests for the daily run's step numbers, rating transitions and progress (Epic 51 / Story 51-6).
 */
import { describe, it, expect } from "vitest";
import { runProgressPercent, runStepNumber, stepAfterNewRating, stepAfterRating } from "../runStep";

describe("runStepNumber", () => {
  it.each([
    ["front", 1],
    ["answer", 2],
    ["miss", 2],
    ["read", 3],
    ["readRated", 3],
    ["sentence", 4],
    ["newWord", 1],
    ["newAnswer", 2],
  ] as const)("numbers %s as step %i of 4", (step, number) => {
    expect(runStepNumber(step)).toBe(number);
  });
});

describe("stepAfterRating", () => {
  it("sends Again to the miss step", () => {
    expect(stepAfterRating("again")).toBe("miss");
  });

  it.each(["good", "easy"] as const)("sends %s to read-rated", (rating) => {
    expect(stepAfterRating(rating)).toBe("readRated");
  });
});

describe("runProgressPercent", () => {
  it("fills the bar a quarter per step", () => {
    expect(runProgressPercent("front")).toBe(25);
    expect(runProgressPercent("read")).toBe(75);
    expect(runProgressPercent("sentence")).toBe(100);
  });
});

describe("stepAfterNewRating (story 51-8)", () => {
  it("sends Again on a new word to read, not to miss", () => {
    expect(stepAfterNewRating("again")).toBe("read");
  });

  it.each(["good", "easy"] as const)("sends %s on a new word to read-rated", (rating) => {
    expect(stepAfterNewRating(rating)).toBe("readRated");
  });
});
