/**
 * @file apps/backend/src/modules/bridge/services/gapQueueBuilder.ts
 * @description Epic 41 / Story 41-3: the four-tier gap queue builder (pure, no I/O, no Prisma).
 *
 * Sequences a Fast Casual learner's missing work for the Standard HSK track as one ordered,
 * capped queue, in the technical spec's tier order:
 *   1. tier_1_recognition: HSK 1-2 characters without a passing `digital_recognition` row;
 *   2. tier_2_handwriting: characters with `isHskHandwritingSubset` (PS-04) and no studied
 *      `handwriting` row. A character whose `digital_recognition` row is not yet passing is
 *      emitted `locked_pending_recognition` (PS-05, the Tier 2 unlock is `studyCount > 0`);
 *   3. tier_3_grammar: grammar patterns with at least one example whose every entity segment is
 *      an `audio_spoken` mastered item (PS-06). The linkage is `GrammarExample.segments[].entityId`
 *      (Story 41-3 decision: no `required_item_ids` column is added);
 *   4. tier_4_unseen_hsk: HSK 1-2 words with no studied row in any dimension.
 *
 * The queue is capped at the daily bridge cap (10 by default). The builder reads its inputs and
 * never writes. Mastery is never redeclared here: `getStudiedSet` comes from
 * `@mandarin/shared-constants`, and item keys use the `${itemType}:${itemId}` form it returns.
 */

import { getStudiedSet } from "@mandarin/shared-constants";
import type { BridgeTier, CarryoverRow } from "./carryoverCalculator.js";

/** New bridge items per day (Epic 41 decision log). Stored on `PathTransitionEvent.daily_bridge_cap`. */
export const BRIDGE_DAILY_CAP = 10;

/** `BridgeQueueItem.unlock_status` values the builder produces (`completed` is set by 41-5). */
export type BridgeUnlockStatus = "active" | "locked_pending_recognition";

/** An HSK 1-2 character the builder sequences. `itemId` is the `character` content id. */
export interface GapCharacter {
  readonly itemId: string;
  readonly isHskHandwritingSubset: boolean;
}

/** An HSK 1-2 word the builder sequences as unseen vocabulary. `itemId` is the `word` content id. */
export interface GapWord {
  readonly itemId: string;
}

/** One `GrammarExample.segments` entry. Non-entity segments carry null for both fields. */
export interface GapGrammarSegment {
  readonly entityType: string | null;
  readonly entityId: string | null;
}

/** One grammar example, reduced to the segments the Tier 3 linkage reads. */
export interface GapGrammarExample {
  readonly segments: readonly GapGrammarSegment[];
}

/** One grammar pattern. `contentId` is the `GrammarPattern.content_id` business key. */
export interface GapGrammarPattern {
  readonly contentId: string;
  readonly examples: readonly GapGrammarExample[];
}

/** The item universe the builder sequences, in the caller's order (the order is preserved). */
export interface GapCatalog {
  readonly hsk12Characters: readonly GapCharacter[];
  readonly hsk12Words: readonly GapWord[];
  readonly grammarPatterns: readonly GapGrammarPattern[];
}

/** Input to the gap queue builder. Everything it needs is passed in. */
export interface GapQueueInput {
  /** The learner's SRS rows, every dimension. */
  readonly rows: readonly CarryoverRow[];
  /** The item universe to sequence. */
  readonly catalog: GapCatalog;
  /** Queue cap. Defaults to `BRIDGE_DAILY_CAP`; must be a positive integer. */
  readonly cap?: number;
}

/** One `BridgeQueueItem` the builder would create. Language items and grammar patterns are exclusive. */
export interface GapQueueEntry {
  readonly tier: BridgeTier;
  readonly languageItemType: "character" | "word" | null;
  readonly languageItemId: string | null;
  readonly grammarPatternId: string | null;
  readonly unlockStatus: BridgeUnlockStatus;
  /** Day-one queue: every entry is due on offset 0. */
  readonly scheduledDayOffset: 0;
}

function languageEntry(
  tier: BridgeTier,
  itemType: "character" | "word",
  itemId: string,
  unlockStatus: BridgeUnlockStatus,
): GapQueueEntry {
  return {
    tier,
    languageItemType: itemType,
    languageItemId: itemId,
    grammarPatternId: null,
    unlockStatus,
    scheduledDayOffset: 0,
  };
}

/** A grammar pattern is eligible when one example's entity segments are all mastered audio items. */
function isGrammarPatternEligible(
  pattern: GapGrammarPattern,
  masteredAudioKeys: ReadonlySet<string>,
): boolean {
  return pattern.examples.some((example) => {
    const entitySegments = example.segments.filter(
      (segment) => segment.entityType !== null && segment.entityId !== null,
    );
    return (
      entitySegments.length > 0 &&
      entitySegments.every((segment) =>
        masteredAudioKeys.has(`${segment.entityType}:${segment.entityId}`),
      )
    );
  });
}

/**
 * Build the gap queue for one learner: the four tiers in order, capped.
 *
 * @throws {RangeError} `Failed to build gap queue: cap must be a positive integer` when `cap` is not
 *   a positive integer.
 */
export function buildGapQueue(input: GapQueueInput): readonly GapQueueEntry[] {
  const cap = input.cap ?? BRIDGE_DAILY_CAP;
  if (!Number.isInteger(cap) || cap < 1) {
    throw new RangeError("Failed to build gap queue: cap must be a positive integer");
  }

  const { rows, catalog } = input;
  const recognitionPassing = getStudiedSet(rows, { skillDimension: "digital_recognition" });
  const handwritingStudied = getStudiedSet(rows, { skillDimension: "handwriting" });
  const anyStudied = getStudiedSet(rows);
  const masteredAudio = getStudiedSet(rows, { skillDimension: "audio_spoken", masteredOnly: true });

  const queue: GapQueueEntry[] = [];

  for (const character of catalog.hsk12Characters) {
    if (!recognitionPassing.has(`character:${character.itemId}`)) {
      queue.push(languageEntry("tier_1_recognition", "character", character.itemId, "active"));
    }
  }

  for (const character of catalog.hsk12Characters) {
    if (!character.isHskHandwritingSubset) continue;
    const key = `character:${character.itemId}`;
    if (handwritingStudied.has(key)) continue;
    const unlockStatus: BridgeUnlockStatus = recognitionPassing.has(key)
      ? "active"
      : "locked_pending_recognition";
    queue.push(languageEntry("tier_2_handwriting", "character", character.itemId, unlockStatus));
  }

  for (const pattern of catalog.grammarPatterns) {
    if (anyStudied.has(`grammar:${pattern.contentId}`)) continue;
    if (!isGrammarPatternEligible(pattern, masteredAudio)) continue;
    queue.push({
      tier: "tier_3_grammar",
      languageItemType: null,
      languageItemId: null,
      grammarPatternId: pattern.contentId,
      unlockStatus: "active",
      scheduledDayOffset: 0,
    });
  }

  for (const word of catalog.hsk12Words) {
    if (anyStudied.has(`word:${word.itemId}`)) continue;
    queue.push(languageEntry("tier_4_unseen_hsk", "word", word.itemId, "active"));
  }

  return queue.slice(0, cap);
}
