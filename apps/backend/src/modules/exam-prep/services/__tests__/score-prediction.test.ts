/**
 * @file apps/backend/src/modules/exam-prep/services/__tests__/score-prediction.test.ts
 * @description Story 46-6: prediction is a pure function of the latest completed attempt per part,
 *   with locked band fixtures at the threshold.
 */
import { describe, it, expect } from "vitest";
import { predictScores } from "../score-prediction.js";
import { PREDICTION_PASS_THRESHOLD, type PredictionAttempt } from "../../types/index.js";

const at = (day: number) => `2026-12-${String(day).padStart(2, "0")}T00:00:00.000Z`;
const attempt = (
  part: PredictionAttempt["part"],
  score: number,
  total: number,
  day: number,
): PredictionAttempt => ({ part, score, total, completedAt: at(day) });

describe("predictScores (Story 46-6)", () => {
  it("returns an explicit none for every part when there are no attempts", () => {
    expect(predictScores(2, [])).toEqual({
      level: 2,
      parts: [
        { part: "listening", status: "none" },
        { part: "reading", status: "none" },
      ],
    });
  });

  it("predicts from a single attempt and leaves the other part none", () => {
    const result = predictScores(1, [attempt("reading", 15, 20, 1)]);
    expect(result.parts[0]).toEqual({ part: "listening", status: "none" });
    expect(result.parts[1]).toEqual({
      part: "reading",
      status: "predicted",
      predictedScore: 75,
      band: "pass",
      basedOn: { score: 15, total: 20, completedAt: at(1) },
    });
  });

  it("uses the latest completed attempt per part, whatever the input order", () => {
    const attempts = [
      attempt("listening", 20, 20, 5),
      attempt("listening", 4, 20, 9),
      attempt("listening", 10, 20, 2),
    ];
    const forward = predictScores(1, attempts);
    const reversed = predictScores(1, [...attempts].reverse());
    expect(forward).toEqual(reversed);
    expect(forward.parts[0]).toMatchObject({ predictedScore: 20, band: "not_yet" });
  });

  it("ignores incomplete attempts (no items, out-of-range score, bad timestamp)", () => {
    const result = predictScores(1, [
      attempt("reading", 12, 20, 1),
      attempt("reading", 0, 0, 9),
      attempt("reading", 25, 20, 9),
      attempt("reading", -1, 20, 9),
      { part: "reading", score: 20, total: 20, completedAt: "not-a-date" },
    ]);
    expect(result.parts[1]).toMatchObject({ predictedScore: 60, basedOn: { completedAt: at(1) } });
  });

  it("locks the band fixtures around the threshold", () => {
    expect(PREDICTION_PASS_THRESHOLD).toBe(60);
    const band = (score: number) => {
      const part = predictScores(1, [attempt("reading", score, 100, 1)]).parts[1];
      return part.status === "predicted" ? part.band : "none";
    };
    expect(band(59)).toBe("not_yet");
    expect(band(60)).toBe("pass");
    expect(band(61)).toBe("pass");
    expect(band(0)).toBe("not_yet");
    expect(band(100)).toBe("pass");
  });

  it("rounds the accuracy percent like the mock scorer", () => {
    const part = predictScores(1, [attempt("listening", 1, 3, 1)]).parts[0];
    expect(part).toMatchObject({ predictedScore: 33, band: "not_yet" });
  });
});
