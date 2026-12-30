/**
 * @file packages/shared-types/src/assistant-content.ts
 * @description Epic 44 generated-content shapes (Story 44-02). A generated item is a vocabulary word or a grammar
 *   pattern, identified by its `contentId`. `GeneratedContent` is the set a learner may see; only the Content-Guardian
 *   (`ContentGuardian.check`, backend-only) may mark it as sanitized.
 */

/** The content kinds a generated item can reference. */
export type GeneratedItemKind = "word" | "grammar";

/** One generated item. `contentId` is `Word.id` for `word` and `GrammarPattern.content_id` for `grammar`. */
export interface GeneratedItem {
  kind: GeneratedItemKind;
  contentId: string;
  text: string;
}

/** A generated set as the model produces it, before the Guardian has checked it. Carries no `sanitized` flag. */
export interface GeneratedContentCandidate {
  contentId: string;
  items: GeneratedItem[];
}

/** A generated set the Guardian has sanitized. Only `ContentGuardian` sets the flag. */
export interface GeneratedContent extends GeneratedContentCandidate {
  sanitized: true;
}

/** The content kinds the generate route builds (Epic 44 D10; `made_for_you` is the only v1 kind). */
export type GenerateContentKind = "made_for_you";

/** The optional focus a learner picks for a Made-for-You lesson. Omitted means both kinds. */
export type GenerateContentFocus = "vocab" | "grammar";

/** Request body for `POST /v1/assistant/generate/content`. `targetCount` is an integer from 1 to 10. */
export interface GenerateContentRequest {
  kind: GenerateContentKind;
  targetCount: number;
  focus?: GenerateContentFocus;
}

/**
 * Data of a successful generate call. `quotaRemaining` and `resetAt` come from the `IAIQuota.consume` decision made
 * after the Guardian passed; `quotaRemaining` is null when the feature's limit is a token budget with no call count.
 */
export interface GenerateContentResponse {
  content: GeneratedContent;
  quotaRemaining: number | null;
  resetAt: string;
}

/** Wire envelope for a successful generate call (`{ success, data }`, `docs/guides/conventions/backend.md`). */
export interface GenerateContentEnvelope {
  success: true;
  data: GenerateContentResponse;
}

/** The rule-scheduled task kinds of the daily plan (Epic 44 / Story 44-04). */
export type DailyPlanTaskKind = "review_due" | "new_words" | "made_for_you";

/**
 * One rule-scheduled daily-plan task. For `review_due` and `new_words`, `count` is the number of items and `available`
 * is `count > 0`. For `made_for_you`, `count` is null and `available` says whether the studied set can build a lesson.
 */
export interface ContentDailyPlanTask {
  kind: DailyPlanTaskKind;
  count: number | null;
  available: boolean;
}

/**
 * The step kinds of the daily step list (Epic 51 / Story 51-2; `read` from Epic 54 / Story 54-6). Each kind is one step
 * of the run. Word counts in Today and the run sum only `review_due` and `new_words`.
 */
export type DailyStepKind = "review_due" | "new_words" | "read";

/**
 * One step of the daily step list. `count` is the number of items the step runs over, and `estimateMinutes` is the
 * fixed per-step estimate from the rule in `DAILY_STEP_ESTIMATE_MINUTES` (Epic 51 Q3).
 */
export interface DailyStep {
  kind: DailyStepKind;
  count: number;
  estimateMinutes: number;
}

/**
 * The daily step list for `GET /v1/assistant/daily-steps`. `totalEstimateMinutes` is the plain sum of the steps'
 * `estimateMinutes`, not rounded. A step with no items is not listed.
 */
export interface DailyStepList {
  steps: DailyStep[];
  totalEstimateMinutes: number;
  /** HSK 1 words the learner has not started. */
  newWordsLeft: number;
  /** Reviewed words that fall due within the next day. */
  dueTomorrow: number;
  /** Whole days since the last study activity; null when there has been none. */
  daysSinceLastActivity: number | null;
}

/** Wire envelope for `GET /v1/assistant/daily-steps` (`{ success, data }`). */
export interface DailyStepListEnvelope {
  success: true;
  data: DailyStepList;
}

/**
 * A practice nudge (Story 44-05). Null unless the rule matches at request time. `message` is null in the `control`
 * variant, which is measured and not shown.
 */
export interface ContentNudge {
  ruleId: "nudge.review_due.v1";
  experimentId: string;
  variant: string;
  message: string | null;
}

/**
 * The daily plan for `GET /v1/assistant/daily-plan`. `utcDay` is the `YYYY-MM-DD` UTC day the plan belongs to.
 * `summaryText` is the Guardian-checked one-line summary, or null when the summary is absent (guest, empty plan, quota
 * or summary failure). The summary never names a content id.
 */
export interface ContentDailyPlanSummary {
  utcDay: string;
  tasks: ContentDailyPlanTask[];
  summaryText: string | null;
  nudge: ContentNudge | null;
}

/** Wire envelope for `GET /v1/assistant/daily-plan` (`{ success, data }`). */
export interface ContentDailyPlanEnvelope {
  success: true;
  data: ContentDailyPlanSummary;
}

/** A registered learner's practice-nudge choice (Epic 46 / Story 46-1). A missing row reads as opted out. */
export interface NudgePreference {
  optedIn: boolean;
  /** IANA zone such as `Asia/Ho_Chi_Minh`, or null when none is stored. */
  timeZone: string | null;
}

/** Request body of `PUT /v1/assistant/nudge-preference`. An omitted `timeZone` keeps the stored zone. */
export interface NudgePreferenceUpdate {
  optedIn: boolean;
  timeZone?: string | null;
}

/** Wire envelope for `GET` and `PUT /v1/assistant/nudge-preference` (`{ success, data }`). */
export interface NudgePreferenceEnvelope {
  success: true;
  data: NudgePreference;
}
