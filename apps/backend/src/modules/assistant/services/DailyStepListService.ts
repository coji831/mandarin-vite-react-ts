/**
 * @file apps/backend/src/modules/assistant/services/DailyStepListService.ts
 * @description The daily step list for `GET /v1/assistant/daily-steps` (Epic 51 / Story 51-2). It reads the same counts
 *   as the daily plan (the due count, the unstudied HSK 1-2 pool and the studied set), runs them through the same
 *   pure rule scheduler, and maps the available tasks to steps with fixed time estimates.
 *
 *   A guest gets the empty step list: no studied set and no due rows exist for a guest, and a guest makes no read.
 */

import type { DailyStepList } from "@mandarin/shared-types";
import type { ReviewRepository } from "../../review/index.js";
import type { DailyPlanWordPoolRepository } from "../repositories/DailyPlanWordPoolRepository.js";
import type { StudiedSetLoader } from "./StudiedSetLoader.js";
import { scheduleDailyPlanTasks } from "./DailyPlanRuleScheduler.js";
import { wordIdsFromStudiedKeys } from "../types/guardian.js";
import { EMPTY_DAILY_STEP_LIST, buildDailyStepList } from "../types/daily-step-list.js";
import type { AIUsageContext } from "../../ai/index.js";

export interface DailyStepListServiceDeps {
  reviews: Pick<ReviewRepository, "countDue">;
  wordPool: Pick<DailyPlanWordPoolRepository, "findHsk12WordIds">;
  studiedSet: Pick<StudiedSetLoader, "load">;
}

export class DailyStepListService {
  constructor(private readonly deps: DailyStepListServiceDeps) {}

  /** The daily step list for the caller. A guest gets the empty list with no read. */
  async getStepList(actor: AIUsageContext): Promise<DailyStepList> {
    if (typeof actor.userId !== "string" || actor.userId === "") {
      return EMPTY_DAILY_STEP_LIST;
    }

    const userId = actor.userId;
    const studiedKeys = await this.deps.studiedSet.load({ userId });
    const studiedWordIds = wordIdsFromStudiedKeys(studiedKeys);
    const [reviewDueCount, hsk12WordIds] = await Promise.all([
      this.deps.reviews.countDue(userId, ""),
      this.deps.wordPool.findHsk12WordIds(),
    ]);
    const unstudiedWordCount = hsk12WordIds.filter((wordId) => !studiedWordIds.has(wordId)).length;
    const tasks = scheduleDailyPlanTasks({
      reviewDueCount,
      unstudiedWordCount,
      hasStudiedVocabulary: studiedWordIds.size > 0,
    });
    return buildDailyStepList(tasks);
  }
}

export function createDailyStepListService(deps: DailyStepListServiceDeps): DailyStepListService {
  return new DailyStepListService(deps);
}
