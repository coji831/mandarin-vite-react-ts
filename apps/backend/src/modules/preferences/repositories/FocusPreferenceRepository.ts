/**
 * @file apps/backend/src/modules/preferences/repositories/FocusPreferenceRepository.ts
 * @description Prisma-backed `FocusStore` over `User.focusPreference` (Epic 51 / Story 51-1).
 */
import type { Focus } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { FocusStore } from "../types/focus-preference.js";

export class FocusPreferenceRepository implements FocusStore {
  async find(userId: string): Promise<string | null> {
    try {
      const row = await prisma.user.findUnique({
        where: { id: userId },
        select: { focusPreference: true },
      });
      return row?.focusPreference ?? null;
    } catch (error) {
      throw new Error("Failed to load focus preference", { cause: error });
    }
  }

  /** Saves the focus and clears both first-visit skips in the same write (epic 52 / story 52-2). */
  async save(userId: string, focus: Focus): Promise<void> {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: { focusPreference: focus, startSkippedAt: null, toneCheckSkippedAt: null },
        select: { id: true },
      });
    } catch (error) {
      throw new Error("Failed to save focus preference", { cause: error });
    }
  }
}
