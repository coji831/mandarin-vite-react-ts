/**
 * @file apps/backend/src/modules/hsk-goal/services/HskGoalService.ts
 * @description Reads and writes a signed-in learner's HSK goal (Epic 55 / Story 55-2). Input is validated at the
 *   controller; this service rejects an empty user id so a missing id never reaches the store.
 */
import type { HskGoalData, HskGoalLevel } from "@mandarin/shared-types";
import type { HskGoalStore } from "../types/hsk-goal.js";

export class HskGoalService {
  constructor(private readonly store: HskGoalStore) {}

  /** The learner's goal; `level` is null when none is set. */
  async get(userId: string): Promise<HskGoalData> {
    assertUserId(userId);
    return { level: await this.store.find(userId) };
  }

  /** Saves the learner's goal and returns it. */
  async set(userId: string, level: HskGoalLevel): Promise<HskGoalData> {
    assertUserId(userId);
    await this.store.save(userId, level);
    return { level };
  }
}

function assertUserId(userId: string): void {
  if (typeof userId !== "string" || userId === "") {
    throw new Error("Failed to access HSK goal: userId is required");
  }
}
