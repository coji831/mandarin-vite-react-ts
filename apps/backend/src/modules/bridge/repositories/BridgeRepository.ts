/**
 * @file apps/backend/src/modules/bridge/repositories/BridgeRepository.ts
 * @description Prisma data access for the path-switch bridge (Epic 41 / Story 41-4).
 *
 * Reads the learner's SRS rows and the HSK 1-2 catalog that the pure carryover calculator and
 * gap queue builder consume, and writes the confirm transaction's `PathTransitionEvent` and
 * `BridgeQueueItem` rows. The track write is not here: the service passes the transaction client
 * to `LearnerTrackService.setTrack`, so the track, its history row and the bridge rows commit
 * together.
 */
import type { BridgeQueueItem, PathTransitionEvent, Prisma } from "@prisma/client";
import { prisma } from "../../../shared/infrastructure/database/client.js";
import type { CarryoverRow } from "../services/carryoverCalculator.js";
import type { GapCatalog, GapGrammarSegment } from "../services/gapQueueBuilder.js";
import type { ScheduledGapQueueEntry } from "../services/bridgeSchedule.js";

/** HSK levels the bridge sequences (Epic 41 scope: HSK 1-2). */
const BRIDGE_HSK_LEVELS = [1, 2];

/** The rows one confirm writes, computed before the transaction opens. */
export interface BridgeTransitionWrite {
  readonly transitionId: string;
  readonly userId: string;
  readonly fromTrack: string;
  readonly toTrack: string;
  readonly targetHskLevel: number;
  readonly carriedAudioCount: number;
  readonly carriedRecognitionCount: number;
  readonly dailyBridgeCap: number;
  readonly queue: readonly ScheduledGapQueueEntry[];
}

/** A `BridgeQueueItem` row as the complete route reads and returns it. */
export type BridgeQueueItemRow = BridgeQueueItem;

/** The learner's latest transition: its stored daily cap and the queue rows it owns. */
export interface LatestBridgeTransition {
  readonly dailyBridgeCap: number;
  readonly items: readonly BridgeQueueItemRow[];
}

/** A stored transition with the number of queue rows it owns. */
export interface StoredBridgeTransition {
  readonly transition: PathTransitionEvent;
  readonly queueItemCount: number;
}

/** Reads a `GrammarExample.segments` JSON value into the entity fields the Tier 3 linkage reads. */
function toGapSegments(value: unknown): GapGrammarSegment[] {
  if (!Array.isArray(value)) return [];
  return value.map((segment: unknown) => {
    const record: Record<string, unknown> =
      typeof segment === "object" && segment !== null ? (segment as Record<string, unknown>) : {};
    return {
      entityType: typeof record.entityType === "string" ? record.entityType : null,
      entityId: typeof record.entityId === "string" ? record.entityId : null,
    };
  });
}

export class BridgeRepository {
  /** The learner's SRS rows, every dimension, in the shape `getStudiedSet` and `isMastered` read. */
  async listLearnerRows(userId: string): Promise<CarryoverRow[]> {
    return prisma.srsCardState.findMany({
      where: { userId },
      select: {
        itemType: true,
        itemId: true,
        skillDimension: true,
        studyCount: true,
        stabilityDays: true,
        productionSuccessCount: true,
        productionSessionCount: true,
      },
    });
  }

