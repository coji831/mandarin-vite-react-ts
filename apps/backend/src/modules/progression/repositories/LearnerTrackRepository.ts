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
import type {
  GoalHorizon,
  GoalObjective,
  GoalSyllabusPreference,
  HandwritingTolerance,
} from "@mandarin/shared-types";
import type { LearnerTrackHistory, Prisma } from "@prisma/client";

export interface TrackChangeResult {
  changed: boolean;
  track: string;
  previousTrack: string | null;
}

/**
 * Goal-router payload written atomically with the track (Epic 30 / Story 30-3).
 * Never carries `track` — the track is validated and passed separately.
 */
export interface GoalProfile {
  weeklyStudyHours: number;
  syllabusPreference: GoalSyllabusPreference | null;
  goalObjective: GoalObjective;
  goalHorizon: GoalHorizon;
  handwritingTolerance: HandwritingTolerance;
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
   * A same-value set is a no-op and writes no history row. When a goal profile
   * is supplied it joins the same transaction: the goal fields are upserted
   * even on a same-track re-run, but a history row is appended only on a real
   * track change. Only the explicit profile fields are written — never `track`,
   * `toneGatePassed` or any other column.
   */
  async setTrack(
    userId: string,
    track: string,
    source: string,
    goalProfile?: GoalProfile,
    client?: Prisma.TransactionClient,
  ): Promise<TrackChangeResult> {
    if (client) return writeTrack(client, userId, track, source, goalProfile);
    return prisma.$transaction((tx) => writeTrack(tx, userId, track, source, goalProfile));
  }
}

/**
 * The track write itself. Runs inside the caller's transaction: either the one opened by
 * `setTrack`, or a caller-owned client (Epic 41 bridge confirm) so the track, its history row and
 * the bridge rows commit together. Module-level so the repository's public surface stays
 * `setTrack` as the only write path.
 */
async function writeTrack(
  tx: Prisma.TransactionClient,
  userId: string,
  track: string,
  source: string,
  goalProfile?: GoalProfile,
): Promise<TrackChangeResult> {
  const gate = await tx.phaseGate.findUnique({
    where: { userId },
    select: { track: true },
  });
  const previousTrack = gate?.track ?? null;
  const goalFields = goalProfile
    ? {
        weeklyStudyHours: goalProfile.weeklyStudyHours,
        syllabusPreference: goalProfile.syllabusPreference,
        goalObjective: goalProfile.goalObjective,
        goalHorizon: goalProfile.goalHorizon,
        handwritingTolerance: goalProfile.handwritingTolerance,
      }
    : {};

  if (previousTrack === track) {
    if (goalProfile) {
      await tx.phaseGate.upsert({
        where: { userId },
        update: goalFields,
        create: { userId, track, ...goalFields },
      });
    }
    return { changed: false, track, previousTrack };
  }

  await tx.phaseGate.upsert({
    where: { userId },
    update: { track, ...goalFields },
    create: { userId, track, ...goalFields },
  });
  await tx.learnerTrackHistory.create({
    data: { userId, track, previousTrack, source },
  });

  return { changed: true, track, previousTrack };
}
