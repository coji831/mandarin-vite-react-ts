/**
 * @file apps/backend/src/modules/exam-prep/repositories/ExamItemRepository.ts
 * @description Read of the authored words tagged to one HSK level (Epic 46 / Story 46-4). Only
 *   rows with a glyph, pinyin and meaning are mock items. Ordered by id so assembly is stable.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { ExamItemRecord, ExamItemSource } from "../types/index.js";

export class ExamItemRepository implements ExamItemSource {
  /** Throws `Failed to load exam items` when the read fails. */
  async findAuthoredWords(level: number): Promise<ExamItemRecord[]> {
    try {
      const rows = await prisma.word.findMany({
        where: {
          wordHskLevels: { some: { hskLevel: level } },
          simplified: { not: null },
          pinyin: { not: null },
          meaning: { not: null },
        },
        select: { id: true, simplified: true, pinyin: true, meaning: true, topic: true },
        orderBy: { id: "asc" },
      });
      const records: ExamItemRecord[] = [];
      for (const row of rows) {
        if (row.simplified && row.pinyin && row.meaning) {
          records.push({
            id: row.id,
            simplified: row.simplified,
            pinyin: row.pinyin,
            meaning: row.meaning,
            topic: row.topic ?? null,
          });
        }
      }
      return records;
    } catch (error) {
      throw new Error("Failed to load exam items", { cause: error });
    }
  }
}
