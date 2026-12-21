/**
 * @file apps/backend/src/modules/assistant/services/DailyPlanService.ts
 * @description Daily plan for `GET /v1/assistant/daily-plan` (Epic 44 / Story 44-04). The tasks come from the rule
 *   scheduler at request time. A thin one-line summary of those counts comes from the production gateway, is
 *   Guardian-checked, and is cached per (user, UTC day) through `CacheService`.
 *
 *   Order of work for a registered learner:
 *     1. Rule plan: the studied set (`StudiedSetLoader`), the due count (`ReviewRepository.countDue`) and the HSK 1-2
 *        pool (the unstudied count). These are the only reads; the scheduler itself is pure.
 *     2. Empty plan (nothing available): returned with `summaryText: null`, with no cache read and no model call.
 *     3. Cache: a stored summary for `contentPlan:<userId>:<utcDay>` is returned with no model call and no charge. A
 *        failure marker for the same day (`contentPlan:<userId>:<utcDay>:failed`) returns `summaryText: null` with no
 *        model call, no quota check and no charge.
 *     4. Summary: quota pre-check (`IAIQuota.state`), one gateway call (task `daily_plan_summary`), the Guardian
 *        check, then `IAIQuota.consume` only after a usable text. Any failure returns `summaryText: null` and writes
 *        the failure marker, which lives until the UTC day ends.
 *
 *   A guest gets the rule-only plan: no studied set and no due rows exist, so the plan is the empty plan. A guest
 *   makes no read, no gateway call, no quota call and no cache write. The summary never throws; a summary failure is
 *   a `null` summary, not an error.
 */

import type {
  AIQuotaState,
  ContentDailyPlanSummary,
  ContentDailyPlanTask,
  ContentNudge,
  IAIQuota,
} from "@mandarin/shared-types";
import { createLogger } from "../../../shared/utils/logger.js";
import { currentRequestId } from "../../../shared/observability/request-context.js";
import type { CacheService } from "../../../shared/infrastructure/cache/CacheService.js";
import { resolvePrompt, type AIUsageContext, type IAIGateway } from "../../ai/index.js";
import type { DailyPlanSummaryPromptOutput } from "../../../prompts/index.js";
import type { ReviewRepository } from "../../review/index.js";
import type { DailyPlanWordPoolRepository } from "../repositories/DailyPlanWordPoolRepository.js";
import type { StudiedSetLoader } from "./StudiedSetLoader.js";
import { hasQuotaHeadroom } from "./ExplainService.js";
import {
  dailyPlanTaskCount,
  isEmptyDailyPlan,
  scheduleDailyPlanTasks,
} from "./DailyPlanRuleScheduler.js";
import {
  DAILY_PLAN_SUMMARY_FEATURE,
  checkDailyPlanSummaryText,
  secondsUntilNextUtcMidnight,
  utcDayOf,
} from "../types/daily-plan.js";
import { wordIdsFromStudiedKeys } from "../types/guardian.js";
import {
  buildNudge,
  createReviewDueNudgeRule,
  localHourIn,
  type LearnerTimeZoneSource,
  type NudgeOptInSource,
  type NudgeRule,
} from "../types/nudge.js";
import { FailClosedNudgeOptInSource, NoLearnerTimeZoneSource } from "./nudge-sources.js";

const logger = createLogger("DailyPlanService");

/** The cache key of one learner's summary on one UTC day. */
export function dailyPlanCacheKey(userId: string, utcDay: string): string {
  return `contentPlan:${userId}:${utcDay}`;
}

/**
 * The cache key of the failure marker for one learner's summary on one UTC day. It sits beside the success key, not on
 * it, so a marker can never be read back as summary text.
 */
export function dailyPlanFailureCacheKey(userId: string, utcDay: string): string {
  return `${dailyPlanCacheKey(userId, utcDay)}:failed`;
}

/** The value stored under the failure marker. Only its presence is read. */
const DAILY_PLAN_FAILURE_MARKER = "failed";

export interface DailyPlanServiceDeps {
  reviews: Pick<ReviewRepository, "countDue">;
  wordPool: Pick<DailyPlanWordPoolRepository, "findHsk12WordIds">;
  studiedSet: Pick<StudiedSetLoader, "load">;
  cache: Pick<CacheService, "get" | "set">;
  gateway: IAIGateway;
  quota: IAIQuota;
  /** The instant the plan is built for. Injected so tests pin the UTC day. */
  clock?: () => Date;
  /** The nudge rule (Story 44-05). Defaults to `nudge.review_due.v1`. */
  nudgeRule?: NudgeRule;
  /** The opt-in source. The module injects the store-backed one; the fallback is fail-closed (not opted in). */
  optIn?: NudgeOptInSource;
  /** The learner timezone source. The module injects the store-backed one; the fallback has no timezone, which suppresses the nudge. */
  timeZone?: LearnerTimeZoneSource;
}

export class DailyPlanService {
  private readonly clock: () => Date;
  private readonly nudgeRule: NudgeRule;
  private readonly optIn: NudgeOptInSource;
  private readonly timeZone: LearnerTimeZoneSource;

