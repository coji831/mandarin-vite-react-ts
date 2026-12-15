import { describe, it, expect } from "vitest";
import {
  GOAL_OBJECTIVES,
  GOAL_OBJECTIVE_VALUES,
  GOAL_HORIZONS,
  GOAL_HORIZON_VALUES,
  HANDWRITING_TOLERANCES,
  HANDWRITING_TOLERANCE_VALUES,
  GOAL_STUDY_HOURS,
  GOAL_ROUTER_SYLLABUSES,
  GOAL_ROUTER_SYLLABUS_VALUES,
  DEFAULT_GOAL_ROUTER_SYLLABUS,
  isGoalObjective,
  isGoalHorizon,
  isHandwritingTolerance,
  isGoalSyllabus,
  validateGoalAnswers,
  decideGoal,
} from "../goal-router.js";
import * as barrel from "../index.js";

/**
 * The approved 36-cell matrix (Epic 30 / Story 30-1; owner decisions Q1/Q2/Q3
 * approved 2026-12-15). Every row is written out literally so a rule change
 * cannot silently follow the implementation.
 */
const MATRIX_ROWS = [
  // certification — 12 rows, always standard_hsk + syllabus "2025"
  ["certification", "within_3m", "avoid", "standard_hsk", 7, "2025", "certification"],
  ["certification", "3_to_6m", "avoid", "standard_hsk", 5, "2025", "certification"],
  ["certification", "6_to_12m", "avoid", "standard_hsk", 3, "2025", "certification"],
  ["certification", "open", "avoid", "standard_hsk", 2, "2025", "certification"],
  ["certification", "within_3m", "some", "standard_hsk", 7, "2025", "certification"],
  ["certification", "3_to_6m", "some", "standard_hsk", 5, "2025", "certification"],
  ["certification", "6_to_12m", "some", "standard_hsk", 3, "2025", "certification"],
  ["certification", "open", "some", "standard_hsk", 2, "2025", "certification"],
  ["certification", "within_3m", "want", "standard_hsk", 7, "2025", "certification"],
  ["certification", "3_to_6m", "want", "standard_hsk", 5, "2025", "certification"],
  ["certification", "6_to_12m", "want", "standard_hsk", 3, "2025", "certification"],
  ["certification", "open", "want", "standard_hsk", 2, "2025", "certification"],
  // not_sure — 12 rows, always standard_hsk + goalObjective not_sure, null syllabus
  ["not_sure", "within_3m", "avoid", "standard_hsk", 7, null, "not_sure"],
  ["not_sure", "3_to_6m", "avoid", "standard_hsk", 5, null, "not_sure"],
  ["not_sure", "6_to_12m", "avoid", "standard_hsk", 3, null, "not_sure"],
  ["not_sure", "open", "avoid", "standard_hsk", 2, null, "not_sure"],
  ["not_sure", "within_3m", "some", "standard_hsk", 7, null, "not_sure"],
  ["not_sure", "3_to_6m", "some", "standard_hsk", 5, null, "not_sure"],
  ["not_sure", "6_to_12m", "some", "standard_hsk", 3, null, "not_sure"],
  ["not_sure", "open", "some", "standard_hsk", 2, null, "not_sure"],
  ["not_sure", "within_3m", "want", "standard_hsk", 7, null, "not_sure"],
  ["not_sure", "3_to_6m", "want", "standard_hsk", 5, null, "not_sure"],
  ["not_sure", "6_to_12m", "want", "standard_hsk", 3, null, "not_sure"],
  ["not_sure", "open", "want", "standard_hsk", 2, null, "not_sure"],
  // everyday + avoid — 4 rows, fast_casual for every horizon
  ["everyday", "within_3m", "avoid", "fast_casual", 7, null, "everyday"],
  ["everyday", "3_to_6m", "avoid", "fast_casual", 5, null, "everyday"],
  ["everyday", "6_to_12m", "avoid", "fast_casual", 3, null, "everyday"],
  ["everyday", "open", "avoid", "fast_casual", 2, null, "everyday"],
  // everyday + some — fast_casual only for within_3m / 3_to_6m
  ["everyday", "within_3m", "some", "fast_casual", 7, null, "everyday"],
  ["everyday", "3_to_6m", "some", "fast_casual", 5, null, "everyday"],
  ["everyday", "6_to_12m", "some", "standard_hsk", 3, null, "everyday"],
  ["everyday", "open", "some", "standard_hsk", 2, null, "everyday"],
  // everyday + want — 4 rows, standard_hsk
  ["everyday", "within_3m", "want", "standard_hsk", 7, null, "everyday"],
  ["everyday", "3_to_6m", "want", "standard_hsk", 5, null, "everyday"],
  ["everyday", "6_to_12m", "want", "standard_hsk", 3, null, "everyday"],
  ["everyday", "open", "want", "standard_hsk", 2, null, "everyday"],
];

