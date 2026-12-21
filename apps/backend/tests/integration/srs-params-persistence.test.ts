/**
 * @file apps/backend/tests/integration/srs-params-persistence.test.ts
 * @description Real-Postgres persistence round trip for Epic 45 per-user FSRS parameters.
 *   AC3: `UserSrsParamsRepository` returns DEFAULT_PARAMS with no row, persists a valid retention
 *   change (source `default`), and rejects an out-of-range retention without touching the row.
 *   AC5: seeded `review_rating` ActivityEvent rows (at least MIN_REVIEWS_FOR_FIT) drive one real
 *   `SrsFittingService.fitUserIfDue` run with the real optimizer; the row ends `fitted` with 21
 *   finite weights and `fittedAt` set.
 *
 *   Database selection: the test reads `TEST_DATABASE_URL` only. It never reads `DATABASE_URL`, and
 *   it builds its own Prisma client from `TEST_DATABASE_URL` and injects that client into the
 *   repository, so no write reaches the app's shared client. Skipped when `TEST_DATABASE_URL` is
 *   unset or the database does not answer a probe. It writes and then deletes rows for generated
 *   user ids only.
 *
 *   Reader seam: `SrsFittingService` reads events through the `ReviewRatingReader` interface. The
 *   test supplies a reader that queries the test client directly, because `ActivityEventRepository`
 *   binds to the shared client. The reader returns real rows from the test database; nothing is
 *   stubbed.
 */
import { randomUUID } from "node:crypto";
import prismaPkg from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { DEFAULT_PARAMS } from "@mandarin/srs-core";
import { UserSrsParamsRepository } from "../../src/modules/review/repositories/UserSrsParamsRepository.js";
import { SrsFittingService } from "../../src/modules/review/services/SrsFittingService.js";
import {
  MIN_REVIEWS_FOR_FIT,
  REVIEW_RATING_EVENT,
} from "../../src/modules/review/services/srs-fitting.js";
import { parseActivityEvent } from "../../src/modules/activity/schemas/activity-event.schema.js";

const { PrismaClient } = prismaPkg;

/**
 * Read at module top. ES imports are hoisted, so shared config loads first; this test never uses
 * DATABASE_URL, and only TEST_DATABASE_URL selects the database.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

function createTestPrisma(connectionString: string) {
  // Same adapter convention as src/shared/infrastructure/database/client.ts.
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter, log: ["error", "warn"] });
}

const testPrisma = testDatabaseUrl ? createTestPrisma(testDatabaseUrl) : null;

async function probe(client: NonNullable<typeof testPrisma>): Promise<boolean> {
  try {
    await client.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

const available = testPrisma ? await probe(testPrisma) : false;
if (testPrisma && !available) {
  await testPrisma.$disconnect();
}

/**
 * Seeded shape: 1000 cards x 2 reviews = 2000 review_rating events, the smallest size the probe
 * accepted (MIN_REVIEWS_FOR_FIT is 2000).
 */
const SEED_CARD_COUNT = 1000;
const SEED_REVIEWS_PER_CARD = 2;
/**
 * Ratings rotate across all four grades so the optimizer sees each one. The product emits only
 * again, good and easy; `hard` is included in this test's seed ONLY, because the probe accepted all
 * four grades. The product's FSRS mapping has no Hard entry, so the fitter skips Hard rows, but
 * they still count toward reviewCountAtFit.
 */
const SEED_RATINGS = ["again", "good", "easy", "hard"] as const;

/**
 * ActivityEvent is range-partitioned monthly on "createdAt" and has no DEFAULT partition. The
 * migrations create `ActivityEvent_2026_12` (2026-12-01 inclusive to 2027-01-01 exclusive) and
 * `ActivityEvent_2027_01` (2027-01-01 inclusive to 2027-02-01 exclusive).
 */
const PARTITION_FLOOR_MS = Date.UTC(2026, 11, 1);
/**
 * Seed window: 2026-12-01T00:00:00Z through 2027-01-30T23:59:59Z, entirely inside the two existing
 * partitions above. Every seeded createdAt is asserted inside this window before insert.
 */
const SEED_WINDOW_START_MS = PARTITION_FLOOR_MS;
const SEED_WINDOW_END_MS = Date.UTC(2027, 0, 30, 23, 59, 59);
/** Fixed clock for the fit. The fit never reads the wall clock. */
const FIT_NOW = new Date("2027-01-31T00:00:00.000Z");
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;

/**
 * Review offsets in days from the window start, for the card's two reviews. The first review is
 * spread across the first 28 days by a multiplier coprime with 28, and the gap to the second
 * review rotates with the card index (1 to 17 days). The last offset is at most 27 + 17 = 44 days,
 * so every createdAt stays inside the 60-day seed window.
 */
function cardOffsetsDays(card: number): number[] {
  const first = (card * 13) % 28;
  const gap = 1 + (card % 17);
  return [first, first + gap];
}

