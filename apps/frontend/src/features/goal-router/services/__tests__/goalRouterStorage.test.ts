/**
 * @file services/__tests__/goalRouterStorage.test.ts
 * @description Tests for guest goal-router storage (Story 30-4, Q5 option (a)):
 * one device-local key (`pinyinpal.goalRouter.v1`), session-boundary
 * persistence, validation/corruption handling, and failure propagation.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { GoalAnswers } from "@mandarin/shared-types";
import {
  GOAL_ROUTER_STORAGE_KEY,
  buildGuestGoalChoice,
  clearGuestGoalChoice,
  readGuestGoalChoice,
  saveGuestGoalChoice,
} from "../goalRouterStorage";

const CERTIFICATION_ANSWERS: GoalAnswers = {
  objective: "certification",
  horizon: "within_3m",
  handwriting: "some",
};

const EVERYDAY_ANSWERS: GoalAnswers = {
  objective: "everyday",
  horizon: "3_to_6m",
  handwriting: "avoid",
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("goalRouterStorage", () => {
  it("uses the one documented device-local key", () => {
    expect(GOAL_ROUTER_STORAGE_KEY).toBe("pinyinpal.goalRouter.v1");
  });

  it("saves a guest choice locally with the shared-matrix decision fields", () => {
    const choice = saveGuestGoalChoice(EVERYDAY_ANSWERS);

    expect(choice.track).toBe("fast_casual");
    expect(choice.weeklyStudyHours).toBe(5);
    expect(choice.syllabusPreference).toBeNull();
    expect(choice.goalObjective).toBe("everyday");

    const raw = localStorage.getItem(GOAL_ROUTER_STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw!)).toMatchObject({
      answers: {
        objective: "everyday",
        horizon: "3_to_6m",
        handwriting: "avoid",
        syllabusPreference: null,
      },
      track: "fast_casual",
      weeklyStudyHours: 5,
      syllabusPreference: null,
      goalObjective: "everyday",
    });
  });

  it("normalizes certification to the only modelled syllabus (HSK 3.0 / 2025)", () => {
    const choice = saveGuestGoalChoice(CERTIFICATION_ANSWERS);

    expect(choice.track).toBe("standard_hsk");
    expect(choice.syllabusPreference).toBe("2025");
    expect(choice.answers.syllabusPreference).toBe("2025");
  });

  it("survives a session boundary on the device (fresh module read)", async () => {
    saveGuestGoalChoice(EVERYDAY_ANSWERS);

    // A fresh module instance mirrors a new browser session on the same device.
    vi.resetModules();
    const fresh = await import("../goalRouterStorage");

    expect(fresh.readGuestGoalChoice()).toEqual({
      answers: {
        objective: "everyday",
        horizon: "3_to_6m",
        handwriting: "avoid",
        syllabusPreference: null,
      },
      track: "fast_casual",
      weeklyStudyHours: 5,
      syllabusPreference: null,
      goalObjective: "everyday",
    });
  });

  it("never stores a syllabus preference for everyday / not_sure", () => {
    const choice = buildGuestGoalChoice({
      objective: "not_sure",
      horizon: "open",
      handwriting: "want",
    });

    expect(choice.track).toBe("standard_hsk");
    expect(choice.syllabusPreference).toBeNull();
    expect(choice.answers.syllabusPreference).toBeNull();
  });

  it("reads null when absent, corrupt, or invalid", () => {
    expect(readGuestGoalChoice()).toBeNull();

    localStorage.setItem(GOAL_ROUTER_STORAGE_KEY, "{not-json");
    expect(readGuestGoalChoice()).toBeNull();

    localStorage.setItem(
      GOAL_ROUTER_STORAGE_KEY,
      JSON.stringify({ answers: { objective: "bogus", horizon: "open", handwriting: "want" } }),
    );
    expect(readGuestGoalChoice()).toBeNull();

    localStorage.setItem(GOAL_ROUTER_STORAGE_KEY, JSON.stringify({ hello: "world" }));
    expect(readGuestGoalChoice()).toBeNull();
  });

  it("throws on invalid answers rather than persisting a partial choice", () => {
    expect(() =>
      buildGuestGoalChoice({
        objective: "bogus" as GoalAnswers["objective"],
        horizon: "open",
        handwriting: "want",
      }),
    ).toThrow(RangeError);
  });

  it("propagates a local storage write failure so the UI can offer retry", () => {
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === GOAL_ROUTER_STORAGE_KEY) throw new Error("QuotaExceededError");
      return original.call(this, key, value);
    });

    expect(() => saveGuestGoalChoice(EVERYDAY_ANSWERS)).toThrow("QuotaExceededError");
    expect(readGuestGoalChoice()).toBeNull();
  });

  it("clears the stored choice", () => {
    saveGuestGoalChoice(EVERYDAY_ANSWERS);
    expect(readGuestGoalChoice()).not.toBeNull();

    clearGuestGoalChoice();
    expect(localStorage.getItem(GOAL_ROUTER_STORAGE_KEY)).toBeNull();
    expect(readGuestGoalChoice()).toBeNull();
  });
});
