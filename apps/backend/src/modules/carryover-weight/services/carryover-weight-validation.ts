/**
 * @file apps/backend/src/modules/carryover-weight/services/carryover-weight-validation.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): the one rule for an accepted weight. A
 *   finite number from CARRYOVER_WEIGHT_MIN to CARRYOVER_WEIGHT_MAX inclusive. NaN, infinities, strings
 *   and out-of-range numbers are refused before anything is written.
 */

import {
  CARRYOVER_WEIGHT_MAX,
  CARRYOVER_WEIGHT_MIN,
  CarryoverWeightValidationError,
} from "../types/carryover-weight.js";

/** Returns the weight when it is an accepted value, or throws CarryoverWeightValidationError. */
export function validateCarryoverWeight(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new CarryoverWeightValidationError("weight must be a finite number");
  }
  if (value < CARRYOVER_WEIGHT_MIN || value > CARRYOVER_WEIGHT_MAX) {
    throw new CarryoverWeightValidationError(
      `weight must be from ${CARRYOVER_WEIGHT_MIN} to ${CARRYOVER_WEIGHT_MAX}`,
    );
  }
  return value;
}
