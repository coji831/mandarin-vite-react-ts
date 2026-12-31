// @vitest-environment node
/**
 * @file utils/__tests__/todayScreen.test.ts
 * @description Unit test for the Today screen precedence (Epic 51 / Story 51-5).
 */
import { describe, it, expect } from "vitest";
import type { DailyStepList, SessionRunSnapshot } from "@mandarin/shared-types";
import { resolveTodayScreen } from "../todayScreen";

const DUE: DailyStepList = {
  steps: [{ kind: "review_due", count: 3, estimateMinutes: 8 }],
  totalEstimateMinutes: 8,
  newWordsLeft: 0,
  dueTomorrow: 0,
  daysSinceLastActivity: null,
};
const NOTHING_DUE: DailyStepList = {
  steps: [],
  totalEstimateMinutes: 0,
  newWordsLeft: 0,
  dueTomorrow: 0,
  daysSinceLastActivity: null,
};

describe("resolveTodayScreen", () => {
  it("shows loading while online and the list is in flight", () => {
    expect(resolveTodayScreen({ online: true, stepListStatus: "loading", stepList: null })).toBe(
      "loading",
    );
  });

  it("shows the error screen when online and the load failed", () => {
    expect(resolveTodayScreen({ online: true, stepListStatus: "failed", stepList: null })).toBe(
      "error",
    );
  });

  it("shows the offline screen before the error screen when the device is offline", () => {
    expect(resolveTodayScreen({ online: false, stepListStatus: "failed", stepList: null })).toBe(
      "offline",
    );
    expect(resolveTodayScreen({ online: false, stepListStatus: "loading", stepList: null })).toBe(
      "offline",
    );
  });

  it("shows the done screen when the list is ready and has no steps", () => {
    expect(
      resolveTodayScreen({ online: true, stepListStatus: "ready", stepList: NOTHING_DUE }),
    ).toBe("done");
  });

  it("shows the ready screen when steps are due", () => {
    expect(resolveTodayScreen({ online: true, stepListStatus: "ready", stepList: DUE })).toBe(
      "ready",
    );
  });

  it("keeps the offline screen when offline with steps due", () => {
    expect(resolveTodayScreen({ online: false, stepListStatus: "ready", stepList: DUE })).toBe(
      "offline",
    );
  });
});

// Story 51-9: a saved run shows the resume screen after the step list's loading and error states.
const SAVED: SessionRunSnapshot = {
  itemIndex: 1,
  step: "read",
  state: null,
  updatedAt: "2026-12-27T10:00:00.000Z",
};

describe("resolveTodayScreen with a saved run (story 51-9)", () => {
  it("shows the resume screen when a run is saved, even with nothing due", () => {
    expect(
      resolveTodayScreen({
        online: true,
        stepListStatus: "ready",
        stepList: NOTHING_DUE,
        savedRun: SAVED,
      }),
    ).toBe("resume");
  });

  it("shows the plan when no run is saved", () => {
    expect(
      resolveTodayScreen({ online: true, stepListStatus: "ready", stepList: DUE, savedRun: null }),
    ).toBe("ready");
  });

  it("holds the loading screen while the saved run is still loading", () => {
    expect(
      resolveTodayScreen({
        online: true,
        stepListStatus: "ready",
        stepList: DUE,
        savedRun: null,
        savedRunStatus: "loading",
      }),
    ).toBe("loading");
  });

  it("offline wins over a saved run, and a failed step list wins over it too", () => {
    expect(
      resolveTodayScreen({
        online: false,
        stepListStatus: "ready",
        stepList: DUE,
        savedRun: SAVED,
      }),
    ).toBe("offline");
    expect(
      resolveTodayScreen({
        online: true,
        stepListStatus: "failed",
        stepList: null,
        savedRun: SAVED,
      }),
    ).toBe("error");
  });
});

describe("resolveTodayScreen after a finished run", () => {
  const list = (kind: "review_due" | "new_words") => ({
    steps: [{ kind, count: 5, estimateMinutes: 4 }],
    totalEstimateMinutes: 4,
    newWordsLeft: 100,
    dueTomorrow: 0,
    daysSinceLastActivity: 0,
  });
  const base = { online: true, stepListStatus: "ready" as const, finishedToday: true };

  it("is done when only new words are left", () => {
    expect(resolveTodayScreen({ ...base, stepList: list("new_words") })).toBe("done");
  });

  it("still offers words that are due", () => {
    expect(resolveTodayScreen({ ...base, stepList: list("review_due") })).toBe("ready");
  });
});
