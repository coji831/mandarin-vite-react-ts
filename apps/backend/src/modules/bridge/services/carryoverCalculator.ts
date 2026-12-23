/**
 * @file apps/backend/src/modules/bridge/services/carryoverCalculator.ts
 * @description Epic 41 / Story 41-2: the carryover calculator (pure, no I/O, no Prisma).
 *
 * Counts what a Fast Casual learner carries into the Standard HSK track:
 *   - carried audio: `audio_spoken` rows that pass the locked `isMastered` predicate and
 *     whose item overlaps HSK 1-2 (the caller supplies the overlap set);
 *   - carried recognition: `digital_recognition` rows with `studyCount > 0`, read through
 *     the shared `getStudiedSet` (a passing-familiarity signal, not mastery, per the Epic 41
 *     decision on Tier 2 unlock);
 *   - residual by tier: per tier, the universe items the learner has not yet been credited for.
 *
 * Mastery is never redeclared here: `isMastered` and `getStudiedSet` come from
 * `@mandarin/shared-constants`. Item keys use the `${itemType}:${itemId}` form that
 * `getStudiedSet` returns. The Epic 41 PS-02 beginner-audio exclusion is a drill filter owned
 * by story 41-6; it does not change these counts.
 *
 * Carryover weight (Epic 48 / Story 48-2 wiring): the admin-set weight multiplies the two carried
 * counts, `carried = Math.round(raw * weight)`, because the stored columns are integers. Residuals
 * are not weighted: they measure what is still to learn, not what carries over.
 */

import { getStudiedSet, isMastered, type StudiedRow } from "@mandarin/shared-constants";
import { CARRYOVER_WEIGHT_DEFAULT } from "../../carryover-weight/types/carryover-weight.js";
import type { GapCatalog } from "./gapQueueBuilder.js";

/** Bridge tiers, in the technical spec's order (matches `BridgeQueueItem.tier`). */
export type BridgeTier =
  "tier_1_recognition" | "tier_2_handwriting" | "tier_3_grammar" | "tier_4_unseen_hsk";

/** One SRS row as the calculator reads it: the `getStudiedSet` row shape. */
export type CarryoverRow = StudiedRow;

/** An item key in the `${itemType}:${itemId}` form `getStudiedSet` returns. */
export type CarryoverItemKey = string;

/** The item universe per tier that residuals are measured against. */
export interface CarryoverUniverse {
  readonly tier_1_recognition: ReadonlySet<CarryoverItemKey>;
  readonly tier_2_handwriting: ReadonlySet<CarryoverItemKey>;
  readonly tier_3_grammar: ReadonlySet<CarryoverItemKey>;
  readonly tier_4_unseen_hsk: ReadonlySet<CarryoverItemKey>;
}

/** Input to the carryover calculator. Everything it needs is passed in. */
export interface CarryoverInput {
  /** The learner's SRS rows, every dimension. */
  readonly rows: readonly CarryoverRow[];
  /** Item keys that overlap HSK 1-2; audio carry counts only these items. */
  readonly hsk12Keys: ReadonlySet<CarryoverItemKey>;
  /** Per-tier item universe for the residual counts. */
  readonly universe: CarryoverUniverse;
}

/** The carryover summary: carried counts plus the residual by tier. */
export interface CarryoverSummary {
  readonly carriedAudioCount: number;
  readonly carriedRecognitionCount: number;
  readonly residualByTier: Readonly<Record<BridgeTier, number>>;
}

/** Count the universe items that are not in the credited set. */
function countUncredited(
  universe: ReadonlySet<CarryoverItemKey>,
  credited: ReadonlySet<CarryoverItemKey>,
): number {
  let count = 0;
  for (const key of universe) {
    if (!credited.has(key)) count += 1;
  }
  return count;
}

/**
 * Compute the carryover summary for one learner.
 *
 * Tier credit: tier 1 is credited by a passing `digital_recognition` row, tier 2 by a studied
 * `handwriting` row, and tiers 3 and 4 by any studied row for the item.
 *
 * Weight: `weight` is the carryover weight in effect (the caller reads it through the carryover-weight
 * read path). Both carried counts become `Math.round(raw * weight)`; at 1.0 the result is unchanged.
 * The default is only for callers built without a weight source; production passes the stored weight.
 *
 * @throws {Error} when `weight` is not a finite number of 0 or more.
 */
export function computeCarryover(
  input: CarryoverInput,
  weight: number = CARRYOVER_WEIGHT_DEFAULT,
): CarryoverSummary {
  if (!Number.isFinite(weight) || weight < 0) {
    throw new Error("Failed to compute carryover: weight must be a finite number of 0 or more");
  }
  const { rows, hsk12Keys, universe } = input;

  let carriedAudioRaw = 0;
  for (const row of rows) {
    if (isMastered(row) && hsk12Keys.has(`${row.itemType}:${row.itemId}`)) {
      carriedAudioRaw += 1;
    }
  }

  const recognitionStudied = getStudiedSet(rows, { skillDimension: "digital_recognition" });
  const handwritingStudied = getStudiedSet(rows, { skillDimension: "handwriting" });
  const anyStudied = getStudiedSet(rows);

  return {
    carriedAudioCount: Math.round(carriedAudioRaw * weight),
    carriedRecognitionCount: Math.round(recognitionStudied.size * weight),
    residualByTier: {
      tier_1_recognition: countUncredited(universe.tier_1_recognition, recognitionStudied),
      tier_2_handwriting: countUncredited(universe.tier_2_handwriting, handwritingStudied),
      tier_3_grammar: countUncredited(universe.tier_3_grammar, anyStudied),
      tier_4_unseen_hsk: countUncredited(universe.tier_4_unseen_hsk, anyStudied),
    },
  };
}

/**
 * Build the calculator input from a learner's SRS rows and the HSK 1-2 catalog. The confirm
 * transaction and the carryover read share this, so the universe is defined in one place.
 */
export function buildCarryoverInput(
  rows: readonly CarryoverRow[],
  catalog: GapCatalog,
): CarryoverInput {
  const { hsk12Characters, hsk12Words, grammarPatterns } = catalog;
  const universe: CarryoverUniverse = {
    tier_1_recognition: new Set(hsk12Characters.map((c) => `character:${c.itemId}`)),
    tier_2_handwriting: new Set(
      hsk12Characters.filter((c) => c.isHskHandwritingSubset).map((c) => `character:${c.itemId}`),
    ),
    tier_3_grammar: new Set(grammarPatterns.map((p) => `grammar:${p.contentId}`)),
    tier_4_unseen_hsk: new Set(hsk12Words.map((w) => `word:${w.itemId}`)),
  };
  const hsk12Keys = new Set([
    ...hsk12Characters.map((c) => `character:${c.itemId}`),
    ...hsk12Words.map((w) => `word:${w.itemId}`),
  ]);
  return { rows, hsk12Keys, universe };
}
