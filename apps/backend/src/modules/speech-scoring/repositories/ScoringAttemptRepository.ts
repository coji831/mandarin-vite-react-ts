/**
 * @file apps/backend/src/modules/speech-scoring/repositories/ScoringAttemptRepository.ts
 * @description Prisma data access for the result-only `ToneGateAttempt`
 * idempotency store (Epic 31 / Story 31-3).
 *
 * Only the scoring result columns are written — never audio or F0 samples
 * (F-02). Rows are keyed by the unique `idempotencyKey`.
 */
import prismaPkg from "@prisma/client";
import type { Prisma, ToneGateAttempt } from "@prisma/client";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { ScoringMode, StoredAttemptStatus, StoredScoringAttempt } from "../types/index.js";

// @prisma/client is CommonJS — destructure the runtime `Prisma` namespace from
// the default export (same reason as `database/client.ts`).
const { Prisma: PrismaRuntime } = prismaPkg;

function toStoredAttempt(row: ToneGateAttempt): StoredScoringAttempt {
  return {
    idempotencyKey: row.idempotencyKey,
    ownerKey: row.ownerKey,
    isGuest: row.isGuest,
    mode: row.mode as ScoringMode,
    drillId: row.drillId,
    drillIndex: row.drillIndex,
    totalDrills: row.totalDrills,
    attemptNumber: row.attemptNumber,
    status: row.status as StoredAttemptStatus,
    verdict: (row.verdict ?? null) as unknown as StoredScoringAttempt["verdict"],
    failingPairs: (row.failingPairs ?? []) as unknown as StoredScoringAttempt["failingPairs"],
    nextStep: row.nextStep,
    quotaState: row.quotaState,
  };
}

/** Prisma unique-constraint violation (`P2002`). */
export function isUniqueConstraintError(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === "P2002";
}

export class ScoringAttemptRepository {
  async findByIdempotencyKey(idempotencyKey: string): Promise<StoredScoringAttempt | null> {
    const row = await prisma.toneGateAttempt.findUnique({ where: { idempotencyKey } });
    return row === null ? null : toStoredAttempt(row);
  }

  /** Latest gate-mode attempt number for an owner (ignores `self_check` rows). */
  async findLatestGateAttemptNumber(ownerKey: string): Promise<number | null> {
    const row = await prisma.toneGateAttempt.findFirst({
      where: { ownerKey, mode: "gate", status: { not: "self_check" } },
      orderBy: { attemptNumber: "desc" },
      select: { attemptNumber: true },
    });
    return row === null ? null : row.attemptNumber;
  }

  /** All stored gate-mode rows of one attempt for an owner (ignores `self_check`). */
  async findGateAttemptRows(
    ownerKey: string,
    attemptNumber: number,
  ): Promise<StoredScoringAttempt[]> {
    const rows = await prisma.toneGateAttempt.findMany({
      where: { ownerKey, mode: "gate", attemptNumber, status: { not: "self_check" } },
    });
    return rows.map(toStoredAttempt);
  }

  /**
   * A stored gate-mode row for one drill inside one attempt (ignores
   * `self_check`) — bounds one score per drill per attempt so repeating a
   * drill with fresh idempotency keys cannot mint more scoring calls
   * (Story 31-5).
   */
  async findGateAttemptRowForDrill(
    ownerKey: string,
    attemptNumber: number,
    drillId: string,
  ): Promise<StoredScoringAttempt | null> {
    const row = await prisma.toneGateAttempt.findFirst({
      where: {
        ownerKey,
        mode: "gate",
        attemptNumber,
        drillId,
        status: { not: "self_check" },
      },
    });
    return row === null ? null : toStoredAttempt(row);
  }

  /**
   * Distinct scored gate attempt numbers for an owner since `since` (UTC day
   * start) — the counter behind the guest gate sub-cap (Story 31-5).
   * `self_check` rows make no scoring call and never count.
   */
  async findScoredGateAttemptNumbersSince(ownerKey: string, since: Date): Promise<number[]> {
    const rows = await prisma.toneGateAttempt.findMany({
      where: {
        ownerKey,
        mode: "gate",
        status: { not: "self_check" },
        createdAt: { gte: since },
      },
      select: { attemptNumber: true },
      distinct: ["attemptNumber"],
    });
    return rows.map((row) => row.attemptNumber);
  }

  /** Count scored rows for one speaking mode since `since` (Story 31-5). */
  async countScoredAttemptsSince(
    ownerKey: string,
    mode: ScoringMode,
    since: Date,
  ): Promise<number> {
    return prisma.toneGateAttempt.count({
      where: {
        ownerKey,
        mode,
        status: { not: "self_check" },
        createdAt: { gte: since },
      },
    });
  }

  async save(attempt: StoredScoringAttempt): Promise<StoredScoringAttempt> {
    const row = await prisma.toneGateAttempt.create({
      data: {
        idempotencyKey: attempt.idempotencyKey,
        ownerKey: attempt.ownerKey,
        isGuest: attempt.isGuest,
        mode: attempt.mode,
        drillId: attempt.drillId,
        drillIndex: attempt.drillIndex,
        totalDrills: attempt.totalDrills,
        attemptNumber: attempt.attemptNumber,
        status: attempt.status,
        verdict:
          attempt.verdict === null
            ? PrismaRuntime.JsonNull
            : (attempt.verdict as unknown as Prisma.InputJsonValue),
        failingPairs: attempt.failingPairs as unknown as Prisma.InputJsonValue,
        nextStep: attempt.nextStep,
        quotaState: attempt.quotaState,
      },
    });
    return toStoredAttempt(row);
  }
}
