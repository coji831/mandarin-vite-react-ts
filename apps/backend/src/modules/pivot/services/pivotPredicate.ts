/**
 * @file apps/backend/src/modules/pivot/services/pivotPredicate.ts
 * @description Epic 40 / Story 40-1: the pivot predicate (pure, no I/O, no clock).
 *
 * The pivot fires on the count of mastered spoken words, never on elapsed time.
 * Mastery is the locked `isMastered` predicate from `@mandarin/shared-constants`;
 * this module does not redeclare it.
 */

import { isMastered } from "@mandarin/shared-constants";
import { GATE_THRESHOLDS } from "../../../config/gate-thresholds.js";

/** Learner track as stored on the learner (`fast_casual` pivots; anything else never does). */
export type PivotTrack = "fast_casual" | "standard_hsk";

/** Input to the pivot predicate. No date or elapsed-time field exists by design. */
export interface PivotInput {
  /** Learner track, or `null` / `undefined` when the learner has no track. */
  track: PivotTrack | null | undefined;
  /** Count of mastered `audio_spoken` words (see `countMasteredSpoken`). */
  masteredSpoken: number;
}

/** One `SrsCardState` row as far as the mastery predicate reads it. */
export interface SpokenMasteryRow {
  skillDimension: string | null;
  stabilityDays: number | null;
  productionSuccessCount: number;
  productionSessionCount: number;
}

/** A stored `audio_spoken` evidence row as the repository returns it (nullable counts). */
export interface SpokenEvidenceRecord {
  skillDimension: string | null;
  stabilityDays: number | null;
  productionSuccessCount: number | null;
  productionSessionCount: number | null;
}

/**
 * Map a stored evidence row to the mastery input. A null count reads as zero, so a row written
 * before the Epic 35 columns existed never counts as mastered by accident.
 */
export function toSpokenMasteryRow(row: SpokenEvidenceRecord): SpokenMasteryRow {
  return {
    skillDimension: row.skillDimension ?? null,
    stabilityDays: row.stabilityDays ?? null,
    productionSuccessCount: row.productionSuccessCount ?? 0,
    productionSessionCount: row.productionSessionCount ?? 0,
  };
}

/**
 * Count the rows that are mastered `audio_spoken` words, using the shared
 * `isMastered` predicate. Non-`audio_spoken` rows never count.
 */
export function countMasteredSpoken(rows: readonly SpokenMasteryRow[]): number {
  let count = 0;
  for (const row of rows) {
    if (isMastered(row)) count += 1;
  }
  return count;
}

/**
 * True only for a Fast Casual learner whose mastered spoken count has reached
 * `threshold` (default `PIVOT_MASTERED_SPOKEN_MIN`). Standard HSK and a null
 * track are never pivoted. The optional `threshold` lets the boundary tests
 * exercise both ends of the [200, 300] band; production callers pass nothing.
 */
export function isPivotReached(
  { track, masteredSpoken }: PivotInput,
  threshold: number = GATE_THRESHOLDS.PIVOT_MASTERED_SPOKEN_MIN,
): boolean {
  return track === "fast_casual" && masteredSpoken >= threshold;
}
