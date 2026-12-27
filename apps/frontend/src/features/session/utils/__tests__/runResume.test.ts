/**
 * @file features/session/utils/__tests__/runResume.test.ts
 * @description Story 51-9: the step a saved position restores to, and the "steps left" count for Today's resume screen.
 */
import { describe, expect, it } from "vitest";
import { restoreStep, runStepsLeft } from "../runResume";

describe("restoreStep", () => {
  it("restores a due item to the saved step", () => {
    expect(restoreStep("read", false)).toBe("read");
    expect(restoreStep("readRated", false)).toBe("readRated");
  });

  it("restores a new word to a new-word step", () => {
    expect(restoreStep("newAnswer", true)).toBe("newAnswer");
    expect(restoreStep("sentence", true)).toBe("sentence");
  });

  it("falls back to the item's first step when the saved step does not fit the item", () => {
    expect(restoreStep("newAnswer", false)).toBe("front");
    expect(restoreStep("newWord", false)).toBe("front");
    expect(restoreStep("answer", true)).toBe("newWord");
    expect(restoreStep("bogus", false)).toBe("front");
  });
});

describe("runStepsLeft", () => {
  it("counts the rest of the current item plus the full items after it (4 steps each)", () => {
    // Front of item 0: 3 steps left here, then items 1 to 4 (4 items x 4 steps).
    expect(runStepsLeft(0, "front")).toBe(19);
    // Read (step 3) of item 2: 1 step left here, then items 3 and 4.
    expect(runStepsLeft(2, "read")).toBe(9);
  });

  it("is zero on the last step of the last item", () => {
    expect(runStepsLeft(4, "sentence")).toBe(0);
  });

  it("does not count items past the batch", () => {
    expect(runStepsLeft(9, "front")).toBe(3);
  });
});
