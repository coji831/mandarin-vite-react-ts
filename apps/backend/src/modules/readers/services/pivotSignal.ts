/**
 * @file apps/backend/src/modules/readers/services/pivotSignal.ts
 * @description The pivot signal input to the reader render-mode resolver
 * (Epic 39 / Story 39-1).
 *
 * Epic 39 takes the pivot as an input and does not compute it. The token is
 * bound to a fixture that reports the pivot as not reached. Epic 40 replaces
 * this binding with the real signal and owns the threshold.
 */

/** Injection token for the pivot signal. */
export const PIVOT_SIGNAL = "PIVOT_SIGNAL" as const;

/** Source of the pivot state for a learner. */
export interface PivotSignal {
  /** True once the learner has reached the pivot to clean Hanzi. */
  isPivotReached(userId: string): Promise<boolean>;
}

/** Epic 39 binding: the pivot is never reached until Epic 40 supplies the signal. */
export const PIVOT_SIGNAL_FIXTURE: PivotSignal = Object.freeze({
  isPivotReached: async (): Promise<boolean> => false,
});