  constructor(private readonly deps: DailyPlanServiceDeps) {
    this.clock = deps.clock ?? (() => new Date());
    this.nudgeRule = deps.nudgeRule ?? createReviewDueNudgeRule();
    this.optIn = deps.optIn ?? new FailClosedNudgeOptInSource();
    this.timeZone = deps.timeZone ?? new NoLearnerTimeZoneSource();
  }

  /** The daily plan for the caller. A guest gets the rule-only plan; a registered learner gets the cached summary. */
  async getPlan(actor: AIUsageContext): Promise<ContentDailyPlanSummary> {
    const now = this.clock();
    const utcDay = utcDayOf(now);

    if (typeof actor.userId !== "string" || actor.userId === "") {
      return {
        utcDay,
        tasks: scheduleDailyPlanTasks({
          reviewDueCount: 0,
          unstudiedWordCount: 0,
          hasStudiedVocabulary: false,
        }),
        summaryText: null,
        nudge: null,
      };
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

    const nudge = await this.resolveNudge(userId, reviewDueCount, studiedWordIds.size > 0, now);

    if (isEmptyDailyPlan(tasks)) {
      return { utcDay, tasks, summaryText: null, nudge };
    }

    const cacheKey = dailyPlanCacheKey(userId, utcDay);
    const cached = await this.deps.cache.get(cacheKey);
    if (cached !== null) {
      return { utcDay, tasks, summaryText: cached, nudge };
    }

    const failureKey = dailyPlanFailureCacheKey(userId, utcDay);
    const failed = await this.deps.cache.get(failureKey);
    if (failed !== null) {
      return { utcDay, tasks, summaryText: null, nudge };
    }

    const ttl = secondsUntilNextUtcMidnight(now);
    const summaryText = await this.summarize(userId, tasks);
    if (summaryText !== null) {
      await this.deps.cache.set(cacheKey, summaryText, ttl);
    } else {
      await this.deps.cache.set(failureKey, DAILY_PLAN_FAILURE_MARKER, ttl);
    }
    return { utcDay, tasks, summaryText, nudge };
  }

  /**
   * The practice nudge for a registered learner (Story 44-05), or null. It is null for a cold start (no studied
   * vocabulary) and whenever the rule does not match. The opt-in and timezone reads fail closed: a read that throws
   * returns null, and the summary path is never affected.
   */
  private async resolveNudge(
    userId: string,
    reviewDueCount: number,
    hasStudiedVocabulary: boolean,
    now: Date,
  ): Promise<ContentNudge | null> {
    if (!hasStudiedVocabulary) {
      return null;
    }
    try {
      const optedIn = await this.optIn.isOptedIn(userId);
      if (!optedIn) {
        return null;
      }
      const timeZone = await this.timeZone.timeZoneOf(userId);
      const localHour = localHourIn(now, timeZone);
      if (!this.nudgeRule.matches({ reviewDueCount, optedIn, localHour })) {
        return null;
      }
      return buildNudge(this.nudgeRule, userId, reviewDueCount);
    } catch (error) {
      logger.warn("Failed to resolve practice nudge", error);
      return null;
    }
  }

  /**
   * The Guardian-checked summary, or null. Never throws: a quota refusal, a gateway failure, a rejected text or a
   * refused consume each return null, and only a usable text is charged.
   */
  private async summarize(
    userId: string,
    tasks: readonly ContentDailyPlanTask[],
  ): Promise<string | null> {
    try {
      const quotaScope = { feature: DAILY_PLAN_SUMMARY_FEATURE, userId, guestKey: null };
      const headroom: AIQuotaState = await this.deps.quota.state(quotaScope);
      if (!hasQuotaHeadroom(headroom)) {
        return null;
      }

      const reviewDueCount = dailyPlanTaskCount(tasks, "review_due");
      const newWordsCount = dailyPlanTaskCount(tasks, "new_words");
      const madeForYouAvailable =
        tasks.find((task) => task.kind === "made_for_you")?.available ?? false;
      const prompt = resolvePrompt("daily_plan_summary", {
        reviewDueCount,
        newWordsCount,
        madeForYouAvailable,
      });
      const result = await this.deps.gateway.generate<DailyPlanSummaryPromptOutput>({
        task: "daily_plan_summary",
        prompt,
        context: {
          surface: DAILY_PLAN_SUMMARY_FEATURE,
          userId,
          guestKey: null,
          requestId: currentRequestId() ?? null,
        },
      });
      if (!result.ok || result.data === null) {
        logger.warn("Daily plan summary generation failed", {
          errorCode: result.errorCode ?? null,
        });
        return null;
      }

      const allowedNumbers = new Set([String(reviewDueCount), String(newWordsCount)]);
      const summaryText = checkDailyPlanSummaryText(result.data.summary, allowedNumbers);
      if (summaryText === null) {
        logger.info("Daily plan summary rejected by the summary guardian");
        return null;
      }

      const decision = await this.deps.quota.consume(quotaScope);
      if (!decision.allowed) {
        return null;
      }
      return summaryText;
    } catch (error) {
      logger.warn("Failed to summarize daily plan", error);
      return null;
    }
  }
}

export function createDailyPlanService(deps: DailyPlanServiceDeps): DailyPlanService {
  return new DailyPlanService(deps);
}