  /** The HSK 1-2 character, word and grammar universe the bridge sequences. */
  async loadCatalog(): Promise<GapCatalog> {
    const [characters, words, patterns] = await Promise.all([
      prisma.character.findMany({
        where: { hskLevel: { in: BRIDGE_HSK_LEVELS } },
        select: { glyph: true, isHskHandwritingSubset: true },
        orderBy: { id: "asc" },
      }),
      prisma.word.findMany({
        where: { hskLevel: { in: BRIDGE_HSK_LEVELS } },
        select: { id: true },
        orderBy: { id: "asc" },
      }),
      prisma.grammarPattern.findMany({
        select: {
          content_id: true,
          examples: { select: { segments: true }, orderBy: { sortOrder: "asc" } },
        },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    return {
      hsk12Characters: characters.map((character) => ({
        itemId: character.glyph,
        isHskHandwritingSubset: character.isHskHandwritingSubset,
      })),
      hsk12Words: words.map((word) => ({ itemId: word.id })),
      grammarPatterns: patterns.map((pattern) => ({
        contentId: pattern.content_id,
        examples: pattern.examples.map((example) => ({
          segments: toGapSegments(example.segments),
        })),
      })),
    };
  }

  /**
   * The learner's most recent transition with its queue items, or `null` when the learner has no
   * transition. Read-only; the items are ordered by day offset, then id, so the list is stable.
   */
  async findLatestTransitionWithItems(userId: string): Promise<LatestBridgeTransition | null> {
    const row = await prisma.pathTransitionEvent.findFirst({
      where: { user_id: userId },
      orderBy: [{ triggered_at: "desc" }, { transition_id: "desc" }],
      include: {
        bridge_queue_items: {
          where: { user_id: userId },
          orderBy: [{ scheduled_day_offset: "asc" }, { bridge_item_id: "asc" }],
        },
      },
    });
    if (row === null) return null;
    return { dailyBridgeCap: row.daily_bridge_cap, items: row.bridge_queue_items };
  }

  /** One bridge queue item owned by the learner, or `null` (another learner's id is not found). */
  async findBridgeItem(userId: string, bridgeItemId: string): Promise<BridgeQueueItemRow | null> {
    return prisma.bridgeQueueItem.findFirst({
      where: { bridge_item_id: bridgeItemId, user_id: userId },
    });
  }

  /** Set a learner-owned bridge queue item's `unlock_status` to `completed`; returns the row. */
  async markBridgeItemCompleted(userId: string, bridgeItemId: string): Promise<BridgeQueueItemRow> {
    const result = await prisma.bridgeQueueItem.updateMany({
      where: { bridge_item_id: bridgeItemId, user_id: userId },
      data: { unlock_status: "completed" },
    });
    if (result.count === 0) throw new Error("Failed to complete bridge item: row not owned");
    const row = await prisma.bridgeQueueItem.findFirst({
      where: { bridge_item_id: bridgeItemId, user_id: userId },
    });
    if (row === null) throw new Error("Failed to complete bridge item: row missing after update");
    return row;
  }

  /** The stored transition for a transition id, with its queue row count, or `null`. */
  async findTransition(transitionId: string): Promise<StoredBridgeTransition | null> {
    const row = await prisma.pathTransitionEvent.findUnique({
      where: { transition_id: transitionId },
      include: { _count: { select: { bridge_queue_items: true } } },
    });
    if (row === null) return null;
    const { _count, ...transition } = row;
    return { transition, queueItemCount: _count.bridge_queue_items };
  }

  /** Run the confirm writes in one database transaction. */
  runInTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(work);
  }

  /** The learner's current track inside the transaction, or `null` when not chosen. */
  async readGateTrack(tx: Prisma.TransactionClient, userId: string): Promise<string | null> {
    const gate = await tx.phaseGate.findUnique({
      where: { userId },
      select: { track: true },
    });
    return gate?.track ?? null;
  }

  /** Insert the one `PathTransitionEvent` and its `BridgeQueueItem` rows inside the transaction. */
  async createTransition(
    tx: Prisma.TransactionClient,
    write: BridgeTransitionWrite,
    confirmedAt: Date,
  ): Promise<StoredBridgeTransition> {
    const transition = await tx.pathTransitionEvent.create({
      data: {
        transition_id: write.transitionId,
        user_id: write.userId,
        from_track: write.fromTrack,
        to_track: write.toTrack,
        target_hsk_level: write.targetHskLevel,
        carried_audio_count: write.carriedAudioCount,
        carried_recognition_count: write.carriedRecognitionCount,
        daily_bridge_cap: write.dailyBridgeCap,
        confirmed_at: confirmedAt,
      },
    });
    if (write.queue.length > 0) {
      await tx.bridgeQueueItem.createMany({
        data: write.queue.map((entry) => ({
          transition_id: transition.transition_id,
          user_id: write.userId,
          tier: entry.tier,
          language_item_id: entry.languageItemId,
          grammar_pattern_id: entry.grammarPatternId,
          unlock_status: entry.unlockStatus,
          scheduled_day_offset: entry.scheduledDayOffset,
        })),
      });
    }
    return { transition, queueItemCount: write.queue.length };
  }
}
