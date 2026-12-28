/**
 * @file apps/backend/src/modules/review/repositories/ReviewRepository.ts
 * @description Prisma data access for SRS scheduling state.
 *
 * Story 24-11 (Review Port + SRS Schema): RE-POINTED from the legacy
 * `ReviewItem` table to the absorbed additive `SrsCardState` table (Epic 24-11
 * schema — 4-state `SrsState` enum + reserved pgvector column). Interval-
 * doubling semantics are PRESERVED at the service layer (again=1d / good=
 * double / easy=triple, capped 60d) — FSRS scheduling is epic-34, NOT here.
 *
 * `ReviewItem` is kept INTACT (additive-only migration) and stays live until
 * the epic-28/34 destructive cleanup; this repository no longer reads/writes
 * it for SRS state.
 *
 * P0-1 (Story 24-1 stopgap + Story 24-11 structural): `findByUserAndTypes` /
 * `countDue` structurally reject `undefined` userId BEFORE any Prisma call.
 * Prisma silently drops `undefined` where-keys, so `where: { userId:
 * undefined }` would return EVERY user's rows. Returning an empty array / 0
 * here guarantees no ignore-`undefined` path survives on any optionalAuth SRS
 * read — a guest never sees another user's rows. In Nest land the calibrated
 * `RequireAuthGuard` (24-5) additionally blocks guests at the HTTP boundary
 * (401 before the controller), so `undefined` cannot reach this repository
 * through a route; this check is defense-in-depth shared with the Express path.
 */
import { prisma, type PrismaClientType } from "../../../shared/infrastructure/database/client.js";
import type { SrsCardState, SrsState, Prisma } from "@prisma/client";
import type { ReviewWordSource } from "../types/review.js";

/** The study fields an SRS upsert may set. */
interface SrsUpsertData {
  studyCount?: number;
  correctCount?: number;
  lastReviewed?: Date;
  nextReview?: Date;
  intervalDays?: number;
  source?: string;
  // FSRS scheduling columns (Epic 45 / Story 45-04) — written on every rating.
  state?: SrsState;
  lapses?: number;
  difficulty?: number;
  elapsedDays?: number;
  scheduledDays?: number;
  // Mastery backing (Epic 35 / Story 35-2) — written only for audio_spoken rows.
  stabilityDays?: number;
  productionSuccessCount?: number;
  productionSessionCount?: number;
  lastProductionAt?: Date | null;
}

function upsertUpdate(data: SrsUpsertData) {
  return {
    studyCount: data.studyCount,
    correctCount: data.correctCount,
    lastReviewed: data.lastReviewed,
    nextReview: data.nextReview,
    intervalDays: data.intervalDays,
    // Epic 35 / Story 35-4 (D8): an existing row must also receive the new
    // rating source (e.g. `quiz_failure` on an already-due item). `undefined`
    // is ignored by Prisma, so callers that omit `source` leave it untouched.
    source: data.source,
    state: data.state,
    lapses: data.lapses,
    difficulty: data.difficulty,
    elapsedDays: data.elapsedDays,
    scheduledDays: data.scheduledDays,
    stabilityDays: data.stabilityDays,
    productionSuccessCount: data.productionSuccessCount,
    productionSessionCount: data.productionSessionCount,
    lastProductionAt: data.lastProductionAt,
  };
}

function upsertCreate(data: SrsUpsertData) {
  return {
    studyCount: data.studyCount,
    correctCount: data.correctCount,
    lastReviewed: data.lastReviewed,
    nextReview: data.nextReview,
    intervalDays: data.intervalDays,
    source: data.source || "viewed",
    state: data.state,
    lapses: data.lapses,
    difficulty: data.difficulty,
    elapsedDays: data.elapsedDays,
    scheduledDays: data.scheduledDays,
    stabilityDays: data.stabilityDays,
    productionSuccessCount: data.productionSuccessCount,
    productionSessionCount: data.productionSessionCount,
    lastProductionAt: data.lastProductionAt,
  };
}

/**
 * Write one scheduling row inside an existing transaction.
 *
 * A dimension row uses the atomic compound-key upsert; the legacy (`null`) row
 * cannot, because Prisma's compound-unique input types the nullable member as
 * `string` and rejects `null`.
 */
