import { describe, expect, it } from "vitest";
import * as shared from "../index.js";
import {
  SPEAKING_TARGET_FLOOR_MINUTES,
  SPEAKING_PROMPT_MINUTES,
  SPEAKING_TARGET_MAX_MINUTES,
  SPEAKING_SESSION_TYPES,
  SPEAKING_PROMPTS,
  SPEAKING_PHRASE_PROMPTS,
  SPEAKING_TUTOR_LINKS,
  isoWeekKey,
} from "../speaking-guardrail.js";

describe("speaking guardrail constants (Story 37-1)", () => {
  it("pins the floor, prompt length and cap", () => {
    expect(SPEAKING_TARGET_FLOOR_MINUTES).toBe(60);
    expect(SPEAKING_PROMPT_MINUTES).toBe(15);
    expect(SPEAKING_TARGET_MAX_MINUTES).toBe(1200);
    expect(SPEAKING_SESSION_TYPES).toEqual({ PROMPT: "prompt", EXTERNAL: "external" });
  });

  it("is re-exported from the package index", () => {
    expect(shared.SPEAKING_TARGET_FLOOR_MINUTES).toBe(60);
    expect(shared.isoWeekKey).toBe(isoWeekKey);
    expect(shared.SPEAKING_PROMPTS).toBe(SPEAKING_PROMPTS);
    expect(shared.SPEAKING_PHRASE_PROMPTS).toBe(SPEAKING_PHRASE_PROMPTS);
    expect(shared.SPEAKING_TUTOR_LINKS).toBe(SPEAKING_TUTOR_LINKS);
  });

  it("ships about ten unique HSK 1-2 prompts", () => {
    expect(SPEAKING_PROMPTS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(SPEAKING_PROMPTS.map((p) => p.id)).size).toBe(SPEAKING_PROMPTS.length);
    for (const prompt of SPEAKING_PROMPTS) {
      expect([1, 2]).toContain(prompt.hskLevel);
      expect(prompt.topic.length).toBeGreaterThan(0);
    }
  });

  it("ships eight five-minute phrase prompts with unique ids and words", () => {
    expect(SPEAKING_PHRASE_PROMPTS).toHaveLength(8);
    expect(new Set(SPEAKING_PHRASE_PROMPTS.map((p) => p.id)).size).toBe(8);
    for (const prompt of SPEAKING_PHRASE_PROMPTS) {
      expect(prompt.minutes).toBe(5);
      expect(prompt.title && prompt.hanzi && prompt.pinyin && prompt.english).toBeTruthy();
      expect(new Set(prompt.wordIds).size).toBe(prompt.wordIds.length);
    }
  });

  it("ships plain https tutor links with no query string or tracking parameter", () => {
    expect(SPEAKING_TUTOR_LINKS.map((l) => l.id)).toEqual(["italki", "preply"]);
    for (const link of SPEAKING_TUTOR_LINKS) {
      const url = new URL(link.url);
      expect(url.protocol).toBe("https:");
      expect(url.search).toBe("");
      expect(url.hash).toBe("");
    }
  });
});

describe("isoWeekKey (UTC ISO weeks, Monday start)", () => {
  it("handles a year boundary at the pinned instants", () => {
    expect(isoWeekKey(new Date("2020-12-31T12:00:00Z"))).toBe("2020-W53");
    expect(isoWeekKey(new Date("2021-01-01T00:00:00Z"))).toBe("2020-W53");
    expect(isoWeekKey(new Date("2021-01-03T23:59:59Z"))).toBe("2020-W53");
    expect(isoWeekKey(new Date("2021-01-04T00:00:00Z"))).toBe("2021-W01");
    expect(isoWeekKey(new Date("2024-12-30T00:00:00Z"))).toBe("2025-W01");
    expect(isoWeekKey(new Date("2026-12-31T00:00:00Z"))).toBe("2026-W53");
    expect(isoWeekKey(new Date("2027-01-03T23:30:00Z"))).toBe("2026-W53");
    expect(isoWeekKey(new Date("2027-01-04T00:00:00Z"))).toBe("2027-W01");
  });

  it("puts Sunday 23:30 UTC in that week and Monday 00:00 UTC in the next", () => {
    expect(isoWeekKey(new Date("2026-12-20T23:30:00Z"))).toBe("2026-W51");
    expect(isoWeekKey(new Date("2026-12-21T00:00:00Z"))).toBe("2026-W52");
  });

  it("is independent of the process timezone (offset instants resolve by UTC)", () => {
    expect(isoWeekKey("2026-12-20T23:30:00-05:00")).toBe("2026-W52");
    expect(isoWeekKey(Date.UTC(2026, 11, 19))).toBe("2026-W51");
  });

  it("rejects an invalid date", () => {
    expect(() => isoWeekKey("not-a-date")).toThrow(/Failed to compute ISO week key/);
  });
});
