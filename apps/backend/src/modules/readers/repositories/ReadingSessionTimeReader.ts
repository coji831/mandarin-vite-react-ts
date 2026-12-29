/**
 * @file apps/backend/src/modules/readers/repositories/ReadingSessionTimeReader.ts
 * @description Read-only times of one learner's reading sessions for the study-activity reader (Epic 53 / Story 53-1).
 *   A session contributes its `lastAccessedAt` and its `completedAt`; a session keeps only its latest access per
 *   passage, so an earlier day of the same passage counts only through its ActivityEvents.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";

export class ReadingSessionTimeReader {
  /** The reading times in `[from, to)`, oldest first. */
  async sessionTimesBetween(userId: string, from: Date, to: Date): Promise<Date[]> {
    const rows = await prisma.readingSession.findMany({
      where: {
        userId,
        OR: [{ lastAccessedAt: { gte: from, lt: to } }, { completedAt: { gte: from, lt: to } }],
      },
      select: { lastAccessedAt: true, completedAt: true },
    });
    const times: Date[] = [];
    for (const row of rows) {
      if (row.lastAccessedAt >= from && row.lastAccessedAt < to) times.push(row.lastAccessedAt);
      if (row.completedAt && row.completedAt >= from && row.completedAt < to) {
        times.push(row.completedAt);
      }
    }
    return times.sort((a, b) => a.getTime() - b.getTime());
  }

  /** The latest reading time of one learner, or null when there is none. */
  async latestSessionTime(userId: string): Promise<Date | null> {
    const rows = await prisma.readingSession.findMany({
      where: { userId },
      select: { lastAccessedAt: true, completedAt: true },
    });
    let latest: Date | null = null;
    for (const row of rows) {
      for (const at of [row.lastAccessedAt, row.completedAt]) {
        if (at && (latest === null || at > latest)) latest = at;
      }
    }
    return latest;
  }
}
