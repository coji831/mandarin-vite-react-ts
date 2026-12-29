/**
 * @file apps/backend/src/modules/progress/types/study-activity.ts
 * @description The one definition of "study activity" (Epic 53 / Story 53-1; roadmap "What counts as activity for
 *   Progress"). Used by Progress, `today-back` and the speaking nudge.
 */

import { TAXONOMY_ONLY_EVENT_NAME } from "@mandarin/shared-types";

/**
 * ActivityEvent types that count as study: card ratings, finished quizzes, an opened word, speaking, listening practice.
 * Loading a passage (`reader_tokens_opened`) does not count, because the daily run loads one before the learner reads
 * it; opening the reader counts through its reading session. The
 * two taxonomy-only names come from the shared-types handles, the documented way for a consumer to name them.
 */
export const STUDY_ACTIVITY_EVENT_TYPES = [
  "review_rating",
  "quiz_completed",
  TAXONOMY_ONLY_EVENT_NAME.speakingSessionLogged,
  TAXONOMY_ONLY_EVENT_NAME.pinyinRevealLogged,
  "listening_practice_completed",
] as const;

export interface StudyActivityEventReads {
  studyTimesBetween(
    userId: string,
    types: readonly string[],
    from: Date,
    to: Date,
  ): Promise<Date[]>;
  latestStudyTime(userId: string, types: readonly string[]): Promise<Date | null>;
}

export interface StudyActivityExamReads {
  completedTimesBetween(userId: string, from: Date, to: Date): Promise<Date[]>;
  latestCompletedTime(userId: string): Promise<Date | null>;
}

export interface StudyActivityReadingReads {
  sessionTimesBetween(userId: string, from: Date, to: Date): Promise<Date[]>;
  latestSessionTime(userId: string): Promise<Date | null>;
}
