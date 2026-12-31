// @vitest-environment node
/**
 * @file utils/__tests__/promptTimer.test.ts
 * @description Pure timer math and log rules (Epic 37 Story 37-6): pinned clock,
 * pause banking, the log plan for completed vs early stops, and 1..240 bounds.
 */
import { describe, expect, it } from "vitest";
import {
  MS_PER_MINUTE,
  PROMPT_DURATION_MS,
  elapsedMs,
  formatRemaining,
  planPromptLog,
  validateExternalMinutes,
} from "../promptTimer";

describe("elapsedMs", () => {
  it("derives elapsed from clock deltas, with banked time from earlier spans", () => {
    expect(elapsedMs({ accumulatedMs: 0, startedAt: 1000 }, 61_000)).toBe(60_000);
    expect(elapsedMs({ accumulatedMs: 120_000, startedAt: null }, 9_999_999)).toBe(120_000);
    expect(elapsedMs({ accumulatedMs: 120_000, startedAt: 5000 }, 35_000)).toBe(150_000);
  });

  it("clamps to the duration and ignores a clock that moved backwards", () => {
    expect(elapsedMs({ accumulatedMs: 0, startedAt: 0 }, PROMPT_DURATION_MS * 3)).toBe(
      PROMPT_DURATION_MS,
    );
    expect(elapsedMs({ accumulatedMs: 0, startedAt: 5000 }, 1000)).toBe(0);
  });
});

describe("formatRemaining", () => {
  it("formats mm:ss, rounding up", () => {
    expect(formatRemaining(PROMPT_DURATION_MS)).toBe("15:00");
    expect(formatRemaining(61_000)).toBe("01:01");
    expect(formatRemaining(500)).toBe("00:01");
    expect(formatRemaining(0)).toBe("00:00");
    expect(formatRemaining(-5)).toBe("00:00");
  });
});

describe("planPromptLog", () => {
  it("logs a completed prompt as 15 prompt minutes", () => {
    expect(planPromptLog(PROMPT_DURATION_MS, true)).toEqual({
      sessionType: "prompt",
      durationMinutes: 15,
    });
  });

  it("logs only the whole elapsed minutes on an early stop, as external", () => {
    expect(planPromptLog(7 * MS_PER_MINUTE + 59_000, false)).toEqual({
      sessionType: "external",
      durationMinutes: 7,
    });
  });

  it("logs nothing under one whole minute", () => {
    expect(planPromptLog(59_999, false)).toBeNull();
    expect(planPromptLog(0, false)).toBeNull();
  });
});

describe("validateExternalMinutes", () => {
  it("accepts the bounds 1 and 240", () => {
    expect(validateExternalMinutes("1")).toEqual({ ok: true, minutes: 1 });
    expect(validateExternalMinutes(" 240 ")).toEqual({ ok: true, minutes: 240 });
  });

  it.each(["", "0", "241", "-3", "2.5", "abc"])("rejects %j", (raw) => {
    expect(validateExternalMinutes(raw).ok).toBe(false);
  });
});
