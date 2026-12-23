/**
 * @file apps/backend/src/modules/curriculum-hsk-admin/nest/__tests__/curriculum-hsk-admin.parse.test.ts
 * @description Epic 48 / Story 48-2 (curriculum edit): unit tests for the controller-boundary
 *   validation. A rejected body throws before the service runs, so it can write no audit row.
 */

import { describe, it, expect } from "vitest";
import { BadRequestException } from "@nestjs/common";
import {
  MAX_CURRICULUM_ID_LENGTH,
  parseCurriculumId,
  parseHskLevelBody,
} from "../curriculum-hsk-admin.controller.js";

function expectValidation(fn: () => unknown): void {
  let caught: unknown;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(BadRequestException);
  expect((caught as BadRequestException).getResponse()).toMatchObject({ code: "VALIDATION_ERROR" });
}

describe("parseHskLevelBody", () => {
  it("accepts every integer level from 1 to 7", () => {
    for (let level = 1; level <= 7; level++) {
      expect(parseHskLevelBody({ hskLevel: level })).toBe(level);
    }
  });

  it.each([
    ["a non-integer", { hskLevel: 2.5 }],
    ["NaN", { hskLevel: Number.NaN }],
    ["Infinity", { hskLevel: Number.POSITIVE_INFINITY }],
    ["a string", { hskLevel: "2" }],
    ["zero", { hskLevel: 0 }],
    ["above the maximum", { hskLevel: 8 }],
    ["a negative level", { hskLevel: -1 }],
    ["a missing field", {}],
    ["an unknown field", { hskLevel: 2, extra: true }],
  ])("rejects %s", (_label, body) => {
    expectValidation(() => parseHskLevelBody(body));
  });

  it("rejects a body that is not an object", () => {
    expectValidation(() => parseHskLevelBody([2]));
    expectValidation(() => parseHskLevelBody(null));
    expectValidation(() => parseHskLevelBody("2"));
  });
});

describe("parseCurriculumId", () => {
  it("accepts a non-empty bounded id", () => {
    expect(parseCurriculumId("w_00001", "wordId")).toBe("w_00001");
  });

  it("rejects an empty, blank, non-string or overlong id", () => {
    expectValidation(() => parseCurriculumId("", "wordId"));
    expectValidation(() => parseCurriculumId("   ", "wordId"));
    expectValidation(() => parseCurriculumId(42, "wordId"));
    expectValidation(() => parseCurriculumId("x".repeat(MAX_CURRICULUM_ID_LENGTH + 1), "wordId"));
  });
});
