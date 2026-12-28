/**
 * @file apps/backend/src/modules/assistant/repositories/DailyPlanWordPoolRepository.ts
 * @description Read of the HSK 1-2 vocabulary pool for the daily plan's new-word count (Epic 44 / Story 44-04). It
 *   reads only the word ids, and the service subtracts the studied set from them. The HSK 1-2 filter matches the
 *   study queue's pool (`StudyQueueRepository.findHsk12Words`).
 */

import { prisma } from "../../../shared/infrastructure/database/client.js";

/** The HSK levels the daily plan's new-word pool draws from. */
const DAILY_PLAN_HSK_LEVELS = [1, 2] as const;

export class DailyPlanWordPoolRepository {
  /** The ids of every HSK 1-2 word. Throws `Failed to load HSK word pool` when the read fails. */
  async findHsk12WordIds(): Promise<string[]> {
    try {
      const rows = await prisma.word.findMany({
        where: {
          wordHskLevels: { some: { hskLevel: { in: [...DAILY_PLAN_HSK_LEVELS] } } },
        },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      throw new Error("Failed to load HSK word pool", { cause: error });
    }
  }

  /** The ids of every HSK 1 word: the run's "N left at HSK 1" (Epic 51). */
  async findHsk1WordIds(): Promise<string[]> {
    try {
      const rows = await prisma.word.findMany({
        where: { wordHskLevels: { some: { hskLevel: 1 } } },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      throw new Error("Failed to load HSK word pool", { cause: error });
    }
  }
}
