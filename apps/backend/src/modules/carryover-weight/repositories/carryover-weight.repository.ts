/**
 * @file apps/backend/src/modules/carryover-weight/repositories/carryover-weight.repository.ts
 * @description Epic 48 / Story 48-2 (carryover-weight change): Prisma access for the single-row
 *   `CarryoverWeight` table. The admin write (`applyWithAudit`) stores the value and appends its
 *   `AuditLog` row in ONE transaction, so a failed audit insert rolls the change back.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { AuditRecord } from "../../audit/index.js";
import {
  CARRYOVER_WEIGHT_DEFAULT,
  CARRYOVER_WEIGHT_ROW_ID,
  type CarryoverWeightRow,
} from "../types/carryover-weight.js";

export class CarryoverWeightRepository {
  /** The stored row, or null when no admin has changed the weight yet. */
  async findRow(): Promise<CarryoverWeightRow | null> {
    const row = await prisma.carryoverWeight.findUnique({
      where: { id: CARRYOVER_WEIGHT_ROW_ID },
    });
    if (!row) {
      return null;
    }
    return {
      weight: row.weight,
      updatedByAdminId: row.updatedByAdminId,
      updatedAt: row.updatedAt,
    };
  }

  /**
   * Stores `next` and appends the audit row in one transaction. The prior weight is read inside the
   * same transaction and passed to `buildAudit`; with no row it is the code default, so the audit
   * always records the value that was in effect.
   */
  async applyWithAudit(
    next: number,
    buildAudit: (priorWeight: number) => AuditRecord,
  ): Promise<number> {
    return prisma.$transaction(async (tx) => {
      const prior = await tx.carryoverWeight.findUnique({
        where: { id: CARRYOVER_WEIGHT_ROW_ID },
        select: { weight: true },
      });
      const priorWeight = prior ? prior.weight : CARRYOVER_WEIGHT_DEFAULT;
      const audit = buildAudit(priorWeight);

      await tx.carryoverWeight.upsert({
        where: { id: CARRYOVER_WEIGHT_ROW_ID },
        create: { id: CARRYOVER_WEIGHT_ROW_ID, weight: next, updatedByAdminId: audit.actorUserId },
        update: { weight: next, updatedByAdminId: audit.actorUserId },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: audit.actorUserId,
          action: audit.action,
          targetType: audit.targetType,
          targetId: audit.targetId,
          details: audit.details ?? undefined,
          occurredAt: audit.occurredAt,
        },
      });

      return next;
    });
  }
}
