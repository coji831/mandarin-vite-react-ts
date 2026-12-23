/**
 * @file apps/backend/src/modules/release-flags/services/release-flag.evaluator.ts
 * @description Epic 48 / Story 48-4: server-side evaluation of release feature flags.
 *
 *   Decision table (first match wins):
 *   1. Guest (no verified userId)                  -> OFF
 *   2. No row for the key                          -> OFF (recommended default)
 *   3. Row read fails (DB error, any throw)        -> OFF (fail closed)
 *   4. `is_enabled` = false                        -> OFF (rollback: toggle off, no deploy)
 *   5. `rollout_cohort` empty or NULL              -> ON for every signed-in learner
 *   6. `rollout_cohort` non-empty                  -> ON only when userId is in the list
 *
 *   No cache: a toggle takes effect on the next request. The evaluator reads no client input.
 */

import { createLogger } from "../../../shared/utils/logger.js";
import type { ReleaseFlagRepository } from "../repositories/release-flag.repository.js";
import {
  isReleaseFlagKey,
  type ReleaseFlagActor,
  type ReleaseFlagKey,
  type ReleaseFlagRow,
} from "../types/release-flags.js";

const logger = createLogger("ReleaseFlagEvaluator");

export class ReleaseFlagEvaluator {
  constructor(private readonly repository: ReleaseFlagRepository) {}

  /** Returns true only when the flag is on for this actor. Never throws. */
  async isEnabled(flagKey: ReleaseFlagKey, actor: ReleaseFlagActor): Promise<boolean> {
    if (!isReleaseFlagKey(flagKey)) {
      logger.warn(`Failed to evaluate release feature flag: unknown key "${String(flagKey)}"`);
      return false;
    }
    if (!actor.userId) {
      return false;
    }

    let row: ReleaseFlagRow | null;
    try {
      row = await this.repository.findByKey(flagKey);
    } catch (error) {
      logger.warn(`Failed to read release feature flag "${flagKey}" — evaluating as off`, error);
      return false;
    }

    return decide(row, actor.userId);
  }
}

/** Pure decision over a stored row. Exported for direct unit tests of the table above. */
export function decide(row: ReleaseFlagRow | null, userId: string): boolean {
  if (!row || !row.isEnabled) {
    return false;
  }
  const cohort = row.rolloutCohort ?? [];
  if (cohort.length === 0) {
    return true;
  }
  return cohort.includes(userId);
}
