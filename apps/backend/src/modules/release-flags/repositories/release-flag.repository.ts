/**
 * @file apps/backend/src/modules/release-flags/repositories/release-flag.repository.ts
 * @description Epic 48 / Story 48-4: Prisma access for the `FeatureFlag` table. The only
 *   production file in this module that touches `prisma.featureFlag`.
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { ReleaseFlagRow } from "../types/release-flags.js";

export class ReleaseFlagRepository {
  async findByKey(flagKey: string): Promise<ReleaseFlagRow | null> {
    const row = await prisma.featureFlag.findUnique({ where: { flagKey } });
    if (!row) {
      return null;
    }
    return {
      flagKey: row.flagKey,
      isEnabled: row.isEnabled,
      rolloutCohort: row.rolloutCohort ?? [],
    };
  }
}