describe.skipIf(!available)("Epic 45 SRS params persistence round trip (real DB)", () => {
  const db = testPrisma as NonNullable<typeof testPrisma>;
  const runId = randomUUID();
  const userId = `srs-params-${runId}`;
  const fitUserId = `srs-fit-${runId}`;
  const userIds = [userId, fitUserId];

  /** Adds one User row per generated id: UserSrsParams has a foreign key to User. */
  beforeAll(async () => {
    for (const id of userIds) {
      await db.user.create({
        data: {
          id,
          email: `${id}@persistence.test.invalid`,
          passwordHash: "test-only-not-a-credential",
        },
      });
    }
  });

  afterAll(async () => {
    for (const id of userIds) {
      await db.userSrsParams.deleteMany({ where: { userId: id } });
      await db.activityEvent.deleteMany({ where: { userId: id } });
      await db.srsCardState.deleteMany({ where: { userId: id } });
    }
    await db.user.deleteMany({ where: { id: { in: userIds } } });
    await db.$disconnect();
  });

  describe("AC3: retention round trip", () => {
    const repository = new UserSrsParamsRepository(db);

    it("returns DEFAULT_PARAMS and creates no row when none exists", async () => {
      const params = await repository.findParams(userId);

      expect(params.requestRetention).toBe(DEFAULT_PARAMS.requestRetention);
      expect(params.weights).toEqual([...DEFAULT_PARAMS.weights]);
      const count = await db.userSrsParams.count({ where: { userId } });
      expect(count).toBe(0);
    });

    it("persists a valid retention with source 'default' and reads it back", async () => {
      await repository.saveRetention(userId, 0.88);

      const params = await repository.findParams(userId);
      expect(params.requestRetention).toBe(0.88);

      const row = await db.userSrsParams.findUniqueOrThrow({ where: { userId } });
      expect(row.requestRetention).toBe(0.88);
      expect(row.source).toBe("default");
    });

    it("rejects retention 0.5 and leaves the stored row unchanged", async () => {
      const before = await db.userSrsParams.findUniqueOrThrow({ where: { userId } });

      await expect(repository.saveRetention(userId, 0.5)).rejects.toThrow();

      const after = await db.userSrsParams.findUniqueOrThrow({ where: { userId } });
      expect(after.requestRetention).toBe(before.requestRetention);
      expect(after.source).toBe(before.source);
      expect(after.updatedAt.getTime()).toBe(before.updatedAt.getTime());
    });
  });

  describe("AC5: fit round trip", () => {
    it("seeds valid review_rating events, fits at a fixed now, and persists source fitted", async () => {
      // Seed SEED_CARD_COUNT cards x SEED_REVIEWS_PER_CARD reviews = 2000 events, the accepted floor.
      // Every createdAt sits inside [SEED_WINDOW_START_MS, SEED_WINDOW_END_MS] (UTC, 2026-12-01 to
      // 2027-01-30T23:59:59Z), which lies in the existing December 2026 and January 2027
      // ActivityEvent partitions. Each createdAt is asserted inside that window before insert.
      const rows: { type: string; userId: string; payload: object; createdAt: Date }[] = [];
      for (let card = 0; card < SEED_CARD_COUNT; card += 1) {
        const offsetsDays = cardOffsetsDays(card);
        const hourMs = ((card * 7) % 24) * HOUR_MS;
        for (let review = 0; review < SEED_REVIEWS_PER_CARD; review += 1) {
          const rating = SEED_RATINGS[(card + review) % SEED_RATINGS.length];
          const payload = {
            itemType: "radical",
            itemId: `fit-${runId}-${card}`,
            rating,
          };
          // Guard: the seed must match the schema the activity write path enforces.
          const parsed = parseActivityEvent({ type: REVIEW_RATING_EVENT, payload });
          expect(parsed.success).toBe(true);
          const createdAt = new Date(SEED_WINDOW_START_MS + offsetsDays[review] * DAY_MS + hourMs);
          expect(createdAt.getTime()).toBeGreaterThanOrEqual(SEED_WINDOW_START_MS);
          expect(createdAt.getTime()).toBeLessThanOrEqual(SEED_WINDOW_END_MS);
          rows.push({ type: REVIEW_RATING_EVENT, userId: fitUserId, payload, createdAt });
        }
      }
      expect(rows.length).toBe(2000);
      expect(rows.length).toBeGreaterThanOrEqual(MIN_REVIEWS_FOR_FIT);
      await db.activityEvent.createMany({ data: rows });

      // Reader over the test client: real rows, no stub.
      const reader = {
        countEventsSince: (uid: string, type: string, since: Date) =>
          db.activityEvent.count({ where: { userId: uid, type, createdAt: { gte: since } } }),
        listEventsSince: (uid: string, type: string, since: Date) =>
          db.activityEvent.findMany({
            where: { userId: uid, type, createdAt: { gte: since } },
            orderBy: { createdAt: "asc" },
            select: { createdAt: true, payload: true },
          }),
      };
      const service = new SrsFittingService(new UserSrsParamsRepository(db), reader);

      const outcome = await service.fitUserIfDue(fitUserId, FIT_NOW);

      expect(outcome.status).toBe("fitted");
      const row = await db.userSrsParams.findUniqueOrThrow({ where: { userId: fitUserId } });
      expect(row.source).toBe("fitted");
      expect(Array.isArray(row.weights)).toBe(true);
      const weights = row.weights as unknown[];
      expect(weights).toHaveLength(21);
      for (const weight of weights) {
        expect(typeof weight).toBe("number");
        expect(Number.isFinite(weight)).toBe(true);
      }
      expect(row.fittedAt).not.toBeNull();
      expect(row.reviewCountAtFit).toBe(rows.length);
    });
  });
});
