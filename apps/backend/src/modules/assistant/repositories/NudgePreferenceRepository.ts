/**
 * @file apps/backend/src/modules/assistant/repositories/NudgePreferenceRepository.ts
 * @description Prisma-backed `NudgePreferenceStore` (Epic 46 / Story 46-1). Every query is keyed by a concrete
 *   `userId`; a missing row reads as null so callers treat it as opted out.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { NudgePreference } from "@mandarin/shared-types";
import type { NudgePreferenceChange, NudgePreferenceStore } from "../types/nudge-preference.js";

export class NudgePreferenceRepository implements NudgePreferenceStore {
  async find(userId: string): Promise<NudgePreference | null> {
    try {
      const row = await prisma.nudgePreference.findUnique({
        where: { userId },
        select: { optedIn: true, timeZone: true },
      });
      return row === null ? null : { optedIn: row.optedIn, timeZone: row.timeZone };
    } catch (error) {
      throw new Error("Failed to load nudge preference", { cause: error });
    }
  }

  async upsert(userId: string, change: NudgePreferenceChange): Promise<NudgePreference> {
    try {
      const row = await prisma.nudgePreference.upsert({
        where: { userId },
        create: { userId, optedIn: change.optedIn, timeZone: change.timeZone ?? null },
        update: {
          optedIn: change.optedIn,
          ...(change.timeZone === undefined ? {} : { timeZone: change.timeZone }),
        },
        select: { optedIn: true, timeZone: true },
      });
      return { optedIn: row.optedIn, timeZone: row.timeZone };
    } catch (error) {
      throw new Error("Failed to save nudge preference", { cause: error });
    }
  }
}
