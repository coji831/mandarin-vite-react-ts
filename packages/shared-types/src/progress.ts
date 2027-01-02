/**
 * @file packages/shared-types/src/progress.ts
 * @description The Progress summary for `GET /v1/progress/summary` (Epic 53 / Story 53-2). `hear` and `say` count the
 *   learner's per-word speaking records (Epic 56 / Story 56-3).
 */

/** The counts the Progress page draws. `level` is the HSK level asked for, 1 when none is. */
export interface ProgressSummary {
  level: 1 | 2;
  words: {
    /** The level's words, each counted once even when tagged at several levels. */
    total: number;
    /** The level's words with a correct recognition answer. */
    read: number;
    /** The level's words the learner has played the model of. */
    hear: number;
    /** The level's words the learner has pressed Done on. */
    say: number;
  };
  characters: {
    /** Characters on the HSK 1 handwriting writing list. */
    total: number;
    /** Writing-list characters with a correct handwriting answer. */
    write: number;
  };
  week: {
    /** Distinct local dates with study activity since Monday 00:00 local. */
    days: number;
    /** Card ratings since Monday 00:00 local. */
    reviews: number;
  };
  /** False only when the learner has no study activity and every count is zero. */
  hasActivity: boolean;
}

/** Wire envelope for `GET /v1/progress/summary`. */
/** The size of an HSK level, readable without signing in. */
export interface HskLevelTotals {
  level: number;
  words: number;
  characters: number;
}

export interface HskLevelTotalsEnvelope {
  success: true;
  data: HskLevelTotals;
}

export interface ProgressSummaryEnvelope {
  success: true;
  data: ProgressSummary;
}
