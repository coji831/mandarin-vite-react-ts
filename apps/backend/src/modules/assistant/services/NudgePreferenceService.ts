/**
 * @file apps/backend/src/modules/assistant/services/NudgePreferenceService.ts
 * @description Reads and writes a registered learner's nudge preference (Epic 46 / Story 46-1). Input is validated at
 *   the controller; this service rejects an empty user id so no guest-keyed row can exist.
 */
import type { NudgePreference } from "@mandarin/shared-types";
import {
  DEFAULT_NUDGE_PREFERENCE,
  type NudgePreferenceChange,
  type NudgePreferenceStore,
} from "../types/nudge-preference.js";

export class NudgePreferenceService {
  constructor(private readonly store: NudgePreferenceStore) {}

  /** The learner's preference; a missing row is opted out with no timezone. */
  async get(userId: string): Promise<NudgePreference> {
    assertUserId(userId);
    return (await this.store.find(userId)) ?? { ...DEFAULT_NUDGE_PREFERENCE };
  }

  /** Saves the learner's choice and returns what is stored. */
  async set(userId: string, change: NudgePreferenceChange): Promise<NudgePreference> {
    assertUserId(userId);
    return this.store.upsert(userId, change);
  }
}

function assertUserId(userId: string): void {
  if (typeof userId !== "string" || userId === "") {
    throw new Error("Failed to access nudge preference: userId is required");
  }
}
