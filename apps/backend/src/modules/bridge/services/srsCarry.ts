/**
 * @file apps/backend/src/modules/bridge/services/srsCarry.ts
 * @description Epic 41 / Story 41-6: SRS carry and spoken retention maintenance (pure, no I/O, no Prisma).
 *
 *   - Carry (AC5): the switch never rewrites an existing SRS row. `lastReviewed`, `nextReview` and
 *     `intervalDays` are read, never written. `carryOwnedSrsFields` is the single place that names
 *     the fields the switch may write on an SRS row: none in v1.
 *   - Spoken retention maintenance: carried-over `audio_spoken` words stay in review at their
 *     existing (low-frequency, interval-based) cadence. `selectMaintenanceReviews` returns the
 *     carried items that are due now, oldest first, without mutating any row.
 *   - PS-02 (AC11): a carried-over item whose `audio_spoken` row is mastered is excluded from
 *     beginner Pinyin and isolated audio-intro drills on the Standard track. Same rule as Epic 35
 *     (`isMastered`, `getStudiedSet` from `@mandarin/shared-constants`; no local mastery rule).
 */

import { getStudiedSet } from "@mandarin/shared-constants";
import type { CarryoverRow } from "./carryoverCalculator.js";

/** The SRS fields the switch may write. Empty: a switch rewrites no SRS row (AC5). */
export const SRS_CARRY_OWNED_FIELDS: readonly (keyof CarryoverRow)[] = [];

/** Drill kinds PS-02 suppresses for a mastered carried-over item (beginner Pinyin and audio intro). */
export const PS02_SUPPRESSED_DRILL_KINDS: ReadonlySet<string> = new Set([
  "audio_intro",
  "beginner_pinyin",
]);

/** A Standard-track drill candidate as the PS-02 filter reads it. */
export interface BridgeDrillCandidate {
  readonly kind: string;
  readonly itemType: string;
  readonly itemId: string;
}

/** An SRS row that can be selected for maintenance: a carried key plus its schedule fields. */
export interface MaintenanceRow extends CarryoverRow {
  readonly lastReviewed: Date | null;
  readonly nextReview: Date;
  readonly intervalDays: number;
}

/**
 * Keys (`${itemType}:${itemId}`) of carried-over items marked audio-and-meaning mastered: the
 * mastered `audio_spoken` rows whose item overlaps HSK 1-2.
 */
export function carriedMasteredAudioKeys(
  rows: readonly CarryoverRow[],
  hsk12Keys: ReadonlySet<string>,
): ReadonlySet<string> {
  const mastered = getStudiedSet(rows, { skillDimension: "audio_spoken", masteredOnly: true });
  const carried = new Set<string>();
  for (const key of mastered) {
    if (hsk12Keys.has(key)) carried.add(key);
  }
  return carried;
}

/**
 * PS-02 drill filter: drop beginner Pinyin and audio-intro drills for mastered carried-over items.
 * Other drill kinds (for example `word_production`) pass through, so the item stays eligible for
 * production prompts. The input array is not mutated.
 */
export function filterPs02Drills<T extends BridgeDrillCandidate>(
  drills: readonly T[],
  masteredAudioKeys: ReadonlySet<string>,
): T[] {
  return drills.filter(
    (drill) =>
      !(
        PS02_SUPPRESSED_DRILL_KINDS.has(drill.kind) &&
        masteredAudioKeys.has(`${drill.itemType}:${drill.itemId}`)
      ),
  );
}

/**
 * Carried items due for spoken-retention maintenance at `now`: carried keys whose `nextReview` has
 * passed, oldest `nextReview` first, capped at `limit`. Read-only: no row is changed.
 *
 * @throws {RangeError} `Failed to select maintenance reviews: limit must be a non-negative integer`
 */
export function selectMaintenanceReviews<T extends MaintenanceRow>(
  rows: readonly T[],
  carriedKeys: ReadonlySet<string>,
  now: Date,
  limit: number,
): T[] {
  if (!Number.isInteger(limit) || limit < 0) {
    throw new RangeError(
      "Failed to select maintenance reviews: limit must be a non-negative integer",
    );
  }
  return rows
    .filter(
      (row) =>
        carriedKeys.has(`${row.itemType}:${row.itemId}`) &&
        row.nextReview.getTime() <= now.getTime(),
    )
    .sort((a, b) => a.nextReview.getTime() - b.nextReview.getTime())
    .slice(0, limit);
}