async function writeWithin(
  tx: Prisma.TransactionClient,
  userId: string,
  itemType: string,
  itemId: string,
  data: SrsUpsertData,
  skillDimension: string | null,
): Promise<SrsCardState> {
  if (skillDimension !== null) {
    return tx.srsCardState.upsert({
      where: {
        userId_itemType_itemId_skillDimension: { userId, itemType, itemId, skillDimension },
      },
      update: upsertUpdate(data),
      create: { userId, itemType, itemId, skillDimension, ...upsertCreate(data) },
    });
  }

  const existing = await tx.srsCardState.findFirst({
    where: { userId, itemType, itemId, skillDimension: null },
  });

  if (existing) {
    return tx.srsCardState.update({ where: { id: existing.id }, data: upsertUpdate(data) });
  }

  return tx.srsCardState.create({
    data: { userId, itemType, itemId, skillDimension: null, ...upsertCreate(data) },
  });
}

export class ReviewRepository {
  /**
   * The Prisma client is injected so integration tests can bind a dedicated test database. The
   * default is the app's shared client, so every production construction (`new ReviewRepository()`)
   * is unchanged.
   */
  constructor(private readonly db: PrismaClientType = prisma) {}

  async findDueItems(
    userId: string,
    itemTypePrefix: string,
    limit: number = 10,
  ): Promise<SrsCardState[]> {
    return this.db.srsCardState.findMany({
      where: {
        userId,
        nextReview: { lte: new Date() },
        itemType: { startsWith: itemTypePrefix },
      },
      orderBy: { nextReview: "asc" },
      take: limit,
    });
  }

  async findRecentItems(
    userId: string,
    itemTypePrefix: string,
    limit: number = 10,
    days: number = 7,
  ): Promise<SrsCardState[]> {
    const since = new Date(Date.now() - days * 86400000);
    return this.db.srsCardState.findMany({
      where: {
        userId,
        lastReviewed: { gte: since },
        itemType: { startsWith: itemTypePrefix },
      },
      orderBy: { lastReviewed: "desc" },
      take: limit,
    });
  }

  /**
   * Read one scheduling row for an item + skill.
   *
   * `skillDimension = null` is the legacy row (an item studied before Epic 27).
   * Prisma types the compound-unique input's nullable member as `string`, so a
   * `null` lookup cannot use `findUnique`; it uses `findFirst` instead, which is
   * safe because the unique index is NULLS NOT DISTINCT (see the migration).
   */
  async findByUserAndItem(
    userId: string,
    itemType: string,
    itemId: string,
    skillDimension: string | null = null,
  ): Promise<SrsCardState | null> {
    if (skillDimension === null) {
      return this.db.srsCardState.findFirst({
        where: { userId, itemType, itemId, skillDimension: null },
      });
    }

    return this.db.srsCardState.findUnique({
      where: {
        userId_itemType_itemId_skillDimension: { userId, itemType, itemId, skillDimension },
      },
    });
  }

  /**
   * Find SRS scheduling state by user and a list of item types.
   *
   * P0-1 (Story 24-1 + 24-11): structurally reject `undefined` userId BEFORE
   * any Prisma call. Prisma silently drops `undefined` where-keys, so
   * `where: { userId: undefined }` would return EVERY user's rows. Returning
   * an empty array here guarantees no ignore-`undefined` path survives on any
   * optionalAuth SRS read — a guest never sees another user's rows.
   */
  async findByUserAndTypes(
    userId: string | undefined,
    itemTypes: readonly string[],
  ): Promise<SrsCardState[]> {
    if (userId === undefined) {
      return [];
    }
    return this.db.srsCardState.findMany({
      where: {
        userId,
        itemType: { in: [...itemTypes] },
      },
      orderBy: { nextReview: "asc" },
    });
  }

  /**
   * Load the `word` review queue source pool (Epic 35 / Story 35-3):
   * HSK 1-2 words — membership is any `WordHskLevel` tag in {1, 2}, deduped by
   * `wordId` (the relation filter returns each word once) — projected to the
   * fields the item builder needs. Ordering hints are not used here; the queue
   * is shuffled by the service.
   */
  async findWordReviewPool(): Promise<ReviewWordSource[]> {
    return this.db.word.findMany({
      where: {
        simplified: { not: null },
        wordHskLevels: { some: { hskLevel: { in: [1, 2] } } },
      },
      select: {
        id: true,
        simplified: true,
        pinyin: true,
        meaning: true,
        wordHskLevels: { select: { hskLevel: true } },
      },
      orderBy: { id: "asc" },
    });
  }

