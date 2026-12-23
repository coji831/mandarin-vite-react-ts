/**
 * @file apps/backend/src/modules/carryover-weight/types/carryover-weight.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): the weight value, its documented range and
 *   the audit contract. No carryover weight existed in code or schema before this story (the carryover
 *   maths in `bridge/services/carryoverCalculator.ts` takes no weight input), so the default is set here.
 */

/**
 * The carryover weight used while no `CarryoverWeight` row exists. Default until the owner changes it
 * through `PUT /v1/admin/carryover/weight` (owner decision, 2026-12-23).
 */
export const CARRYOVER_WEIGHT_DEFAULT = 1.0;

/** Lowest accepted weight. Inclusive. */
export const CARRYOVER_WEIGHT_MIN = 0;

/** Highest accepted weight. Inclusive. */
export const CARRYOVER_WEIGHT_MAX = 10;

/** The single `CarryoverWeight` row's id. */
export const CARRYOVER_WEIGHT_ROW_ID = "default";

/** `AuditLog.targetType` and `targetId` for a carryover-weight write. */
export const CARRYOVER_WEIGHT_TARGET_TYPE = "carryover_weight";
export const CARRYOVER_WEIGHT_TARGET_ID = CARRYOVER_WEIGHT_ROW_ID;

/** The stored row, as the repository returns it. */
export interface CarryoverWeightRow {
  weight: number;
  updatedByAdminId: string | null;
  updatedAt: Date;
}

/** A value refused by the range rule. Mapped to 400 by the controller. */
export class CarryoverWeightValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CarryoverWeightValidationError";
  }
}
