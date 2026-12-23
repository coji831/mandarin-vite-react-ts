/**
 * @file apps/backend/src/modules/preferences/repositories/ScriptPreferenceRepository.ts
 * @description Prisma-backed `ScriptPreferenceStore` over `User.scriptPreference` (Epic 49 / Story 49-2).
 */
import type { ScriptPreference } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { ScriptPreferenceStore } from "../types/script-preference.js";

export class ScriptPreferenceRepository implements ScriptPreferenceStore {
  async find(userId: string): Promise<string | null> {
    try {
      const row = await prisma.user.findUnique({
        where: { id: userId },
        select: { scriptPreference: true },
      });
      return row?.scriptPreference ?? null;
    } catch (error) {
      throw new Error("Failed to load script preference", { cause: error });
    }
  }

  async save(userId: string, script: ScriptPreference): Promise<void> {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: { scriptPreference: script },
        select: { id: true },
      });
    } catch (error) {
      throw new Error("Failed to save script preference", { cause: error });
    }
  }
}
