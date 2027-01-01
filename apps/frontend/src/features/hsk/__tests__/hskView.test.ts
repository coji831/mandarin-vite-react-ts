/**
 * hskView.test.ts — Epic 55 / Story 55-8. The page frame is derived from loading, error and count facts; a guest never
 * reaches the server frames, and "new" is a signed-in learner with no studied words.
 */
import { describe, it, expect } from "vitest";
import type { ProgressSummary } from "@mandarin/shared-types";
import { deriveHskView, wordsLeft, type HskViewFacts } from "../utils/hskView";

const SUMMARY: ProgressSummary = {
  level: 1,
  words: { total: 300, read: 180, hear: null, say: null },
  characters: { total: 74, write: 20 },
  week: { days: 1, reviews: 4 },
  hasActivity: true,
};

const READY: HskViewFacts = {
  authLoading: false,
  signedIn: true,
  progressStatus: "ready",
  goalStatus: "ready",
  summary: SUMMARY,
  resume: false,
};

describe("deriveHskView", () => {
  it("shows loading while auth resolves, whatever the other facts say", () => {
    expect(deriveHskView({ ...READY, authLoading: true })).toBe("loading");
  });

  it("gives a guest the guest frame and never a server frame", () => {
    expect(
      deriveHskView({ ...READY, signedIn: false, summary: null, progressStatus: "loading" }),
    ).toBe("guest");
  });

  it("shows loading until both the counts and the goal have loaded", () => {
    expect(deriveHskView({ ...READY, progressStatus: "loading" })).toBe("loading");
    expect(deriveHskView({ ...READY, goalStatus: "loading" })).toBe("loading");
  });

  it("shows error when either read failed", () => {
    expect(deriveHskView({ ...READY, progressStatus: "failed", summary: null })).toBe("error");
    expect(deriveHskView({ ...READY, goalStatus: "failed" })).toBe("error");
  });

  it("shows new when no HSK word has been read", () => {
    expect(
      deriveHskView({ ...READY, summary: { ...SUMMARY, words: { ...SUMMARY.words, read: 0 } } }),
    ).toBe("new");
  });

  it("shows the saved-session frame when a run is saved", () => {
    expect(deriveHskView({ ...READY, resume: true })).toBe("resume");
  });

  it("keeps the level view for an untouched HSK 2, so the picker stays", () => {
    const untouched = { ...SUMMARY, level: 2 as const, words: { ...SUMMARY.words, read: 0 } };
    expect(deriveHskView({ ...READY, summary: untouched })).toBe("ready");
  });

  it("shows ready for a learner with studied words", () => {
    expect(deriveHskView(READY)).toBe("ready");
  });
});

describe("wordsLeft", () => {
  it("is the total minus the words read", () => {
    expect(wordsLeft(SUMMARY)).toBe(120);
  });

  it("never goes below zero", () => {
    expect(wordsLeft({ ...SUMMARY, words: { ...SUMMARY.words, read: 350 } })).toBe(0);
  });
});
