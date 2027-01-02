/**
 * @file apps/backend/src/modules/speaking-guardrail/nest/__tests__/speaking-guardrail-validation.test.ts
 * @description Controller-boundary validation tests (Epic 37 / Story 37-2).
 */
import { describe, it, expect } from "vitest";
import { parseLogBody, parseTargetBody } from "../speaking-guardrail-validation.js";
import { SpeakingValidationError } from "../../types/index.js";

const NOW = new Date("2026-12-14T08:00:00.000Z");
const valid = {
  clientLogId: "c-1",
  sessionType: "external",
  durationMinutes: 30,
  completedAt: "2026-12-14T07:00:00.000Z",
};

describe("parseLogBody", () => {
  it("accepts a valid external log", () => {
    const parsed = parseLogBody(valid, NOW);
    expect(parsed.durationMinutes).toBe(30);
    expect(parsed.completedAt).toEqual(new Date(valid.completedAt));
  });

  it.each(["external", "prompt"])(
    "accepts 1, 5, 7 and 240 minutes and rejects 0 and 241 for a %s log",
    (sessionType) => {
      for (const durationMinutes of [1, 5, 7, 240]) {
        expect(parseLogBody({ ...valid, sessionType, durationMinutes }, NOW).durationMinutes).toBe(
          durationMinutes,
        );
      }
      for (const durationMinutes of [0, 241]) {
        expect(() => parseLogBody({ ...valid, sessionType, durationMinutes }, NOW)).toThrow(
          SpeakingValidationError,
        );
      }
    },
  );

  it("rejects a completedAt in the future but tolerates 60 s of skew", () => {
    expect(() => parseLogBody({ ...valid, completedAt: "2026-12-14T08:05:00.000Z" }, NOW)).toThrow(
      SpeakingValidationError,
    );
    expect(parseLogBody({ ...valid, completedAt: "2026-12-14T08:00:30.000Z" }, NOW)).toBeTruthy();
  });

  it.each([
    ["non-object body", "nope"],
    ["null body", null],
    ["blank clientLogId", { ...valid, clientLogId: "  " }],
    ["numeric clientLogId", { ...valid, clientLogId: 5 }],
    ["unknown sessionType", { ...valid, sessionType: "tutor" }],
    ["fractional minutes", { ...valid, durationMinutes: 10.5 }],
    ["string minutes", { ...valid, durationMinutes: "10" }],
    ["invalid date", { ...valid, completedAt: "not-a-date" }],
    ["missing date", { ...valid, completedAt: undefined }],
  ])("rejects %s", (_name, body) => {
    expect(() => parseLogBody(body, NOW)).toThrow(SpeakingValidationError);
  });
});

describe("parseTargetBody", () => {
  it("accepts a whole number and rejects everything else", () => {
    expect(parseTargetBody({ targetMinutes: 240 })).toEqual({ targetMinutes: 240 });
    for (const body of [{}, { targetMinutes: "240" }, { targetMinutes: 1.5 }, null, []]) {
      expect(() => parseTargetBody(body)).toThrow(SpeakingValidationError);
    }
  });
});
