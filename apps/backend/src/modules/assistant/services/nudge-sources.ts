/**
 * @file apps/backend/src/modules/assistant/services/nudge-sources.ts
 * @description Default sources for the practice nudge (Epic 44 / Story 44-05). Both defaults fail closed, so no nudge
 *   reaches a learner until the owner approves a real store.
 *
 *   OWNER DECISION (blocks live nudges): there is no opt-in store and no learner timezone field in
 *   `apps/backend/prisma/schema.prisma`. The question for the owner: "Where is the per-learner nudge opt-in stored (a
 *   new Prisma field or model), and where is the learner IANA timezone stored (a new field on the user profile, and
 *   which surface sets it)?" Until the answer lands, `FailClosedNudgeOptInSource` reports "not opted in" for every
 *   learner and `NoLearnerTimeZoneSource` reports "no timezone" for every learner. Both are replaced by a store-backed
 *   implementation of the same interface; the rule and the service do not change.
 */

import type { LearnerTimeZoneSource, NudgeOptInSource } from "../types/nudge.js";

/** Reports every learner as not opted in (`optInDefault: false`). See the OWNER DECISION above. */
export class FailClosedNudgeOptInSource implements NudgeOptInSource {
  async isOptedIn(_userId: string): Promise<boolean> {
    return false;
  }
}

/** Reports every learner as having no stored timezone, which suppresses the nudge. See the OWNER DECISION above. */
export class NoLearnerTimeZoneSource implements LearnerTimeZoneSource {
  async timeZoneOf(_userId: string): Promise<string | null> {
    return null;
  }
}
