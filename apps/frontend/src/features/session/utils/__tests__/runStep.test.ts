// @vitest-environment node
/**
 * @file features/session/utils/__tests__/runStep.test.ts
 * @description The run's steps: review, read, write, sentence. Numbers count the parts the run shows (Epic 54 / Story 54-6).
 */
import { describe, expect, it } from "vitest";
import {
  FULL_RUN_SHAPE,
  reviewStep,
  runProgressPercent,
  runStepNumber,
  runStepTotal,
  type RunShape,
} from "../runStep";

describe("run steps on the full run", () => {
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

describe("run steps count only the parts shown", () => {
  const everydayNoRead: RunShape = { review: true, read: false, writes: false };
  const hskNoRead: RunShape = { review: true, read: false, writes: true };
  const readOnly: RunShape = { review: false, read: true, writes: false };

  it("totals the shown parts: review and sentence, read, write", () => {
    expect(runStepTotal(FULL_RUN_SHAPE)).toBe(4);
    expect(runStepTotal(everydayNoRead)).toBe(2);
    expect(runStepTotal(hskNoRead)).toBe(3);
    expect(runStepTotal(readOnly)).toBe(1);
  });

  it("moves the write and sentence numbers down when the read part is skipped", () => {
    expect(runStepNumber("write", hskNoRead)).toBe(2);
    expect(runStepNumber("sentence", hskNoRead)).toBe(3);
    expect(runStepNumber("sentence", everydayNoRead)).toBe(2);
  });

  it("opens a read-only run at step 1 of 1", () => {
    expect(runStepNumber("read", readOnly)).toBe(1);
    expect(runProgressPercent("read", readOnly)).toBe(100);
  });

  it("keeps the summary at the total", () => {
    expect(runStepNumber("summary", hskNoRead)).toBe(3);
  });
});
