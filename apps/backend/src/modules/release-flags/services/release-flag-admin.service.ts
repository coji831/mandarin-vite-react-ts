/**
 * @file apps/backend/src/modules/release-flags/services/release-flag-admin.service.ts
 * @description Epic 48 / Story 48-4 with 48-2 audit: the admin write path for release flags. Each
 *   toggle stores the flag state and appends one `AuditLog` row (who, when, what) in the same
 *   transaction, through `ReleaseFlagRepository.applyWithAudit`.
 */

import { createLogger } from "../../../shared/utils/logger.js";
import { buildAuditRecord, type AuditDetails } from "../../audit/index.js";
import type { ReleaseFlagRepository } from "../repositories/release-flag.repository.js";
import type { ReleaseFlagKey, ReleaseFlagRow } from "../types/release-flags.js";

const logger = createLogger("ReleaseFlagAdminService");

export const FLAG_TARGET_TYPE = "feature_flag";

export interface SetReleaseFlagInput {
  /** The verified admin's `User.id`, taken from the access token only. */
  actorUserId: string;
  flagKey: ReleaseFlagKey;
  isEnabled: boolean;
  rolloutCohort: string[];
}

/** Joins a cohort into one flat string for `AuditLog.details`, which holds no arrays. */
function cohortDetail(cohort: string[] | null): string | null {
  return cohort === null ? null : cohort.join(",");
}

export class ReleaseFlagAdminService {
  constructor(
    private readonly repository: ReleaseFlagRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Sets the flag and appends its audit row. Throws when either write fails; nothing is kept. */
  async setFlag(input: SetReleaseFlagInput): Promise<ReleaseFlagRow> {
    const occurredAt = this.clock();
    try {
      return await this.repository.applyWithAudit(
        input.flagKey,
        { isEnabled: input.isEnabled, rolloutCohort: input.rolloutCohort },
        (prior) => {
          const details: AuditDetails = {
            previousIsEnabled: prior ? prior.isEnabled : null,
            isEnabled: input.isEnabled,
            previousRolloutCohort: prior ? cohortDetail(prior.rolloutCohort) : null,
            rolloutCohort: cohortDetail(input.rolloutCohort),
          };
          return buildAuditRecord({
            actorUserId: input.actorUserId,
            action: "FLAG_TOGGLE",
            targetType: FLAG_TARGET_TYPE,
            targetId: input.flagKey,
            occurredAt,
            details,
          });
        },
      );
    } catch (error) {
      logger.error(`Failed to update release feature flag "${input.flagKey}"`, error);
      throw error;
    }
  }
}
