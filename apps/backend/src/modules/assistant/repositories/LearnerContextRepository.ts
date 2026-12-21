/**
 * @file apps/backend/src/modules/assistant/repositories/LearnerContextRepository.ts
 * @description Sources for the learner-context snapshot (Epic 43 / Story 43-04). The study rows are read through the
 *   injected `LearnerSrsRowReader` (the study module's reviewed SRS read, so no `srsCardState` query lives here);
 *   the signal counts come from the injected `LearnerActivityCounter` (`ActivityService`, the activity module's
 *   read), so no `activityEvent` query lives here either. The phase scope has no persisted
 *   learner-to-phase mapping in the closed contracts yet, so the scope source returns an empty `PhaseScope`
 *   (unranked), as `ExplainService` does today.
 */

import { ACTIVITY_EVENT_TYPES, type ActivityEventType } from "@mandarin/shared-types";
import type { PhaseScope } from "../../retrieval/index.js";
import type {
  LearnerActivityCounter,
  LearnerScopeSource,
  LearnerSignalSource,
  LearnerSrsRowReader,
  LearnerStudyRow,
  LearnerStudyRowSource,
} from "../types/learner-context.js";

export class LearnerContextRepository
  implements LearnerStudyRowSource, LearnerScopeSource, LearnerSignalSource
{
  constructor(
    private readonly srsRows: LearnerSrsRowReader,
    private readonly activity: LearnerActivityCounter,
  ) {}

  async listStudyRows(userId: string): Promise<readonly LearnerStudyRow[]> {
    try {
      return await this.srsRows.findLearnerSrsRows(userId);
    } catch (error) {
      throw new Error("Failed to load learner study rows", { cause: error });
    }
  }

  async getScope(_userId: string): Promise<PhaseScope> {
    return {};
  }

  async countEventsByType(userId: string): Promise<Partial<Record<ActivityEventType, number>>> {
    try {
      const groups = await this.activity.countEventsByType(userId, ACTIVITY_EVENT_TYPES);
      const counts: Partial<Record<ActivityEventType, number>> = {};
      for (const group of groups) {
        const type = ACTIVITY_EVENT_TYPES.find((known) => known === group.type);
        if (type !== undefined) {
          counts[type] = group.count;
        }
      }
      return counts;
    } catch (error) {
      throw new Error("Failed to count learner activity events", { cause: error });
    }
  }
}