  /**
   * Find a single SRS scheduling row by its primary key.
   */
  async findById(id: string): Promise<SrsCardState | null> {
    return this.db.srsCardState.findUnique({ where: { id } });
  }

  /**
   * Create a new SRS scheduling row.
   */
  async create(data: Prisma.SrsCardStateCreateInput): Promise<SrsCardState> {
    return this.db.srsCardState.create({ data });
  }

  /**
   * Update an SRS scheduling row's study fields by primary key.
   */
  async update(id: string, data: Prisma.SrsCardStateUpdateInput): Promise<SrsCardState> {
    return this.db.srsCardState.update({
      where: { id },
      data,
    });
  }

  /**
   * Create or update one SRS scheduling row.
   *
   * `skillDimension` defaults to `null` — the legacy row for an item studied
   * before the Epic 27 dimension existed. The unique index is NULLS NOT
   * DISTINCT, so two `null` rows for the same item cannot both exist.
   *
   * Prisma's compound-unique input cannot carry `null`, so the legacy path uses
   * a transactional find-then-write instead of `upsert`; the dimension path uses
   * the atomic `upsert` on the four-column key.
   */
  async upsert(
    userId: string,
    itemType: string,
    itemId: string,
    data: SrsUpsertData,
    skillDimension: string | null = null,
    afterWrite?: (tx: Prisma.TransactionClient) => Promise<void>,
  ): Promise<SrsCardState> {
    if (skillDimension === null || afterWrite) {
      return this.db.$transaction(async (tx) => {
        const row = await writeWithin(tx, userId, itemType, itemId, data, skillDimension);
        if (afterWrite) {
          await afterWrite(tx);
        }
        return row;
      });
    }

    return this.db.srsCardState.upsert({
      where: {
        userId_itemType_itemId_skillDimension: { userId, itemType, itemId, skillDimension },
      },
      update: upsertUpdate(data),
      create: { userId, itemType, itemId, skillDimension, ...upsertCreate(data) },
    });
  }

  /**
   * Queue a word for review on one skill dimension, from a reader save (Epic 39 /
   * Story 39-3, save path).
   *
   * Creates the `(word, wordId, skillDimension)` row when it is absent: due now, with
   * no study, production or stability history. When the row exists the call changes
   * nothing: `update` is empty, so no schedule column, no `stabilityDays`, no
   * production counter and no `lastProductionAt` moves. A save is therefore never a
   * rating and never resets mastery, and it does not count as a study (`studyCount`
   * stays at its default). No recognition projection runs: that happens on a rating.
   */
  async enqueueWordItem(userId: string, wordId: string, skillDimension: string): Promise<void> {
    await this.db.srsCardState.upsert({
      where: {
        userId_itemType_itemId_skillDimension: {
          userId,
          itemType: "word",
          itemId: wordId,
          skillDimension,
        },
      },
      update: {},
      create: {
        userId,
        itemType: "word",
        itemId: wordId,
        skillDimension,
        nextReview: new Date(),
        intervalDays: 1,
        source: "viewed",
      },
    });
  }

  /**
   * Count SRS scheduling rows due for a user.
   *
   * P0-1 (Story 24-1 + 24-11): same structural `undefined`-userId rejection as
   * findByUserAndTypes — `prisma.srsCardState.count({ where: { userId:
   * undefined } })` would count EVERY user's due rows. Return 0 instead.
   */
  async countDue(userId: string | undefined, itemTypePrefix: string): Promise<number> {
    if (userId === undefined) {
      return 0;
    }
    return this.db.srsCardState.count({
      where: {
        userId,
        nextReview: { lte: new Date() },
        itemType: { startsWith: itemTypePrefix },
      },
    });
  }

  /**
   * Count ReviewLog rows for a user in `[from, to)`. Read-only; consumed by the
   * speaking guardrail (Epic 37) to tell "learning but not speaking" from "away".
   */
  async countReviewLogsBetween(userId: string, from: Date, to: Date): Promise<number> {
    return this.db.reviewLog.count({
      where: { userId, timestamp: { gte: from, lt: to } },
    });
  }
}
