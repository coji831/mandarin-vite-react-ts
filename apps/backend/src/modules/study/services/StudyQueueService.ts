/**
 * @file apps/backend/src/modules/study/services/StudyQueueService.ts
 * @description Study queue application service (Epic 35 / Story 35-5).
 *
 * Resolves the registered caller's PhaseGate profile (`track`, `phase1Passed`)
 * through the repository and hands it to the closed-track composer. Guests
 * (`identity === null`) short-circuit straight to the composer's guest branch
 * so no per-user query runs for a guest request.
 *
 * Epic 40 / Story 40-5: the caller's pivot flag (`isPivotReached`, the pivot status
 * read) is passed to the composer as `pivoted`, so the post-pivot band profile is live.
 * A guest is never pivoted and the pivot is not read for one.
 */
import type { StudyQueueRepository } from "../repositories/StudyQueueRepository.js";
import type { StudyQueueComposer } from "./StudyQueueComposer.js";
import type { StudyQueueIdentity, StudyQueueResponse } from "../types/index.js";

/** The pivot flag source the queue reads (structural; `PivotStatusService` satisfies it). */
export interface StudyQueuePivotSource {
  isPivotReached(userId: string | null | undefined): Promise<boolean>;
}

export class StudyQueueService {
  constructor(
    private readonly repository: StudyQueueRepository,
    private readonly composer: StudyQueueComposer,
    private readonly pivotStatus: StudyQueuePivotSource,
  ) {}

  async getQueue(identity: StudyQueueIdentity | null, limit: number): Promise<StudyQueueResponse> {
    if (identity === null) {
      return this.composer.compose({
        identity: null,
        track: null,
        phase1Passed: false,
        limit,
        pivoted: false,
      });
    }

    const profile = await this.repository.findLearnerProfile(identity);
    const pivoted = await this.pivotStatus.isPivotReached(identity.userId);
    return this.composer.compose({
      identity,
      track: profile.track,
      phase1Passed: profile.phase1Passed,
      limit,
      pivoted,
    });
  }
}
