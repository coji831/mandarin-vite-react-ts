/**
 * @file apps/backend/src/modules/activity/services/ActivityStudyReads.ts
 * @description Read-only access to one learner's ActivityEvent times for the study-activity reader (Epic 53 / Story
 *   53-1). A thin wrapper over the repository, which owns every ActivityEvent query. Writes still go only through
 *   `ActivityService.record`.
 */
import { ActivityEventRepository } from "../repositories/ActivityEventRepository.js";

export class ActivityStudyReads {
  constructor(
    private readonly repository: Pick<
      ActivityEventRepository,
      "studyTimesBetween" | "latestStudyTime"
    > = new ActivityEventRepository(),
  ) {}

  /** The creation times of one learner's study events in `[from, to)`, oldest first. */
  studyTimesBetween(
    userId: string,
    types: readonly string[],
    from: Date,
    to: Date,
  ): Promise<Date[]> {
    return this.repository.studyTimesBetween(userId, types, from, to);
  }

  /** The latest creation time of one learner's study events, or null. */
  latestStudyTime(userId: string, types: readonly string[]): Promise<Date | null> {
    return this.repository.latestStudyTime(userId, types);
  }
}
