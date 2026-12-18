/**
 * @file apps/backend/src/modules/study/services/StudyQueueService.ts
 * @description Study queue application service (Epic 35 / Story 35-5).
 *
 * Resolves the registered caller's PhaseGate profile (`track`, `phase1Passed`)
 * through the repository and hands it to the closed-track composer. Guests
 * (`identity === null`) short-circuit straight to the composer's guest branch
 * so no per-user query runs for a guest request.
 */
import type { StudyQueueRepository } from "../repositories/StudyQueueRepository.js";
import type { StudyQueueComposer } from "./StudyQueueComposer.js";
import type { StudyQueueIdentity, StudyQueueResponse } from "../types/index.js";

export class StudyQueueService {
  constructor(
    private readonly repository: StudyQueueRepository,
    private readonly composer: StudyQueueComposer,
  ) {}

  async getQueue(identity: StudyQueueIdentity | null, limit: number): Promise<StudyQueueResponse> {
    if (identity === null) {
      return this.composer.compose({
        identity: null,
        track: null,
        phase1Passed: false,
        limit,
      });
    }

    const profile = await this.repository.findLearnerProfile(identity);
    return this.composer.compose({
      identity,
      track: profile.track,
      phase1Passed: profile.phase1Passed,
      limit,
    });
  }
}
