/**
 * @file apps/backend/src/modules/speaking-guardrail/services/LearningActivityReader.ts
 * @description Answers "did the learner do SRS or reading work in this window"
 * through the review and readers module barrels (Epic 37 / Story 37-3). Never
 * touches Prisma; the two repositories own ReviewLog and ReadingSession.
 */
import type { ReadersRepository } from "../../readers/index.js";
import type { ReviewRepository } from "../../review/index.js";
import type { LearningActivityReader } from "../types/index.js";

export class SrsReadingActivityReader implements LearningActivityReader {
  constructor(
    private readonly reviews: Pick<ReviewRepository, "countReviewLogsBetween">,
    private readonly readers: Pick<ReadersRepository, "countSessionsBetween">,
  ) {}

  async hasActivityBetween(userId: string, from: Date, to: Date): Promise<boolean> {
    const [reviewCount, readingCount] = await Promise.all([
      this.reviews.countReviewLogsBetween(userId, from, to),
      this.readers.countSessionsBetween(userId, from, to),
    ]);
    return reviewCount > 0 || readingCount > 0;
  }
}
