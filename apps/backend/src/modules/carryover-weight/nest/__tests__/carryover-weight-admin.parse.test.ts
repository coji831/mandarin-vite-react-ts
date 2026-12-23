/**
 * @file apps/backend/src/modules/carryover-weight/nest/__tests__/carryover-weight-admin.parse.test.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): controller-boundary validation. A rejected
 *   body throws before the service runs, so it can write no audit row.
 */

import { describe, it, expect } from "vitest";
import { BadRequestException } from "@nestjs/common";
import { parseCarryoverWeightBody } from "../carryover-weight-admin.controller.js";

describe("parseCarryoverWeightBody", () => {
  it("accepts a finite in-range weight", () => {
    expect(parseCarryoverWeightBody({ weight: 2.5 })).toBe(2.5);
  });

  it.each([
    ["a missing weight", {}],
    ["a string weight", { weight: "2" }],
    ["an out-of-range weight", { weight: 11 }],
    ["an unknown field", { weight: 2, extra: 1 }],
    ["a non-object body", [2]],
    ["a null body", null],
  ])("rejects %s with a 400 VALIDATION_ERROR", (_label, body) => {
    let caught: unknown;
    try {
      parseCarryoverWeightBody(body);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BadRequestException);
    expect((caught as BadRequestException).getResponse()).toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });
});
