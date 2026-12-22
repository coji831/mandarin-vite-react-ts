/**
 * @file apps/backend/src/modules/telemetry/services/__tests__/switchAdoption.test.ts
 * @description Unit tests for the Epic 47 / Story 47-5 switch adoption metric. Fixture rows only
 *   (no committed PathTransitionEvent writer exists yet, Epic 41). Timestamps are fixed literals;
 *   the function reads no clock.
 */
import { describe, it, expect } from "vitest";
import { computeSwitchAdoption, type SwitchTransitionRecord } from "../switchAdoption.js";

const TRIGGERED_AT = new Date("2026-01-05T00:00:00.000Z");
const CONFIRMED_AT = new Date("2026-01-06T00:00:00.000Z");

function transition(transitionId: string, confirmedAt: Date | null): SwitchTransitionRecord {
  return { transitionId, triggeredAt: TRIGGERED_AT, confirmedAt };
}

describe("computeSwitchAdoption", () => {
  it("counts completed switches over triggered switches on a mixed fixture set", () => {
    const fixtures: SwitchTransitionRecord[] = [
      transition("t1", CONFIRMED_AT),
      transition("t2", null),
      transition("t3", CONFIRMED_AT),
      transition("t4", null),
    ];
    expect(computeSwitchAdoption(fixtures)).toEqual({
      value: 0.5,
      insufficient: false,
      numerator: 2,
      denominator: 4,
    });
  });

  it("counts a switch with no confirmation as incomplete", () => {
    expect(computeSwitchAdoption([transition("t1", null)])).toEqual({
      value: 0,
      insufficient: false,
      numerator: 0,
      denominator: 1,
    });
  });

  it("returns 0 with insufficient set for empty input, not an error", () => {
    expect(computeSwitchAdoption([])).toEqual({
      value: 0,
      insufficient: true,
      numerator: 0,
      denominator: 0,
    });
  });

  it("counts each transition_id once, keeping the first record", () => {
    const result = computeSwitchAdoption([
      transition("t1", CONFIRMED_AT),
      transition("t1", null),
      transition("t2", null),
    ]);
    expect(result).toEqual({
      value: 0.5,
      insufficient: false,
      numerator: 1,
      denominator: 2,
    });
  });
});
