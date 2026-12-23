/**
 * @file apps/backend/src/modules/carryover-weight/services/__tests__/carryover-weight.service.test.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): unit tests with a mocked repository.
 *   Proves the write rejects NaN, infinities, non-numbers and out-of-range values before any repository
 *   call (so no row and no audit row), that an accepted write carries before and after values, and that
 *   the read falls back to the default when no row exists or the stored value is out of range.
 */

import { describe, it, expect, vi } from "vitest";
import type { AuditRecord } from "../../../audit/index.js";
import type { CarryoverWeightRepository } from "../../repositories/carryover-weight.repository.js";
import {
  CARRYOVER_WEIGHT_DEFAULT,
  CARRYOVER_WEIGHT_MAX,
  CARRYOVER_WEIGHT_MIN,
  CarryoverWeightValidationError,
} from "../../types/carryover-weight.js";
import { CarryoverWeightService } from "../carryover-weight.service.js";
import { validateCarryoverWeight } from "../carryover-weight-validation.js";

const ACTOR = "admin-user-1";
const FIXED_NOW = new Date("2026-12-23T10:00:00.000Z");

function makeRepository(row: { weight: number } | null = null) {
  const findRow = vi.fn(async () =>
    row === null ? null : { weight: row.weight, updatedByAdminId: null, updatedAt: FIXED_NOW },
  );
  const applyWithAudit = vi.fn(
    async (next: number, build: (priorWeight: number) => AuditRecord) => {
      build(row ? row.weight : CARRYOVER_WEIGHT_DEFAULT);
      return next;
    },
  );
  return {
    repository: { findRow, applyWithAudit } as unknown as CarryoverWeightRepository,
    findRow,
    applyWithAudit,
  };
}

describe("validateCarryoverWeight", () => {
  it.each([CARRYOVER_WEIGHT_MIN, 1, 2.5, CARRYOVER_WEIGHT_MAX])("accepts %s", (value) => {
    expect(validateCarryoverWeight(value)).toBe(value);
  });

  it.each([
    ["NaN", Number.NaN],
    ["positive infinity", Number.POSITIVE_INFINITY],
    ["negative infinity", Number.NEGATIVE_INFINITY],
    ["a string", "1"],
    ["null", null],
    ["undefined", undefined],
    ["a boolean", true],
    ["below the minimum", CARRYOVER_WEIGHT_MIN - 0.01],
    ["above the maximum", CARRYOVER_WEIGHT_MAX + 0.01],
  ])("rejects %s", (_label, value) => {
    expect(() => validateCarryoverWeight(value)).toThrow(CarryoverWeightValidationError);
  });
});

describe("CarryoverWeightService.setWeight", () => {
  it.each([
    ["NaN", Number.NaN],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["out of range", CARRYOVER_WEIGHT_MAX + 1],
    ["a string", "2"],
  ])("refuses %s before any write, so no row and no audit row", async (_label, weight) => {
    const { repository, applyWithAudit } = makeRepository();
    const service = new CarryoverWeightService(repository, () => FIXED_NOW);

    await expect(service.setWeight({ actorUserId: ACTOR, weight })).rejects.toThrow(
      CarryoverWeightValidationError,
    );
    expect(applyWithAudit).not.toHaveBeenCalled();
  });

  it("stores the weight with an audit record carrying the default as the before value", async () => {
    const { repository, applyWithAudit } = makeRepository(null);
    const service = new CarryoverWeightService(repository, () => FIXED_NOW);

    const saved = await service.setWeight({ actorUserId: ACTOR, weight: 2.5 });

    expect(saved).toBe(2.5);
    expect(applyWithAudit).toHaveBeenCalledTimes(1);
    const [next, build] = applyWithAudit.mock.calls[0] as unknown as [
      number,
      (priorWeight: number) => AuditRecord,
    ];
    expect(next).toBe(2.5);
    expect(build(CARRYOVER_WEIGHT_DEFAULT)).toEqual({
      actorUserId: ACTOR,
      action: "CARRYOVER_WEIGHT_CHANGE",
      targetType: "carryover_weight",
      targetId: "default",
      occurredAt: FIXED_NOW,
      details: { previousWeight: CARRYOVER_WEIGHT_DEFAULT, weight: 2.5 },
    });
  });

  it("propagates a repository failure", async () => {
    const { repository, applyWithAudit } = makeRepository();
    applyWithAudit.mockRejectedValueOnce(new Error("db down"));
    const service = new CarryoverWeightService(repository, () => FIXED_NOW);

    await expect(service.setWeight({ actorUserId: ACTOR, weight: 2 })).rejects.toThrow("db down");
  });
});

describe("CarryoverWeightService.readWeight", () => {
  it("returns the default 1.0 when no row exists", async () => {
    const { repository } = makeRepository(null);
    const service = new CarryoverWeightService(repository, () => FIXED_NOW);

    expect(await service.readWeight()).toBe(1.0);
  });

  it("returns the stored value when it is in range", async () => {
    const { repository } = makeRepository({ weight: 2.5 });
    const service = new CarryoverWeightService(repository, () => FIXED_NOW);

    expect(await service.readWeight()).toBe(2.5);
  });

  it.each([
    ["NaN", Number.NaN],
    ["above the maximum", CARRYOVER_WEIGHT_MAX + 5],
    ["below the minimum", CARRYOVER_WEIGHT_MIN - 1],
  ])("falls back to the default, never zero, for a stored %s", async (_label, weight) => {
    const { repository } = makeRepository({ weight });
    const service = new CarryoverWeightService(repository, () => FIXED_NOW);

    expect(await service.readWeight()).toBe(CARRYOVER_WEIGHT_DEFAULT);
  });
});
