/**
 * @file apps/backend/src/modules/bridge/services/BridgeQueueService.ts
 * @description Epic 41 / Story 41-8 prerequisite: the read-only bridge queue item list.
 *
 * Reads the learner's most recent `PathTransitionEvent` and its `BridgeQueueItem` rows through
 * `BridgeRepository` and maps them to the client shape. It writes nothing and never touches the
 * learner track.
 */
import type { BridgeQueueItem } from "@prisma/client";
import type { BridgeRepository } from "../repositories/BridgeRepository.js";

/**
 * The daily bridge cap returned when the learner has no transition yet. Matches the
 * `PathTransitionEvent.daily_bridge_cap` column default (10 per the Epic 41 decision).
 */
export const DEFAULT_DAILY_BRIDGE_CAP = 10;

/** One queue item as the client reads it. */
export interface BridgeQueueItemView {
  readonly bridgeItemId: string;
  readonly tier: BridgeQueueItem["tier"];
  readonly unlockStatus: BridgeQueueItem["unlock_status"];
  readonly languageItemId: string | null;
  readonly grammarPatternId: string | null;
  readonly scheduledDayOffset: number;
}

/** The learner's queue: the items of the latest transition and that transition's daily cap. */
export interface BridgeQueueView {
  readonly items: readonly BridgeQueueItemView[];
  readonly dailyBridgeCap: number;
}

export class BridgeQueueService {
  constructor(private readonly repository: BridgeRepository) {}

  /** The queue for one signed-in learner. An empty learner gets `items: []`. Read-only. */
  async read(userId: string): Promise<BridgeQueueView> {
    const latest = await this.repository.findLatestTransitionWithItems(userId);
    if (latest === null) return { items: [], dailyBridgeCap: DEFAULT_DAILY_BRIDGE_CAP };
    return {
      items: latest.items.map((row) => ({
        bridgeItemId: row.bridge_item_id,
        tier: row.tier,
        unlockStatus: row.unlock_status,
        languageItemId: row.language_item_id,
        grammarPatternId: row.grammar_pattern_id,
        scheduledDayOffset: row.scheduled_day_offset,
      })),
      dailyBridgeCap: latest.dailyBridgeCap,
    };
  }
}
