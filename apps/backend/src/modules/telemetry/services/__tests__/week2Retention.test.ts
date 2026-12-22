/**
 * @file apps/backend/src/modules/telemetry/services/__tests__/week2Retention.test.ts
 * @description Unit tests for the Epic 47 / Story 47-1 week-2 registered retention function.
 * All timestamps are fixed literals (pinned time); the function reads no clock.
 */
import { describe, it, expect } from "vitest";
import {
  MILLIS_PER_DAY,
  WEEK2_FIRST_DAY,
  WEEK2_LAST_DAY,
  computeWeek2RegisteredRetention,
} from "../week2Retention.js";

const REGISTERED_AT = new Date("2026-01-01T00:00:00.000Z");

/** Returns the instant `days` days (and `extraMs` milliseconds) after registration. */
function afterDays(days: number, extraMs = 0): Date {
  return new Date(REGISTERED_AT.getTime() + days * MILLIS_PER_DAY + extraMs);
}

describe("computeWeek2RegisteredRetention", () => {
  it("pins the week-2 window to days 8 through 14", () => {
    expect(WEEK2_FIRST_DAY).toBe(8);
    expect(WEEK2_LAST_DAY).toBe(14);
  });

  it("counts a learner active on each boundary day of week 2", () => {
    const registrations = [{ userId: "u-first", registeredAt: REGISTERED_AT }];
    const first = computeWeek2RegisteredRetention(registrations, [
      { userId: "u-first", occurredAt: afterDays(8) },
    ]);
    expect(first.activeCount).toBe(1);

    const last = computeWeek2RegisteredRetention(registrations, [
      { userId: "u-first", occurredAt: afterDays(14, MILLIS_PER_DAY - 1) },
    ]);
    expect(last.activeCount).toBe(1);
  });

  it("does not count activity on day 7 or on day 15", () => {
    const registrations = [{ userId: "u1", registeredAt: REGISTERED_AT }];
    const result = computeWeek2RegisteredRetention(registrations, [
      { userId: "u1", occurredAt: afterDays(7, MILLIS_PER_DAY - 1) },
      { userId: "u1", occurredAt: afterDays(15) },
    ]);
    expect(result.activeCount).toBe(0);
    expect(result.value).toBe(0);
    expect(result.insufficient).toBe(false);
  });

  it("does not count activity at or before registration", () => {
    const registrations = [{ userId: "u1", registeredAt: REGISTERED_AT }];
    const result = computeWeek2RegisteredRetention(registrations, [
      { userId: "u1", occurredAt: REGISTERED_AT },
      { userId: "u1", occurredAt: afterDays(-9) },
    ]);
    expect(result.activeCount).toBe(0);
  });

  it("returns the share of the cohort active in week 2", () => {
    const registrations = [
      { userId: "a", registeredAt: REGISTERED_AT },
      { userId: "b", registeredAt: REGISTERED_AT },
      { userId: "c", registeredAt: REGISTERED_AT },
      { userId: "d", registeredAt: REGISTERED_AT },
    ];
    const result = computeWeek2RegisteredRetention(registrations, [
      { userId: "a", occurredAt: afterDays(10) },
      { userId: "b", occurredAt: afterDays(1) },
      { userId: "c", occurredAt: afterDays(30) },
    ]);
    expect(result).toEqual({ value: 0.25, insufficient: false, activeCount: 1, cohortSize: 4 });
  });

  it("counts a learner once even with many week-2 events", () => {
    const registrations = [{ userId: "a", registeredAt: REGISTERED_AT }];
    const result = computeWeek2RegisteredRetention(registrations, [
      { userId: "a", occurredAt: afterDays(8) },
      { userId: "a", occurredAt: afterDays(9) },
      { userId: "a", occurredAt: afterDays(14) },
    ]);
    expect(result.activeCount).toBe(1);
    expect(result.value).toBe(1);
  });

  it("ignores activity from users outside the registered cohort", () => {
    const registrations = [{ userId: "a", registeredAt: REGISTERED_AT }];
    const result = computeWeek2RegisteredRetention(registrations, [
      { userId: "guest-1", occurredAt: afterDays(10) },
    ]);
    expect(result.activeCount).toBe(0);
    expect(result.cohortSize).toBe(1);
  });

  it("uses each learner's own registration time", () => {
    const registrations = [
      { userId: "early", registeredAt: afterDays(0) },
      { userId: "late", registeredAt: afterDays(20) },
    ];
    const result = computeWeek2RegisteredRetention(registrations, [
      { userId: "late", occurredAt: afterDays(28) },
      { userId: "early", occurredAt: afterDays(25) },
    ]);
    expect(result.activeCount).toBe(1);
    expect(result.value).toBe(0.5);
  });

  it("returns value 0 with insufficient true when the cohort is empty", () => {
    const result = computeWeek2RegisteredRetention(
      [],
      [{ userId: "guest-1", occurredAt: afterDays(10) }],
    );
    expect(result).toEqual({ value: 0, insufficient: true, activeCount: 0, cohortSize: 0 });
  });

  it("returns value 0 with insufficient true for an empty cohort and no activity", () => {
    const result = computeWeek2RegisteredRetention([], []);
    expect(result.value).toBe(0);
    expect(result.insufficient).toBe(true);
  });

  it("returns value 0 without insufficient when the cohort has no week-2 activity", () => {
    const registrations = [{ userId: "a", registeredAt: REGISTERED_AT }];
    const result = computeWeek2RegisteredRetention(registrations, []);
    expect(result).toEqual({ value: 0, insufficient: false, activeCount: 0, cohortSize: 1 });
  });
});