describe("goal-router decision matrix (Epic 30 / Story 30-1)", () => {
  it("declares the approved option sets and hours table", () => {
    expect(GOAL_OBJECTIVE_VALUES).toEqual(["certification", "everyday", "not_sure"]);
    expect(GOAL_HORIZON_VALUES).toEqual(["within_3m", "3_to_6m", "6_to_12m", "open"]);
    expect(HANDWRITING_TOLERANCE_VALUES).toEqual(["avoid", "some", "want"]);
    expect(GOAL_STUDY_HOURS).toEqual({ within_3m: 7, "3_to_6m": 5, "6_to_12m": 3, open: 2 });
    expect(Object.isFrozen(GOAL_OBJECTIVES)).toBe(true);
    expect(Object.isFrozen(GOAL_HORIZONS)).toBe(true);
    expect(Object.isFrozen(HANDWRITING_TOLERANCES)).toBe(true);
    expect(Object.isFrozen(GOAL_STUDY_HOURS)).toBe(true);
  });

  it("offers only the modelled HSK 3.0 (2025) syllabus — never an unmodelled HSK 2.0", () => {
    expect(GOAL_ROUTER_SYLLABUSES).toEqual({ HSK_2025: "2025" });
    expect(GOAL_ROUTER_SYLLABUS_VALUES).toEqual(["2025"]);
    expect(DEFAULT_GOAL_ROUTER_SYLLABUS).toBe("2025");
    expect(GOAL_ROUTER_SYLLABUS_VALUES).not.toContain("2021-draft");
    expect(GOAL_ROUTER_SYLLABUS_VALUES).not.toContain("2.0");
    expect(isGoalSyllabus("2025")).toBe(true);
    expect(isGoalSyllabus("2021-draft")).toBe(false);
    expect(isGoalSyllabus("HSK 2.0")).toBe(false);
  });

  it("classifies the closed option sets", () => {
    expect(isGoalObjective("certification")).toBe(true);
    expect(isGoalObjective("not_sure")).toBe(true);
    expect(isGoalObjective("unknown")).toBe(false);
    expect(isGoalObjective(null)).toBe(false);

    expect(isGoalHorizon("within_3m")).toBe(true);
    expect(isGoalHorizon("2_to_4m")).toBe(false);
    expect(isGoalHorizon(undefined)).toBe(false);

    expect(isHandwritingTolerance("some")).toBe(true);
    expect(isHandwritingTolerance("hate")).toBe(false);
    expect(isHandwritingTolerance(1)).toBe(false);
  });

  it("asserts all 36 rows of the approved matrix (30 standard_hsk, 6 fast_casual)", () => {
    expect(MATRIX_ROWS).toHaveLength(36);

    const results = MATRIX_ROWS.map(
      ([
        objective,
        horizon,
        handwriting,
        track,
        weeklyStudyHours,
        syllabusPreference,
        goalObjective,
      ]) => {
        const result = decideGoal({ objective, horizon, handwriting });
        expect(result).toEqual({
          track,
          weeklyStudyHours,
          syllabusPreference,
          goalObjective,
        });
        return result;
      },
    );

    expect(results.filter((row) => row.track === "standard_hsk")).toHaveLength(30);
    expect(results.filter((row) => row.track === "fast_casual")).toHaveLength(6);
  });

  it("is deterministic across repeated calls and the full 3 × 4 × 3 space", () => {
    const seen = new Set();
    for (const objective of Object.values(GOAL_OBJECTIVES)) {
      for (const horizon of Object.values(GOAL_HORIZONS)) {
        for (const handwriting of Object.values(HANDWRITING_TOLERANCES)) {
          const first = decideGoal({ objective, horizon, handwriting });
          const second = decideGoal({ objective, horizon, handwriting });
          expect(second).toEqual(first);
          seen.add(`${objective}|${horizon}|${handwriting}`);
          expect(isGoalObjective(first.goalObjective)).toBe(true);
          expect(isGoalHorizon(horizon)).toBe(true);
          expect(isHandwritingTolerance(handwriting)).toBe(true);
          expect(first.weeklyStudyHours).toBe(GOAL_STUDY_HOURS[horizon]);
        }
      }
    }
    expect(seen.size).toBe(36);
  });

  it("routes 'not sure' to Standard HSK with goalObjective not_sure and no syllabus", () => {
    for (const horizon of GOAL_HORIZON_VALUES) {
      for (const handwriting of HANDWRITING_TOLERANCE_VALUES) {
        const result = decideGoal({
          objective: GOAL_OBJECTIVES.NOT_SURE,
          horizon,
          handwriting,
        });
        expect(result).toEqual({
          track: "standard_hsk",
          weeklyStudyHours: GOAL_STUDY_HOURS[horizon],
          syllabusPreference: null,
          goalObjective: "not_sure",
        });
      }
    }
  });

  it("defaults certification syllabus to 2025 and accepts an explicit 2025", () => {
    const defaulted = decideGoal({
      objective: "certification",
      horizon: "3_to_6m",
      handwriting: "some",
    });
    expect(defaulted.syllabusPreference).toBe("2025");

    const explicit = decideGoal({
      objective: "certification",
      horizon: "3_to_6m",
      handwriting: "some",
      syllabusPreference: "2025",
    });
    expect(explicit.syllabusPreference).toBe("2025");

    const nulled = decideGoal({
      objective: "certification",
      horizon: "3_to_6m",
      handwriting: "some",
      syllabusPreference: null,
    });
    expect(nulled.syllabusPreference).toBe("2025");
  });

  it("keeps everyday / not_sure syllabus null even when null is supplied", () => {
    for (const objective of ["everyday", "not_sure"]) {
      const result = decideGoal({
        objective,
        horizon: "within_3m",
        handwriting: "avoid",
        syllabusPreference: null,
      });
      expect(result.syllabusPreference).toBeNull();
    }
  });

  it("ignores extra keys (including a client-provided track) in the decision", () => {
    const result = decideGoal({
      objective: "everyday",
      horizon: "within_3m",
      handwriting: "avoid",
      track: "standard_hsk",
      weeklyStudyHours: 99,
      goalObjective: "certification",
    });
    expect(result).toEqual({
      track: "fast_casual",
      weeklyStudyHours: 7,
      syllabusPreference: null,
      goalObjective: "everyday",
    });
  });

  describe("validateGoalAnswers", () => {
    it("normalizes a valid answer set and ignores extra keys", () => {
      expect(
        validateGoalAnswers({
          objective: "certification",
          horizon: "open",
          handwriting: "want",
          track: "fast_casual",
        }),
      ).toEqual({
        valid: true,
        value: {
          objective: "certification",
          horizon: "open",
          handwriting: "want",
          syllabusPreference: "2025",
        },
      });
    });

    it("returns an objective error for non-object input", () => {
      for (const input of [null, undefined, "certification", 42, []]) {
        const result = validateGoalAnswers(input);
        expect(result.valid).toBe(false);
        expect(result.errors[0].field).toBe("objective");
        expect(result.errors).toHaveLength(1);
      }
    });

    it("rejects unknown objective / horizon / handwriting values", () => {
      const result = validateGoalAnswers({
        objective: "fluency",
        horizon: "next_week",
        handwriting: "never",
      });
      expect(result.valid).toBe(false);
      expect(result.errors.map((error) => error.field)).toEqual([
        "objective",
        "horizon",
        "handwriting",
      ]);
    });

    it("rejects missing required fields", () => {
      const result = validateGoalAnswers({});
      expect(result.valid).toBe(false);
      expect(result.errors.map((error) => error.field)).toEqual([
        "objective",
        "horizon",
        "handwriting",
      ]);
    });

    it("rejects unknown syllabus values", () => {
      for (const syllabusPreference of ["2021-draft", "HSK 2.0", "", 2025, true]) {
        const result = validateGoalAnswers({
          objective: "certification",
          horizon: "open",
          handwriting: "some",
          syllabusPreference,
        });
        expect(result.valid).toBe(false);
        expect(result.errors).toEqual([expect.objectContaining({ field: "syllabusPreference" })]);
      }
    });

    it("rejects a syllabus preference on non-certification objectives", () => {
      for (const objective of ["everyday", "not_sure"]) {
        const result = validateGoalAnswers({
          objective,
          horizon: "open",
          handwriting: "some",
          syllabusPreference: "2025",
        });
        expect(result.valid).toBe(false);
        expect(result.errors).toEqual([
          {
            field: "syllabusPreference",
            message: "Syllabus preference is only allowed for certification",
          },
        ]);
      }
    });
  });

  it("decideGoal throws RangeError with the joined validation messages on invalid input", () => {
    expect(() => decideGoal(null)).toThrow(RangeError);
    expect(() => decideGoal(null)).toThrow("Goal answers must be an object");
    expect(() =>
      decideGoal({ objective: "certification", horizon: "open", handwriting: "never" }),
    ).toThrow(/handwriting must be one of/);
    expect(() =>
      decideGoal({
        objective: "everyday",
        horizon: "open",
        handwriting: "some",
        syllabusPreference: "2025",
      }),
    ).toThrow("Syllabus preference is only allowed for certification");
  });

  it("re-exports the pure module from the @mandarin/shared-constants barrel", () => {
    expect(barrel.GOAL_OBJECTIVES).toBe(GOAL_OBJECTIVES);
    expect(barrel.GOAL_HORIZONS).toBe(GOAL_HORIZONS);
    expect(barrel.HANDWRITING_TOLERANCES).toBe(HANDWRITING_TOLERANCES);
    expect(barrel.GOAL_STUDY_HOURS).toBe(GOAL_STUDY_HOURS);
    expect(barrel.GOAL_ROUTER_SYLLABUSES).toBe(GOAL_ROUTER_SYLLABUSES);
    expect(barrel.DEFAULT_GOAL_ROUTER_SYLLABUS).toBe(DEFAULT_GOAL_ROUTER_SYLLABUS);
    expect(barrel.validateGoalAnswers).toBe(validateGoalAnswers);
    expect(barrel.decideGoal).toBe(decideGoal);
    expect(barrel.isGoalObjective).toBe(isGoalObjective);
    expect(barrel.isGoalHorizon).toBe(isGoalHorizon);
    expect(barrel.isHandwritingTolerance).toBe(isHandwritingTolerance);
    expect(barrel.isGoalSyllabus).toBe(isGoalSyllabus);
  });
});
