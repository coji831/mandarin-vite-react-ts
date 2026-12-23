/**
 * @file apps/backend/src/modules/carryover-weight/services/carryover-weight.service.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): the read path and the admin write path.
 *   The read falls back to CARRYOVER_WEIGHT_DEFAULT when no row exists, and also when the stored value is
 *   out of range, so a bad row never reads as zero. The write validates first: a refused value writes no
 *   row and no audit row.
 */

import { createLogger } from "../../../shared/utils/logger.js";
import { buildAuditRecord } from "../../audit/index.js";
import type { CarryoverWeightRepository } from "../repositories/carryover-weight.repository.js";
import {
  CARRYOVER_WEIGHT_DEFAULT,
  CARRYOVER_WEIGHT_TARGET_ID,
  CARRYOVER_WEIGHT_TARGET_TYPE,
  CarryoverWeightValidationError,
} from "../types/carryover-weight.js";
import { validateCarryoverWeight } from "./carryover-weight-validation.js";

const logger = createLogger("CarryoverWeightService");

export const CARRYOVER_WEIGHT_CHANGE_ACTION = "CARRYOVER_WEIGHT_CHANGE";

export interface SetCarryoverWeightInput {
  /** The verified admin's `User.id`, taken from the access token only. */
  actorUserId: string;
  weight: unknown;
}

export class CarryoverWeightService {
  constructor(
    private readonly repository: CarryoverWeightRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** The weight in effect: the stored value, or the default when none is stored or the stored value is invalid. */
  async readWeight(): Promise<number> {
    const row = await this.repository.findRow();
    if (!row) {
      return CARRYOVER_WEIGHT_DEFAULT;
    }
    try {
      return validateCarryoverWeight(row.weight);
    } catch (error) {
      if (error instanceof CarryoverWeightValidationError) {
        logger.warn("Stored carryover weight is out of range; using the default", {
          storedWeight: row.weight,
        });
        return CARRYOVER_WEIGHT_DEFAULT;
      }
      throw error;
    }
  }

  /** Validates, then stores the weight and appends one audit row. A refused value touches nothing. */
  async setWeight(input: SetCarryoverWeightInput): Promise<number> {
    const next = validateCarryoverWeight(input.weight);
    const occurredAt = this.clock();
    try {
      return await this.repository.applyWithAudit(next, (priorWeight) =>
        buildAuditRecord({
          actorUserId: input.actorUserId,
          action: CARRYOVER_WEIGHT_CHANGE_ACTION,
          targetType: CARRYOVER_WEIGHT_TARGET_TYPE,
          targetId: CARRYOVER_WEIGHT_TARGET_ID,
          occurredAt,
          details: { previousWeight: priorWeight, weight: next },
        }),
      );
    } catch (error) {
      logger.error("Failed to update carryover weight", error);
      throw error;
    }
  }
}
