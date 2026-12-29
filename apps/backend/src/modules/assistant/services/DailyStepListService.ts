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
import {
  EMPTY_DAILY_STEP_LIST,
  RUN_REVIEW_CAP,
  buildDailyStepList,
} from "../types/daily-step-list.js";
import { SKILL_DIMENSIONS } from "@mandarin/shared-constants";
import type { AIUsageContext } from "../../ai/index.js";
import type { StudyActivityReader } from "../../progress/index.js";

export interface DailyStepListServiceDeps {
  reviews: Pick<ReviewRepository, "findByUserAndTypes">;
  wordPool: Pick<DailyPlanWordPoolRepository, "findHsk12WordIds" | "findHsk1WordIds">;
  studiedSet: Pick<StudiedSetLoader, "load">;
  /** The study-activity reader: `daysSinceLastActivity` reads it (Epic 53 / Story 53-1). */
  studyActivity: Pick<StudyActivityReader, "latest">;
}

const DAY_MS = 86_400_000;

export class DailyStepListService {
  constructor(private readonly deps: DailyStepListServiceDeps) {}

  /** The daily step list for the caller. A guest gets the empty list with no read. */
  async getStepList(actor: AIUsageContext): Promise<DailyStepList> {
    if (typeof actor.userId !== "string" || actor.userId === "") {
      return EMPTY_DAILY_STEP_LIST;
    }

    const userId = actor.userId;
    const [studiedKeys, rows, hsk12WordIds, hsk1WordIds] = await Promise.all([
      this.deps.studiedSet.load({ userId }),
      this.deps.reviews.findByUserAndTypes(userId, ["word"]),
      this.deps.wordPool.findHsk12WordIds(),
      this.deps.wordPool.findHsk1WordIds(),
    ]);
    const studiedWordIds = wordIdsFromStudiedKeys(studiedKeys);
    // The run reviews words on their recognition schedule, so the card counts exactly those rows.
    const pool = new Set(hsk12WordIds);
    const schedule = rows.filter(
      (row) => row.skillDimension === SKILL_DIMENSIONS.DIGITAL_RECOGNITION && pool.has(row.itemId),
    );
    const scheduledIds = new Set(schedule.map((row) => row.itemId));
    const isNew = (wordId: string) => !scheduledIds.has(wordId) && !studiedWordIds.has(wordId);

    const now = Date.now();
    const dueAt = schedule.map((row) =>
      row.nextReview ? new Date(row.nextReview).getTime() : now,
    );
    const lastStudy = await this.deps.studyActivity.latest(userId);

    const tasks = scheduleDailyPlanTasks({
      reviewDueCount: Math.min(dueAt.filter((at) => at <= now).length, RUN_REVIEW_CAP),
      unstudiedWordCount: hsk12WordIds.filter(isNew).length,
      // The daily plan holds new words back until something is studied; the run is where a new account starts, so
      // it offers them from the first day.
      hasStudiedVocabulary: true,
    });
    return {
      ...buildDailyStepList(tasks),
      newWordsLeft: hsk1WordIds.filter(isNew).length,
      dueTomorrow: dueAt.filter((at) => at > now && at <= now + DAY_MS).length,
      daysSinceLastActivity:
        lastStudy === null ? null : Math.floor((now - lastStudy.getTime()) / DAY_MS),
    };
  }
}

export function createDailyStepListService(deps: DailyStepListServiceDeps): DailyStepListService {
  return new DailyStepListService(deps);
}
