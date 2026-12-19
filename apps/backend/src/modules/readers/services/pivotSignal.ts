/**
 * @file apps/backend/src/modules/readers/services/pivotSignal.ts
 * @description The pivot signal input to the reader render-mode resolver
 * (Epic 39 / Story 39-1; real provider from Epic 40 / Story 40-5).
 *
 * The injection token stays `PIVOT_SIGNAL`. Its value is now a real provider
 * backed by the pivot status (`PivotStatusService.isPivotReached`), not the Epic 39
 * always-false fixture. The reader never computes the threshold itself.
 */

/** Injection token for the pivot signal. */
export const PIVOT_SIGNAL = "PIVOT_SIGNAL" as const;

/** Source of the pivot state for a learner. */
export interface PivotSignal {
  /** True once the learner has reached the pivot to clean Hanzi. */
  isPivotReached(userId: string): Promise<boolean>;
}

/** The part of the pivot status the signal reads (structural, so tests can pass a stub). */
export interface PivotFlagSource {
  isPivotReached(userId: string): Promise<boolean>;
}

/** Wrap the pivot status as the reader's `PivotSignal`. Stateless: every read is live. */
export function createPivotSignal(source: PivotFlagSource): PivotSignal {
  return Object.freeze({
    isPivotReached: (userId: string): Promise<boolean> => source.isPivotReached(userId),
  });
}
