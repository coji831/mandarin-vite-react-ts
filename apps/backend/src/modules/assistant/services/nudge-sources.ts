/**
 * @file apps/backend/src/modules/assistant/services/nudge-sources.ts
 * @description Sources for the practice nudge (Epic 44 / Story 44-05, store added in Epic 46 / Story 46-1). The
 *   store-backed sources read `NudgePreference` rows: a learner with no row is opted out and has no timezone, so the
 *   nudge fails closed. The fail-closed sources remain only as the `DailyPlanService` fallback when no source is
 *   injected; the assistant module injects the store-backed ones. The rule and the service do not change.
 */

import type { LearnerTimeZoneSource, NudgeOptInSource } from "../types/nudge.js";
import type { NudgePreferenceStore } from "../types/nudge-preference.js";

/** Reports every learner as not opted in (`optInDefault: false`). The fallback when no store is injected. */
export class FailClosedNudgeOptInSource implements NudgeOptInSource {
  async isOptedIn(_userId: string): Promise<boolean> {
    return false;
  }
}

/** Reports every learner as having no stored timezone, which suppresses the nudge. The fallback when no store is injected. */
export class NoLearnerTimeZoneSource implements LearnerTimeZoneSource {
  async timeZoneOf(_userId: string): Promise<string | null> {
    return null;
  }
}

/** Opt-in read from the preference store; a missing row means opted out. */
export class StoreNudgeOptInSource implements NudgeOptInSource {
  constructor(private readonly store: Pick<NudgePreferenceStore, "find">) {}

  async isOptedIn(userId: string): Promise<boolean> {
    return (await this.store.find(userId))?.optedIn === true;
  }
}

/** Learner timezone read from the preference store; a missing row or a null zone means no timezone. */
export class StoreLearnerTimeZoneSource implements LearnerTimeZoneSource {
  constructor(private readonly store: Pick<NudgePreferenceStore, "find">) {}

  async timeZoneOf(userId: string): Promise<string | null> {
    return (await this.store.find(userId))?.timeZone ?? null;
  }
}
