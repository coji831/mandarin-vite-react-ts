// @vitest-environment node
/**
 * @file engine.test.ts
 * @description Story 35-4 (AC5) — the frontend's quiz-failure item-type list
 * stays in step with the backend-validated `SRS_ITEM_TYPES` closed set.
 */

import { describe, it, expect } from "vitest";
import { SRS_ITEM_TYPES } from "@mandarin/shared-constants";
import { QUIZ_FAILED_ITEM_TYPES } from "../engine";

describe("QUIZ_FAILED_ITEM_TYPES", () => {
  it("matches the canonical SRS_ITEM_TYPES members (no drift, no extras)", () => {
    expect(QUIZ_FAILED_ITEM_TYPES.every((type) => SRS_ITEM_TYPES.includes(type))).toBe(true);
    expect([...QUIZ_FAILED_ITEM_TYPES].sort()).toEqual([...SRS_ITEM_TYPES].sort());
    expect(QUIZ_FAILED_ITEM_TYPES).toHaveLength(5);
  });
});
