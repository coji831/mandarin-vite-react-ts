/**
 * @file apps/backend/tests/integration/review-rating-rollback.test.ts
 * @description Real-Postgres rollback test for the Epic 45 same-transaction write (commit 6ab8d4d9).
 *   `ReviewService.recordRating` upserts the SrsCardState row and writes the `review_rating`
 *   ActivityEvent inside one transaction. This test forces the activity write to fail after the
 *   upsert and asserts that neither the SrsCardState change nor an ActivityEvent row persists.
 *
 *   Skipped unless DATABASE_URL is set AND the database answers a probe. Point it only at a
 *   scratch database: it writes and then deletes rows for one generated user id. Never run it
 *   against the shared development database.
 */
import { randomUUID } from "node:crypto";
import { describe, it, expect, afterAll } from "vitest";
import { prisma } from "../../src/shared/infrastructure/database/client.js";
import { ReviewService } from "../../src/modules/review/services/ReviewService.js";
import { ReviewRepository } from "../../src/modules/review/repositories/ReviewRepository.js";
import { ActivityService } from "../../src/modules/activity/services/ActivityService.js";
import { ActivityEventRepository } from "../../src/modules/activity/repositories/ActivityEventRepository.js";
import { checkDatabase, disconnectDatabase } from "./helpers/db.js";

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
const db = hasDatabaseUrl ? await checkDatabase() : { available: false };

describe.skipIf(!hasDatabaseUrl || !db.available)(
  "review_rating same-transaction rollback (Epic 45, real DB)",
  () => {
    const userId = `rollback-${randomUUID()}`;
    const itemId = `rad_${randomUUID().slice(0, 8)}`;

    afterAll(async () => {
      await prisma.srsCardState.deleteMany({ where: { userId } });
      await prisma.activityEvent.deleteMany({ where: { userId } });
      await disconnectDatabase();
    });

    it("rolls back the SrsCardState upsert and writes no ActivityEvent when the activity write fails", async () => {
      const reviewRepository = new ReviewRepository();
      const realActivity = new ActivityService(new ActivityEventRepository());
      const healthyService = new ReviewService(reviewRepository, realActivity);

      // Baseline: one successful rating creates the row and one review_rating event.
      await healthyService.recordRating(userId, {
        itemType: "radical",
        itemId,
        rating: "good",
      });

      const before = await prisma.srsCardState.findFirstOrThrow({
        where: { userId, itemType: "radical", itemId },
      });
      const eventsBefore = await prisma.activityEvent.count({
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
      const after = await prisma.srsCardState.findFirstOrThrow({
        where: { userId, itemType: "radical", itemId },
      });
      expect(after.studyCount).toBe(before.studyCount);
      expect(after.correctCount).toBe(before.correctCount);
      expect(after.nextReview.getTime()).toBe(before.nextReview.getTime());
      expect(after.intervalDays).toBe(before.intervalDays);
      expect(after.lapses).toBe(before.lapses);
      expect(after.lastReviewed?.getTime()).toBe(before.lastReviewed?.getTime());

      // No ActivityEvent row for the failed attempt.
      const eventsAfter = await prisma.activityEvent.count({
        where: { userId, type: "review_rating" },
      });
      expect(eventsAfter).toBe(eventsBefore);
    });
  },
);
