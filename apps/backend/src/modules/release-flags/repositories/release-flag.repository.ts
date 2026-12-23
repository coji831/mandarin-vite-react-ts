/**
 * @file apps/backend/src/modules/release-flags/repositories/release-flag.repository.ts
 * @description Epic 48 / Story 48-4: Prisma access for the `FeatureFlag` table. The only
 *   production file in this module that touches `prisma.featureFlag`. The admin write path
 *   (`applyWithAudit`) appends its `AuditLog` row in the same transaction as the flag write.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { AuditRecord } from "../../audit/index.js";
import type { ReleaseFlagKey, ReleaseFlagRow } from "../types/release-flags.js";

/** The state an admin writes to one release flag. */
export interface ReleaseFlagState {
  isEnabled: boolean;
  rolloutCohort: string[];
}

function toRow(row: {
  flagKey: string;
  isEnabled: boolean;
  rolloutCohort: string[] | null;
}): ReleaseFlagRow {
  return {
    flagKey: row.flagKey,
    isEnabled: row.isEnabled,
    rolloutCohort: row.rolloutCohort ?? [],
  };
}

export class ReleaseFlagRepository {
  async findByKey(flagKey: string): Promise<ReleaseFlagRow | null> {
    const row = await prisma.featureFlag.findUnique({ where: { flagKey } });
    return row ? toRow(row) : null;
  }

  /**
   * Writes the flag and its audit row in ONE transaction. The prior row is read inside the same
   * transaction, and `buildAudit` receives it so the audit record carries the before and after values.
   * If the audit insert fails, the flag write rolls back with it: no change without a record.
   */
  async applyWithAudit(
    flagKey: ReleaseFlagKey,
    next: ReleaseFlagState,
    buildAudit: (prior: ReleaseFlagRow | null) => AuditRecord,
  ): Promise<ReleaseFlagRow> {
    return prisma.$transaction(async (tx) => {
      const priorRow = await tx.featureFlag.findUnique({ where: { flagKey } });
      const prior = priorRow ? toRow(priorRow) : null;
      const audit = buildAudit(prior);

      const saved = await tx.featureFlag.upsert({
        where: { flagKey },
        create: {
          flagKey,
          isEnabled: next.isEnabled,
          rolloutCohort: next.rolloutCohort,
          updatedByAdminId: audit.actorUserId,
        },
        update: {
          isEnabled: next.isEnabled,
          rolloutCohort: next.rolloutCohort,
          updatedByAdminId: audit.actorUserId,
        },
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

      return toRow(saved);
    });
  }
}
