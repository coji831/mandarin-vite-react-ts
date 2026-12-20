/**
 * @file apps/backend/src/modules/progression/services/LearnerTrackService.ts
 * @description The learner's track (Epic 27 / Story 27-3, BM-4).
 *
 * Two tracks over one vocabulary layer. The track is server-side state on the
 * learner record (`PhaseGate.track`), nullable until the learner chooses; every
 * switch is appended to `LearnerTrackHistory`. No route and no composer reads it
 * in this epic — epics 35/38 compose from it and epic 30 writes the first value.
 */
import {
  LEARNING_TRACK_VALUES,
  TRACK_SOURCE_VALUES,
  TRACK_SOURCES,
  isLearningTrack,
} from "@mandarin/shared-constants";
import {
  LearnerTrackRepository,
  type GoalProfile,
  type TrackChangeResult,
} from "../repositories/LearnerTrackRepository.js";
import type { LearnerTrackHistory, Prisma } from "@prisma/client";

export class LearnerTrackService {
  constructor(private readonly repository: LearnerTrackRepository = new LearnerTrackRepository()) {}

  /** `null` means "not chosen" — never a default track. */
  async getTrack(userId: string): Promise<string | null> {
    return this.repository.findTrack(userId);
  }

  async getHistory(userId: string): Promise<LearnerTrackHistory[]> {
    return this.repository.listHistory(userId);
  }

  /**
   * Switch the learner's track. Validates the closed set and the source before
   * any write; a same-value set returns `changed: false` and appends nothing.
   *
   * An optional goal profile (Epic 30) joins the same transaction as the track
   * and history write; it is accepted only when the source is `goal_router`.
   */
  async setTrack(
    userId: string,
    track: string,
    source: string = TRACK_SOURCES.MANUAL,
    goalProfile?: GoalProfile,
    client?: Prisma.TransactionClient,
  ): Promise<TrackChangeResult> {
    if (!isLearningTrack(track)) {
      throw new Error(`track must be one of '${LEARNING_TRACK_VALUES.join("', '")}'`);
    }
    if (!TRACK_SOURCE_VALUES.includes(source)) {
      throw new Error(`source must be one of '${TRACK_SOURCE_VALUES.join("', '")}'`);
    }
    if (goalProfile !== undefined && source !== TRACK_SOURCES.GOAL_ROUTER) {
      throw new Error("goalProfile requires source 'goal_router'");
    }

    if (client !== undefined) {
      return this.repository.setTrack(userId, track, source, goalProfile, client);
    }
    if (goalProfile !== undefined) {
      return this.repository.setTrack(userId, track, source, goalProfile);
    }
    return this.repository.setTrack(userId, track, source);
  }
}
