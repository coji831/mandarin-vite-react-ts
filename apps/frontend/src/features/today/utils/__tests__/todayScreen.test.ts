/**
 * @file utils/__tests__/todayScreen.test.ts
 * @description Unit test for the Today screen precedence (Epic 51 / Story 51-5).
 */
import { describe, it, expect } from "vitest";
import type { DailyStepList } from "@mandarin/shared-types";
import { resolveTodayScreen } from "../todayScreen";

const DUE: DailyStepList = {
  steps: [{ kind: "review_due", count: 3, estimateMinutes: 8 }],
  totalEstimateMinutes: 8,
};
const NOTHING_DUE: DailyStepList = { steps: [], totalEstimateMinutes: 0 };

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
