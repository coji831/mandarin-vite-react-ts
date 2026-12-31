/**
 * @file apps/backend/src/modules/quick-test/repositories/QuickTestRepository.ts
 * @description Prisma-backed `QuickTestStore` (Epic 55 / Story 55-6). Marks are written to `SrsCardState` (item type
 *   "word", the digital recognition dimension) so the Progress "read words" count reads them. Each submit and each undo
 *   runs in one transaction.
 */
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import type { QuickTestOption } from "@mandarin/shared-types";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type {
  QuickTestMark,
  QuickTestQuestionRecord,
  QuickTestStore,
  QuickTestSubmitRecord,
} from "../types/quick-test.js";

const ITEM_TYPE = "word";
const SKILL = SKILL_DIMENSIONS.DIGITAL_RECOGNITION;
/**
 * A marked-known word is scheduled this far out so the review queue (every reader filters on `nextReview <= now`)
 * never picks it up, while the Progress read count (which reads `correctCount`) still counts it.
 */
const KNOWN_NEXT_REVIEW = new Date("2999-12-31T00:00:00.000Z");

function isOptionList(value: unknown): value is QuickTestOption[] {
  return (
    Array.isArray(value) &&
    value.every(
      (option) =>
        typeof option === "object" &&
        option !== null &&
        typeof (option as QuickTestOption).id === "string" &&
        typeof (option as QuickTestOption).meaning === "string",
    )
  );
}

function isMarkList(value: unknown): value is QuickTestMark[] {
  return (
    Array.isArray(value) &&
    value.every(
      (mark) =>
        typeof mark === "object" &&
        mark !== null &&
        typeof (mark as QuickTestMark).wordId === "string" &&
        typeof (mark as QuickTestMark).created === "boolean",
    )
  );
}

export class QuickTestRepository implements QuickTestStore {
  async listQuestions(): Promise<QuickTestQuestionRecord[]> {
    try {
      const rows = await prisma.quickTestQuestion.findMany({
        orderBy: { position: "asc" },
        include: { word: { select: { simplified: true, pinyin: true } } },
      });
      return rows.map((row) => {
        if (
          !isOptionList(row.options) ||
          row.word.simplified === null ||
          row.word.pinyin === null
        ) {
          throw new Error(`Malformed quick test question ${row.id}`);
        }
        return {
          id: row.id,
          position: row.position,
          wordId: row.wordId,
          chinese: row.word.simplified,
          pinyin: row.word.pinyin,
          options: row.options,
          correctOptionId: row.correctOptionId,
        };
      });
    } catch (error) {
      throw new Error("Failed to load quick test questions", { cause: error });
    }
  }

  async recordSubmit(userId: string, wordIds: readonly string[]): Promise<QuickTestSubmitRecord> {
    try {
      return await prisma.$transaction(async (tx) => {
        const marks: QuickTestMark[] = [];
        for (const wordId of wordIds) {
          const key = {
            userId_itemType_itemId_skillDimension: {
              userId,
              itemType: ITEM_TYPE,
              itemId: wordId,
              skillDimension: SKILL,
            },
          };
          const existing = await tx.srsCardState.findUnique({
            where: key,
            select: { id: true, nextReview: true },
          });
          if (existing) {
            await tx.srsCardState.update({
              where: key,
              data: { correctCount: { increment: 1 }, nextReview: KNOWN_NEXT_REVIEW },
            });
          } else {
            await tx.srsCardState.create({
              data: {
                userId,
                itemType: ITEM_TYPE,
                itemId: wordId,
                skillDimension: SKILL,
                correctCount: 1,
                nextReview: KNOWN_NEXT_REVIEW,
              },
            });
          }
          marks.push({
            wordId,
            created: !existing,
            priorNextReview: existing ? existing.nextReview.toISOString() : null,
          });
        }
        const row = await tx.quickTestSubmit.create({
          data: { userId, marks: marks.map((mark) => ({ ...mark })) },
          select: { id: true },
        });
        return { id: row.id, marks, undone: false };
      });
    } catch (error) {
      throw new Error("Failed to save quick test submit", { cause: error });
    }
  }

  async findLatestSubmit(userId: string): Promise<QuickTestSubmitRecord | null> {
    try {
      const row = await prisma.quickTestSubmit.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { id: true, marks: true, undoneAt: true },
      });
      if (!row) return null;
      if (!isMarkList(row.marks)) {
        throw new Error(`Malformed quick test submit ${row.id}`);
      }
      return { id: row.id, marks: row.marks, undone: row.undoneAt !== null };
    } catch (error) {
      throw new Error("Failed to load quick test submit", { cause: error });
    }
  }

  async undoSubmit(userId: string, submit: QuickTestSubmitRecord): Promise<void> {
    try {
      await prisma.$transaction(async (tx) => {
        for (const mark of submit.marks) {
          const where = {
            userId,
            itemType: ITEM_TYPE,
            itemId: mark.wordId,
            skillDimension: SKILL,
          };
          if (mark.created) {
            await tx.srsCardState.deleteMany({ where });
          } else {
            await tx.srsCardState.updateMany({
              where: { ...where, correctCount: { gt: 0 } },
              data: {
                correctCount: { decrement: 1 },
                ...(mark.priorNextReview ? { nextReview: new Date(mark.priorNextReview) } : {}),
              },
            });
          }
        }
        await tx.quickTestSubmit.update({
          where: { id: submit.id },
          data: { undoneAt: new Date() },
        });
      });
    } catch (error) {
      throw new Error("Failed to undo quick test submit", { cause: error });
    }
  }
}
