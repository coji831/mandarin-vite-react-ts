/**
 * @file apps/backend/src/modules/preferences/repositories/FirstRunPreferenceRepository.ts
 * @description Prisma-backed `FirstRunStore` over `User.startSkippedAt` and `User.toneCheckSkippedAt` (Epic 52 / Story 52-2).
 */
import type { FirstRunStep } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { FirstRunSkipRow, FirstRunStore } from "../types/first-run-preference.js";

export class FirstRunPreferenceRepository implements FirstRunStore {
  async find(userId: string): Promise<FirstRunSkipRow> {
    try {
      const row = await prisma.user.findUnique({
        where: { id: userId },
        select: { startSkippedAt: true, toneCheckSkippedAt: true },
      });
      return {
        startSkippedAt: row?.startSkippedAt ?? null,
        toneCheckSkippedAt: row?.toneCheckSkippedAt ?? null,
      };
    } catch (error) {
      throw new Error("Failed to load first-run preference", { cause: error });
    }
  }

  async setSkip(userId: string, step: FirstRunStep, skippedAt: Date | null): Promise<void> {
    const data =
      step === "start" ? { startSkippedAt: skippedAt } : { toneCheckSkippedAt: skippedAt };
    try {
      await prisma.user.update({
        where: { id: userId },
        data,
        select: { id: true },
      });
    } catch (error) {
      throw new Error("Failed to save first-run preference", { cause: error });
    }
  }
}
