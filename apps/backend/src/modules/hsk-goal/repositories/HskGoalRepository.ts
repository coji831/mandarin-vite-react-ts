/**
 * @file apps/backend/src/modules/hsk-goal/repositories/HskGoalRepository.ts
 * @description Prisma-backed `HskGoalStore` over the `HskGoal` table (Epic 55 / Story 55-2).
 */
import type { HskGoalLevel } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import { isHskGoalLevel, type HskGoalStore } from "../types/hsk-goal.js";

export class HskGoalRepository implements HskGoalStore {
  async find(userId: string): Promise<HskGoalLevel | null> {
    try {
      const row = await prisma.hskGoal.findUnique({
        where: { userId },
        select: { level: true },
      });
      return isHskGoalLevel(row?.level) ? row.level : null;
    } catch (error) {
      throw new Error("Failed to load HSK goal", { cause: error });
    }
  }

  async save(userId: string, level: HskGoalLevel): Promise<void> {
    try {
      await prisma.hskGoal.upsert({
        where: { userId },
        create: { userId, level },
        update: { level },
        select: { userId: true },
      });
    } catch (error) {
      throw new Error("Failed to save HSK goal", { cause: error });
    }
  }
}
