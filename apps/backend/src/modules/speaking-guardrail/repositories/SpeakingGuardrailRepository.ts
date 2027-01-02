/**
 * @file apps/backend/src/modules/speaking-guardrail/repositories/SpeakingGuardrailRepository.ts
 * @description Prisma data access for the speaking guardrail (Epic 37 / Story 37-2):
 * the weekly minutes sum, the idempotent log insert, the target override and
 * the per-word heard/said marks (Epic 56 / Story 56-2).
 * The only file in the module that touches Prisma.
 */
import { Prisma } from "@prisma/client";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { SpeakingWordAction } from "@mandarin/shared-types";
import type {
  CreateSpeakingLogInput,
  SpeakingLogRecord,
  SpeakingNudgeKind,
} from "../types/index.js";

const LOG_SELECT = {
  id: true,
  userId: true,
  sessionType: true,
  minutes: true,
  completedAt: true,
  isoWeekKey: true,
  clientLogId: true,
} as const;

export class SpeakingGuardrailRepository {
  /** Sum of `minutes` for one user and UTC ISO week key. */
  async sumMinutesForWeek(userId: string, isoWeekKey: string): Promise<number> {
    const result = await prisma.speakingLog.aggregate({
      where: { userId, isoWeekKey },
      _sum: { minutes: true },
    });
    return result._sum.minutes ?? 0;
  }

  /** The user's existing log for a client id, or `null`. */
  async findByClientLogId(userId: string, clientLogId: string): Promise<SpeakingLogRecord | null> {
    const row = await prisma.speakingLog.findUnique({
      where: { userId_clientLogId: { userId, clientLogId } },
      select: LOG_SELECT,
    });
    return row as SpeakingLogRecord | null;
  }

  /**
   * Insert one log. Returns `null` when the `(userId, clientLogId)` unique
   * constraint fires (a concurrent replay), so the caller re-reads the winner.
   */
  async createLog(input: CreateSpeakingLogInput): Promise<SpeakingLogRecord | null> {
    try {
      const row = await prisma.speakingLog.create({ data: input, select: LOG_SELECT });
      return row as SpeakingLogRecord;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return null;
      }
      throw error;
    }
  }

  /** The stored target override, or `null` when the learner has none. */
  async findTargetMinutes(userId: string): Promise<number | null> {
    const row = await prisma.speakingTarget.findUnique({
      where: { userId },
      select: { targetMinutes: true },
    });
    return row?.targetMinutes ?? null;
  }

  /** Create or replace the learner's target override. */
  async upsertTargetMinutes(userId: string, targetMinutes: number): Promise<number> {
    const row = await prisma.speakingTarget.upsert({
      where: { userId },
      create: { userId, targetMinutes },
      update: { targetMinutes },
      select: { targetMinutes: true },
    });
    return row.targetMinutes;
  }

  /** The subset of `wordIds` that exist in the `Word` table. */
  async findExistingWordIds(wordIds: readonly string[]): Promise<string[]> {
    const rows = await prisma.word.findMany({
      where: { id: { in: [...wordIds] } },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  /**
   * Record `action` at `at` for each word, keeping the first time per word and
   * action: new rows are inserted with it, and an existing row is filled only
   * while that column is still null.
   */
  async markWords(
    userId: string,
    wordIds: readonly string[],
    action: SpeakingWordAction,
    at: Date,
  ): Promise<void> {
    const time = action === "heard" ? { heardAt: at } : { saidAt: at };
    const unset = action === "heard" ? { heardAt: null } : { saidAt: null };
    await prisma.$transaction([
      prisma.speakingWordRecord.createMany({
        data: wordIds.map((wordId) => ({ userId, wordId, ...time })),
        skipDuplicates: true,
      }),
      prisma.speakingWordRecord.updateMany({
        where: { userId, wordId: { in: [...wordIds] }, ...unset },
        data: time,
      }),
    ]);
  }

  /**
   * Insert one nudge row. Returns `true` on the first insert for
   * `(userId, kind, isoWeekKey)` and `false` when the unique key already
   * exists, so the caller raises the nudge once per week.
   */
  async createNudge(userId: string, kind: SpeakingNudgeKind, isoWeekKey: string): Promise<boolean> {
    try {
      await prisma.speakingNudge.create({ data: { userId, kind, isoWeekKey } });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return false;
      }
      throw error;
    }
  }
}
