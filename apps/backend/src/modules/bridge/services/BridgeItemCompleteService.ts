/**
 * @file apps/backend/src/modules/bridge/services/BridgeItemCompleteService.ts
 * @description Epic 41 / Story 41-5: completes one bridge queue item and enforces the Tier 2
 *   recognition lock (AC8, F-08).
 *
 * The lock rule is the recorded Epic 41 decision, not a local rule: a Tier 2 item stays
 * `locked_pending_recognition` until the learner's `digital_recognition` row for the item's
 * character has `studyCount > 0`, read through the shared `getStudiedSet`. A stored lock is
 * re-checked against the live recognition rows, so a passing recognition clears the lock without a
 * separate unlock job. A lock that still holds raises `BridgeTierLockedError` (409
 * `BRIDGE_TIER_LOCKED`) and writes nothing.
 */
import { getStudiedSet } from "@mandarin/shared-constants";
import type { BridgeRepository, BridgeQueueItemRow } from "../repositories/BridgeRepository.js";

/** Thrown when a Tier 2 item's `digital_recognition` row is not yet passing (the lock holds). */
export class BridgeTierLockedError extends Error {
  constructor() {
    super("Failed to complete bridge item: Tier 2 recognition is not yet passing");
    this.name = "BridgeTierLockedError";
  }
}

/** Thrown when no bridge queue item with the id belongs to the learner. */
export class BridgeItemNotFoundError extends Error {
  constructor() {
    super("Failed to complete bridge item: no bridge item with that id for this learner");
    this.name = "BridgeItemNotFoundError";
  }
}

/** A bridge queue item as the API returns it. */
export interface BridgeItemDto {
  readonly bridgeItemId: string;
  readonly transitionId: string;
  readonly tier: string;
  readonly languageItemId: string | null;
  readonly grammarPatternId: string | null;
  readonly unlockStatus: string;
  readonly scheduledDayOffset: number;
}

/** `item` is `null` for a guest: a guest has no bridge queue and gets nothing, not a wall. */
export interface BridgeItemCompleteResult {
  readonly item: BridgeItemDto | null;
}

function toDto(row: BridgeQueueItemRow): BridgeItemDto {
  return {
    bridgeItemId: row.bridge_item_id,
    transitionId: row.transition_id,
    tier: row.tier,
    languageItemId: row.language_item_id,
    grammarPatternId: row.grammar_pattern_id,
    unlockStatus: row.unlock_status,
    scheduledDayOffset: row.scheduled_day_offset,
  };
}

export class BridgeItemCompleteService {
  constructor(private readonly repository: BridgeRepository) {}

  /**
   * Complete one bridge queue item owned by `userId`.
   *
   * @throws {BridgeItemNotFoundError} when the item does not exist or belongs to another learner.
   * @throws {BridgeTierLockedError} when the item is a Tier 2 item whose recognition is not passing.
   */
  async complete(userId: string, bridgeItemId: string): Promise<BridgeItemDto> {
    const item = await this.repository.findBridgeItem(userId, bridgeItemId);
    if (item === null) throw new BridgeItemNotFoundError();

    if (item.tier === "tier_2_handwriting" && item.unlock_status === "locked_pending_recognition") {
      const rows = await this.repository.listLearnerRows(userId);
      const recognised = getStudiedSet(rows, { skillDimension: "digital_recognition" });
      if (item.language_item_id === null || !recognised.has(`character:${item.language_item_id}`)) {
        throw new BridgeTierLockedError();
      }
    }

    const completed = await this.repository.markBridgeItemCompleted(userId, bridgeItemId);
    return toDto(completed);
  }
}
