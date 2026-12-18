/**
 * @file apps/backend/src/modules/ai/__tests__/partition-naming.test.ts
 * @description Tests for `AICallLog` partition naming (Epic 34 / Story 34-3).
 */
import { describe, it, expect } from "vitest";
import {
  AI_CALL_LOG_PARTITION_NAME_PATTERN,
  assertValidAICallLogPartitionName,
  partitionNameFor,
} from "../partition-naming.js";

describe("AICallLog partition naming (Story 34-3)", () => {
  it("builds zero-padded AICallLog_YYYY_MM names", () => {
    expect(partitionNameFor(2026, 12)).toBe("AICallLog_2026_12");
    expect(partitionNameFor(2027, 1)).toBe("AICallLog_2027_01");
  });

  it("throws on invalid year or month values", () => {
    expect(() => partitionNameFor(0, 1)).toThrow(/Failed to build AICallLog partition name/);
    expect(() => partitionNameFor(2026, 13)).toThrow(/Failed to build AICallLog partition name/);
    expect(() => partitionNameFor(2026, 1.5)).toThrow(/Failed to build AICallLog partition name/);
    expect(() => partitionNameFor(2026, 0)).toThrow(/Failed to build AICallLog partition name/);
  });

  it("matches only well-formed AICallLog_YYYY_MM names", () => {
    expect(AI_CALL_LOG_PARTITION_NAME_PATTERN.test("AICallLog_2026_12")).toBe(true);
    expect(AI_CALL_LOG_PARTITION_NAME_PATTERN.test("AICallLog_2026_1")).toBe(false);
    expect(AI_CALL_LOG_PARTITION_NAME_PATTERN.test("ActivityEvent_2026_12")).toBe(false);
    expect(AI_CALL_LOG_PARTITION_NAME_PATTERN.test("AICallLog_2026_12_extra")).toBe(false);
    expect(AI_CALL_LOG_PARTITION_NAME_PATTERN.test('AICallLog_2026_12"; DROP TABLE')).toBe(false);
  });

  it("assertValidAICallLogPartitionName accepts valid names and rejects malformed/month-invalid names", () => {
    expect(() => assertValidAICallLogPartitionName("AICallLog_2026_12")).not.toThrow();
    expect(() => assertValidAICallLogPartitionName("AICallLog_2027_01")).not.toThrow();
    for (const invalid of [
      'AICallLog_2026_12"; DROP TABLE "AICallLog',
      "AICallLog_2026_13",
      "AICallLog_2026_00",
      "AICallLog_0000_01",
      "AICallLog_2026_1",
      "ActivityEvent_2026_12",
      "",
    ]) {
      expect(() => assertValidAICallLogPartitionName(invalid), invalid).toThrow(
        /Failed to use AICallLog partition/,
      );
    }
  });
});
