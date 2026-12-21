/**
 * @file apps/backend/tests/integration/review-rating-rollback.test.ts
 * @description Real-Postgres rollback test for the Epic 45 same-transaction write (commit 6ab8d4d9).
 *   `ReviewService.recordRating` upserts the SrsCardState row and writes the `review_rating`
 *   ActivityEvent inside one transaction. This test forces the activity write to fail after the
 *   upsert and asserts that neither the SrsCardState change nor an ActivityEvent row persists.
 *
 *   Database selection: the test reads `TEST_DATABASE_URL` only. It never reads `DATABASE_URL`, and
 *   it builds its own Prisma client from `TEST_DATABASE_URL` and injects that client into the
 *   repository, so no write reaches the app's shared client. Skipped when `TEST_DATABASE_URL` is
 *   unset or the database does not answer a probe. It writes and then deletes rows for one
 *   generated user id only.
 */
import { randomUUID } from "node:crypto";
import prismaPkg from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { describe, it, expect, afterAll } from "vitest";
import { ReviewService } from "../../src/modules/review/services/ReviewService.js";
import { ReviewRepository } from "../../src/modules/review/repositories/ReviewRepository.js";
import { ActivityService } from "../../src/modules/activity/services/ActivityService.js";
import { ActivityEventRepository } from "../../src/modules/activity/repositories/ActivityEventRepository.js";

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

describe.skipIf(!available)("review_rating same-transaction rollback (Epic 45, real DB)", () => {
  const db = testPrisma as NonNullable<typeof testPrisma>;
  const userId = `rollback-${randomUUID()}`;
  const itemId = `rad_${randomUUID().slice(0, 8)}`;

  afterAll(async () => {
    await db.srsCardState.deleteMany({ where: { userId } });
    await db.activityEvent.deleteMany({ where: { userId } });
    await db.$disconnect();
  });

  it("rolls back the SrsCardState upsert and writes no ActivityEvent when the activity write fails", async () => {
    const reviewRepository = new ReviewRepository(db);
    const realActivity = new ActivityService(new ActivityEventRepository());
    const healthyService = new ReviewService(reviewRepository, realActivity);

    // Baseline: one successful rating creates the row and one review_rating event.
    await healthyService.recordRating(userId, {
      itemType: "radical",
      itemId,
      rating: "good",
    });

    const before = await db.srsCardState.findFirstOrThrow({
      where: { userId, itemType: "radical", itemId },
    });
    const eventsBefore = await db.activityEvent.count({
      where: { userId, type: "review_rating" },
    });
    expect(eventsBefore).toBe(1);

    // Forced failure: the activity write throws after the upsert, inside the same transaction.
    const failingActivity = {
      recordWithin: async () => {
        throw new Error("forced review_rating write failure");
      },
    } as unknown as ActivityService;
    const failingService = new ReviewService(reviewRepository, failingActivity);

    await expect(
      failingService.recordRating(userId, {
        itemType: "radical",
        itemId,
        rating: "easy",
      }),
    ).rejects.toThrow("forced review_rating write failure");

    // The upsert rolled back: the row is byte-for-byte the same scheduling state as before.
    const after = await db.srsCardState.findFirstOrThrow({
      where: { userId, itemType: "radical", itemId },
    });
    expect(after.studyCount).toBe(before.studyCount);
    expect(after.correctCount).toBe(before.correctCount);
    expect(after.nextReview.getTime()).toBe(before.nextReview.getTime());
    expect(after.intervalDays).toBe(before.intervalDays);
    expect(after.lapses).toBe(before.lapses);
    expect(after.lastReviewed?.getTime()).toBe(before.lastReviewed?.getTime());

    // No ActivityEvent row for the failed attempt.
    const eventsAfter = await db.activityEvent.count({
      where: { userId, type: "review_rating" },
    });
    expect(eventsAfter).toBe(eventsBefore);
  });
});
