/**
 * @file apps/backend/src/modules/progression/repositories/LearnerTrackRepository.ts
 * @description Prisma data access for the learner's track and its history
 * (Epic 27 / Story 27-3).
 *
 * `setTrack` is the ONLY write path, and it is insert-only for history: the
 * gate's `track` column is updated in the same transaction as the appended
 * `LearnerTrackHistory` row, so a switch never has a hole where the column moved
 * but the record did not. Nothing else in the app writes either.
 */
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { LearnerTrackHistory } from "@prisma/client";

export interface TrackChangeResult {
  changed: boolean;
  track: string;
  previousTrack: string | null;
}

export class LearnerTrackRepository {
  /** The learner's track, or `null` when they have not chosen (no gate row = null). */
  async findTrack(userId: string): Promise<string | null> {
    const gate = await prisma.phaseGate.findUnique({
      where: { userId },
      select: { track: true },
    });

    return gate?.track ?? null;
  }

  /** The append-only history, oldest first. */
  async listHistory(userId: string): Promise<LearnerTrackHistory[]> {
    return prisma.learnerTrackHistory.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
  }

  /**
   * Set the learner's track and append one history row, atomically.
   * A same-value set is a no-op and writes no history row.
   */
  async setTrack(userId: string, track: string, source: string): Promise<TrackChangeResult> {
    return prisma.$transaction(async (tx) => {
      const gate = await tx.phaseGate.findUnique({
        where: { userId },
        select: { track: true },
      });
      const previousTrack = gate?.track ?? null;

      if (previousTrack === track) {
        return { changed: false, track, previousTrack };
      }

      await tx.phaseGate.upsert({
        where: { userId },
        update: { track },
        create: { userId, track },
      });
      await tx.learnerTrackHistory.create({
        data: { userId, track, previousTrack, source },
      });

      return { changed: true, track, previousTrack };
    });
  }
}
